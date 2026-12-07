/**
 * AsclepiusMain — orchestrates the CPR guidance Lens (devpost/design-brief.md).
 *
 * Owns: the session context (src/state.ts via Core/), the beat clock (Core/beatClock), the switch /
 * pause / breaths / AED / cue timers, the training session log (Core/session) and the chest anchor
 * position. Every rule lives in Core/ (a verbatim copy of src/, kept in sync by npm test); this file
 * only feeds it events and time and pushes the result into the passive UI modules.
 *
 * Inputs: typed handles to the six UI modules, the chest target, the audio controller and the
 * ChestAnchor SceneObject (all wired in Scene.scene; missing ones are logged, not fatal).
 * Must not: author UI (no Text / UIKit here) or measure anything about the rescuer or the patient.
 *
 * Every user action goes through command(name) so planned voice keywords ("start", "pause",
 * "resume", "AED", "switch", "stop", "faster", "slower") can call the same path as the buttons.
 */
import {CprContext, CprEvent, MachineConfig, Mode, State, initialContext, transition} from "./Core/state"
import {BeatClock, BpmLimits, beatIndexAt, createClock, faster, periodMs, slower} from "./Core/beatClock"
import {formatMMSS, isSwitchDue, pauseWarning, switchRemainingMs} from "./Core/timers"
import {LogKind, SessionLog, averageBpm, createLog, logEvent, summarize} from "./Core/session"
import {AED_CARD_KEYS, COPY, breathsTitle, pushHardCue, switchCountdown} from "./Core/copy"
import * as G from "./Core/guidelines"
import {AsclepiusStartCardUI} from "./AsclepiusStartCardUI"
import {AsclepiusChestOverlayUI} from "./AsclepiusChestOverlayUI"
import {AsclepiusChestHudUI} from "./AsclepiusChestHudUI"
import {AsclepiusDockUI} from "./AsclepiusDockUI"
import {AsclepiusAedUI} from "./AsclepiusAedUI"
import {AsclepiusSummaryUI} from "./AsclepiusSummaryUI"
import {AsclepiusChestTarget} from "./AsclepiusChestTarget"
import {AsclepiusAudio} from "./AsclepiusAudio"

export type Command = "start" | "pause" | "resume" | "aed" | "switch" | "stop" | "faster" | "slower"

const ACTIVE: State[] = ["COMPRESSING", "BREATHS", "SWITCH_PROMPT", "PAUSED", "AED_STEPS"]

/**
 * A dock press that lands just after the app changed state on its own (breaths card ended,
 * SWITCH card came or went) was aimed at the previous screen: "Resume" would become "Pause",
 * "Switch" would count a second switch. Such presses are dropped for this long.
 */
const AUTO_CHANGE_GRACE_MS = 600

@component
export class AsclepiusMain extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusMain – CPR session orchestrator</span>')
  @ui.separator
  @ui.group_start("References")
  @input @allowUndefined @hint("Call card + mode card") startCard: AsclepiusStartCardUI
  @input @allowUndefined @hint("Hands outline + metronome ring") chestOverlay: AsclepiusChestOverlayUI
  @input @allowUndefined @hint("Counter, timer, badge, cards above the chest") chestHud: AsclepiusChestHudUI
  @input @allowUndefined @hint("Control dock") dock: AsclepiusDockUI
  @input @allowUndefined @hint("AED step cards") aedCard: AsclepiusAedUI
  @input @allowUndefined @hint("Training summary card") summaryCard: AsclepiusSummaryUI
  @input @allowUndefined @hint("Pinchable manikin chest") chestTarget: AsclepiusChestTarget
  @input @allowUndefined @hint("Click + chime") sound: AsclepiusAudio
  @input @allowUndefined @hint("Parent of the overlay, HUD, dock and AED card; moved to the pinched point") chestAnchor: SceneObject
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint("Starting metronome tempo (guideline range 100–120)")
  @widget(new SliderWidget(100, 120, 5))
  startBpm: number = 110
  @input
  @hint("Training mode: show the summary after Stop")
  trainingMode: boolean = true
  @input
  @hint("Switch interval when the demo toggle on the mode card is on (real value: 120 s)")
  @widget(new SliderWidget(10, 60, 5))
  demoSwitchSecs: number = 20
  @input
  @hint("How long the '2 breaths' card shows before counting restarts")
  @widget(new SliderWidget(3, 10, 0.5))
  breathsCardSecs: number = 5
  @input
  @hint("The SWITCH card hides by itself after this many seconds")
  @widget(new SliderWidget(5, 20, 1))
  switchCardSecs: number = 10
  @input
  @hint("Show the push-hard cue every N seconds of compressions…")
  @widget(new SliderWidget(10, 60, 5))
  cueEverySecs: number = 30
  @input
  @hint("…for this many seconds")
  @widget(new SliderWidget(1, 6, 0.5))
  cueShowSecs: number = 3
  @ui.group_end

  private ctx: CprContext = initialContext("trained", true)
  private readonly config: MachineConfig = {compressionsPerCycle: G.COMPRESSIONS_PER_CYCLE}
  private readonly limits: BpmLimits = {min: G.BPM_MIN, max: G.BPM_MAX, step: G.BPM_STEP}
  private clock: BeatClock = createClock(0, G.BPM_DEFAULT, {min: G.BPM_MIN, max: G.BPM_MAX, step: G.BPM_STEP})
  private lastBeat = -1
  private bpm: number = G.BPM_DEFAULT
  private modeChosen = false
  private demoSwitch = false
  private compressingMs = 0
  private breathsCardAt = -1
  private breathsShown = false
  private switchShownAt = 0
  private pausedAt = 0
  private bannerShown = false
  private aedStep = 0
  private log: SessionLog | null = null
  private lastNow = 0
  private _beats = 0
  private autoChangedAt = -Infinity

  onAwake() {
    this.ctx = initialContext("trained", this.trainingMode)
    // A serialized-unset numeric input arrives as 0: fall back to the guideline default.
    this.bpm = this.startBpm >= G.BPM_MIN && this.startBpm <= G.BPM_MAX ? this.startBpm : G.BPM_DEFAULT
    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.tick())
  }

  // ---------------------------------------------------------------- wiring

  private onStart(): void {
    const missing: string[] = []
    if (!this.startCard) missing.push("startCard")
    if (!this.chestOverlay) missing.push("chestOverlay")
    if (!this.chestHud) missing.push("chestHud")
    if (!this.dock) missing.push("dock")
    if (!this.aedCard) missing.push("aedCard")
    if (!this.summaryCard) missing.push("summaryCard")
    if (!this.chestTarget) missing.push("chestTarget")
    if (!this.chestAnchor) missing.push("chestAnchor")
    if (missing.length > 0) print("[AsclepiusMain] WARNING: not wired: " + missing.join(", "))

    if (this.startCard) {
      this.startCard.onCalled.add(() => this.send({type: "callConfirmed"}))
      this.startCard.onModePicked.add((m: Mode) => this.pickMode(m))
      this.startCard.onDemoToggle.add(() => {
        this.demoSwitch = !this.demoSwitch
        this.startCard.setDemoSwitch(this.demoSwitch, this.demoSwitchSecs)
      })
      this.startCard.setDemoSwitch(this.demoSwitch, this.demoSwitchSecs)
    }
    if (this.chestTarget) this.chestTarget.onPlaced.add((p: vec3) => this.onChestPinched(p))
    if (this.dock) {
      this.dock.onPauseResume.add(() => {
        if (!this.justChangedByItself()) this.pauseResumeButton()
      })
      this.dock.onAed.add(() => {
        if (!this.justChangedByItself()) this.command("aed")
      })
      this.dock.onSwitch.add(() => {
        if (!this.justChangedByItself()) this.command("switch")
      })
      this.dock.onStop.add(() => this.command("stop"))
      this.dock.onSlower.add(() => this.command("slower"))
      this.dock.onFaster.add(() => this.command("faster"))
      this.dock.setTempo(this.bpm)
    }
    if (this.aedCard) this.aedCard.onNext.add(() => this.aedNext())
    if (this.summaryCard) this.summaryCard.onStart.add(() => this.command("start"))

    this.send({type: "start"}) // IDLE -> CALL_FIRST: the call card is the very first thing shown
    print("[AsclepiusMain] ready, state=" + this.ctx.state)
  }

  // ---------------------------------------------------------------- public API (buttons, voice, tests)

  /** One entry point for buttons and (planned) voice keywords. */
  public command(c: Command): void {
    const s = this.ctx.state
    switch (c) {
      case "start":
        if (s === "SUMMARY") this.send({type: "start"}) // SUMMARY -> IDLE (fresh context)
        if (this.ctx.state === "IDLE") this.send({type: "start"}) // IDLE -> CALL_FIRST
        return
      case "pause":
        this.send({type: "pause"})
        return
      case "resume":
        if (s === "BREATHS") this.send({type: "breathsDone"})
        else this.send({type: "resume"})
        return
      case "aed":
        if (s === "PAUSED") this.send({type: "resume"})
        this.send({type: "aed"})
        return
      case "switch":
        if (s === "SWITCH_PROMPT") {
          this.send({type: "switched"})
        } else if (s === "COMPRESSING" || s === "BREATHS") {
          // Early switch (brief default): restart the timer now; counts as a switch.
          if (this.send({type: "switchDue"})) this.send({type: "switched"})
        }
        return
      case "stop":
        this.send({type: "stop"})
        return
      case "faster":
      case "slower":
        this.changeTempo(c === "faster")
        return
    }
  }

  public get state(): State {
    return this.ctx.state
  }
  public get mode(): Mode {
    return this.ctx.mode
  }
  public get count(): number {
    return this.ctx.count
  }
  public get currentBpm(): number {
    return this.bpm
  }
  public get beatsFired(): number {
    return this._beats
  }
  public get switchSecs(): number {
    return this.demoSwitch ? this.demoSwitchSecs : G.SWITCH_SECS
  }
  public get demoSwitchOn(): boolean {
    return this.demoSwitch
  }

  // ---------------------------------------------------------------- input handlers

  private pickMode(m: Mode): void {
    if (this.ctx.state !== "PLACE_HANDS") return
    this.ctx = {...this.ctx, mode: m}
    this.modeChosen = true
    this.render()
  }

  private onChestPinched(p: vec3): void {
    const s = this.ctx.state
    if (s === "PLACE_HANDS" && !this.modeChosen) return // mode card first
    if (s !== "PLACE_HANDS" && ACTIVE.indexOf(s) < 0) return
    if (this.chestAnchor) this.chestAnchor.getTransform().setWorldPosition(p) // place or re-anchor
    if (s === "PLACE_HANDS" || s === "COMPRESSING") this.send({type: "placed"})
  }

  private pauseResumeButton(): void {
    const s = this.ctx.state
    if (s === "PAUSED" || s === "BREATHS") this.command("resume")
    else this.command("pause")
  }

  private aedNext(): void {
    if (this.ctx.state !== "AED_STEPS") return
    const now = this.now()
    this.addLog("aedStep", now)
    this.aedStep++
    if (this.aedStep >= AED_CARD_KEYS.length) this.send({type: "aedDone"})
    else this.showAedStep()
  }

  private changeTempo(up: boolean): void {
    const now = this.now()
    const next = up ? faster(this.clock, now, this.limits) : slower(this.clock, now, this.limits)
    if (next === this.clock) return
    this.clock = next
    this.lastBeat = -1 // setBpm re-anchors; beat numbering restarts on the new clock
    this.bpm = next.bpm
    this.addLog("bpm", now, this.bpm)
    if (this.dock) this.dock.setTempo(this.bpm)
  }

  // ---------------------------------------------------------------- state machine glue

  /** Feed one event to Core/state; on acceptance run entry effects and re-render. */
  private send(ev: CprEvent): boolean {
    const prev = this.ctx
    const next = transition(prev, ev, this.config)
    if (next === prev) return false
    this.ctx = next
    this.onTransition(prev, ev)
    return true
  }

  private onTransition(prev: CprContext, ev: CprEvent): void {
    const now = this.now()
    const from = prev.state
    const to = this.ctx.state

    if (ev.type === "beat") {
      if (to === "BREATHS") this.enterBreaths(now)
      return // counter/ring handled by onBeat
    }

    switch (ev.type) {
      case "start":
        if (to === "IDLE") {
          // SUMMARY -> IDLE: reset session-only flags.
          this.resetSession()
        } else if (to === "CALL_FIRST") {
          this.resetSession()
        }
        break
      case "placed":
        if (from === "PLACE_HANDS") {
          this.log = createLog(now)
          this.addLog("start", now, this.bpm)
          this.compressingMs = 0
          this.startClock(now)
        }
        break
      case "switchDue":
        this.switchShownAt = now
        this.addLog("switchPrompt", now)
        if (this.sound) this.sound.playChime()
        break
      case "switched":
        this.addLog("switched", now)
        this.compressingMs = 0
        this.startClock(now)
        break
      case "breathsDone":
        this.addLog("breathsDone", now)
        this.startClock(now)
        break
      case "aed":
        this.aedStep = 0
        this.addLog("aedStart", now)
        break
      case "aedDone":
        this.addLog("aedDone", now)
        this.startClock(now)
        break
      case "pause":
        this.pausedAt = now
        this.bannerShown = false
        this.addLog("pause", now)
        break
      case "resume":
        this.addLog("resume", now)
        if (to === "COMPRESSING") this.startClock(now)
        else if (to === "BREATHS") this.breathsCardAt = now // restart the breaths card time
        else if (to === "SWITCH_PROMPT") this.switchShownAt = now
        break
      case "stop":
        this.addLog("stop", now)
        if (to === "SUMMARY") this.showSummary(now)
        break
    }
    this.render()
    if (to === "IDLE") this.send({type: "start"}) // untrained stop / new session: back to the call card
  }

  private enterBreaths(now: number): void {
    // Show "30" for one beat, then the breaths card.
    this.showCount(G.COMPRESSIONS_PER_CYCLE)
    this.breathsCardAt = now + periodMs(this.bpm)
    this.breathsShown = false
    this.addLog("breathsStart", now)
    this.render()
  }

  private startClock(now: number): void {
    this.clock = createClock(now, this.bpm, this.limits)
    this.lastBeat = -1
  }

  private resetSession(): void {
    this.modeChosen = false
    this.compressingMs = 0
    this.log = null
    this.breathsShown = false
    this.bannerShown = false
    if (this.chestTarget && this.chestAnchor) this.chestAnchor.getTransform().setWorldPosition(this.chestTarget.defaultPoint)
  }

  // ---------------------------------------------------------------- per-frame

  private tick(): void {
    const now = this.now()
    const dt = this.lastNow > 0 ? Math.max(0, now - this.lastNow) : 0
    this.lastNow = now
    const s = this.ctx.state

    if (s === "COMPRESSING" || s === "BREATHS") {
      this.compressingMs += dt
      if (isSwitchDue(this.compressingMs, this.switchSecs)) {
        this.autoSend({type: "switchDue"})
        return
      }
    }

    if (s === "COMPRESSING") {
      const idx = beatIndexAt(this.clock.t0, now, this.clock.bpm)
      if (idx > this.lastBeat) {
        this.lastBeat = idx
        this.onBeat()
      }
      this.updateCue()
    } else if (s === "BREATHS") {
      if (!this.breathsShown && now >= this.breathsCardAt) {
        this.breathsShown = true
        this.breathsCardAt = now
        this.render()
      }
      if (this.breathsShown && now - this.breathsCardAt >= this.breathsCardSecs * 1000) {
        this.autoSend({type: "breathsDone"})
      }
    } else if (s === "SWITCH_PROMPT") {
      if (now - this.switchShownAt >= this.switchCardSecs * 1000) this.autoSend({type: "switched"})
    } else if (s === "PAUSED") {
      if (!this.bannerShown && pauseWarning(now - this.pausedAt, G.PAUSE_WARN_SECS)) {
        this.bannerShown = true
        if (this.chestHud) this.chestHud.showPauseBanner(true)
        if (this.sound) this.sound.playChime()
      }
    }

    this.updateTimer()
  }

  private updateTimer(): void {
    if (this.chestHud && ACTIVE.indexOf(this.ctx.state) >= 0) {
      this.chestHud.setTimer(switchCountdown(formatMMSS(switchRemainingMs(this.compressingMs, this.switchSecs))))
    }
  }

  private onBeat(): void {
    const before = this.ctx.state
    this.send({type: "beat"})
    if (this.ctx.state !== before) this.autoChangedAt = this.now() // 30th beat -> breaths card
    this._beats++
    if (this.sound) this.sound.playClick()
    if (this.chestOverlay) this.chestOverlay.pulse()
    if (before === "COMPRESSING" && this.ctx.state === "COMPRESSING" && this.chestHud) {
      const n = this.ctx.mode === "trained" ? this.ctx.count : ((this.ctx.count - 1) % G.COMPRESSIONS_PER_CYCLE) + 1
      this.showCount(n)
    }
  }

  /** The count goes to both the numeral above the chest and the 30-tick dial on it. */
  private showCount(n: number): void {
    if (this.chestHud) this.chestHud.setCount(n)
    if (this.chestOverlay) this.chestOverlay.setProgress(n)
  }

  private updateCue(): void {
    if (!this.chestHud) return
    const every = this.cueEverySecs * 1000
    const show = every > 0 && this.compressingMs % every < this.cueShowSecs * 1000
    this.chestHud.setCue(show ? pushHardCue(G.DEPTH_TEXT) : null)
  }

  // ---------------------------------------------------------------- views

  private render(): void {
    const s = this.ctx.state
    const active = ACTIVE.indexOf(s) >= 0

    if (this.startCard) {
      if (s === "CALL_FIRST") this.startCard.showCall()
      else if (s === "PLACE_HANDS" && !this.modeChosen) this.startCard.showMode()
      else this.startCard.hide()
    }
    if (this.summaryCard && s !== "SUMMARY") this.summaryCard.hide()

    if (this.chestHud) {
      if (s === "CALL_FIRST") this.chestHud.resetCall()
      if (s === "PLACE_HANDS") this.chestHud.showPlacementHint(this.modeChosen)
      else if (active) {
        this.chestHud.showRunning()
        this.showCount(this.displayCount())
        if (s === "BREATHS" && this.breathsShown) this.chestHud.showBreaths(breathsTitle(G.BREATHS_PER_CYCLE))
        if (s === "SWITCH_PROMPT") this.chestHud.showSwitch(COPY.switchTitle + "\n" + COPY.switchBody)
        if (s === "PAUSED") this.chestHud.showPauseBanner(this.bannerShown)
        if (s === "BREATHS" && !this.breathsShown) this.showCount(G.COMPRESSIONS_PER_CYCLE)
        this.chestHud.setFrozen(s === "PAUSED" || s === "AED_STEPS" || s === "SWITCH_PROMPT")
      } else this.chestHud.hide()
    }
    if (this.chestOverlay) {
      this.chestOverlay.setVisible(active)
      this.chestOverlay.setFrozen(s !== "COMPRESSING" && s !== "BREATHS")
    }
    if (this.dock) {
      this.dock.setVisible(active)
      this.dock.setResumeMode(s === "PAUSED" || s === "BREATHS")
      this.dock.setTempo(this.bpm)
    }
    if (this.aedCard) {
      if (s === "AED_STEPS") this.showAedStep()
      else this.aedCard.hide()
    }
    this.updateTimer() // the countdown shown with a new card is always current (0:00 with SWITCH)
  }

  private displayCount(): number {
    const c = this.ctx.count
    if (c <= 0) return this.ctx.state === "BREATHS" ? G.COMPRESSIONS_PER_CYCLE : 1
    return this.ctx.mode === "trained" ? c : ((c - 1) % G.COMPRESSIONS_PER_CYCLE) + 1
  }

  private showAedStep(): void {
    if (!this.aedCard) return
    const key = AED_CARD_KEYS[this.aedStep]
    this.aedCard.showStep(this.aedStep, AED_CARD_KEYS.length, COPY[key], key === "aedCardPads")
  }

  private showSummary(now: number): void {
    if (!this.summaryCard) return
    const log = this.log ?? createLog(now)
    const sum = summarize(log, now, G.PAUSE_WARN_SECS)
    const avg = averageBpm(log, now, this.bpm)
    this.summaryCard.show([
      {label: COPY.summaryAvgBpm, value: Math.round(avg) + " / min"},
      {label: COPY.summaryPauses, value: String(sum.pauses)},
      {label: COPY.summaryLongestPause, value: formatMMSS(sum.longestPauseMs)},
      {label: COPY.summarySwitches, value: String(sum.switches)},
    ])
  }

  // ---------------------------------------------------------------- helpers

  /** A transition the app makes on its own (timers, beat count), not the user. */
  private autoSend(ev: CprEvent): boolean {
    const accepted = this.send(ev)
    if (accepted) this.autoChangedAt = this.now()
    return accepted
  }

  private justChangedByItself(): boolean {
    return this.now() - this.autoChangedAt < AUTO_CHANGE_GRACE_MS
  }

  private addLog(kind: LogKind, atMs: number, bpm?: number): void {
    if (!this.log) return
    this.log = logEvent(this.log, bpm === undefined ? {kind, atMs} : {kind, atMs, bpm})
  }

  private now(): number {
    return getTime() * 1000
  }
}
