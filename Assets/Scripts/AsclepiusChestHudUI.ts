/**
 * AsclepiusChestHudUI — everything that floats 15 cm above the chest, turned toward the user:
 * the red "Call 112" badge, the big 1…30 counter, the switch countdown, the push-hard cue,
 * the "Pinch the chest" hint, the status card ("Give 2 breaths" / "SWITCH") and the red
 * "Resume compressions now" pause banner.
 *
 * Scene hosts (under HudLayout): Badge, HintText, CounterText, StatusCard/StatusText,
 * TimerText, CueText, PauseBanner/PauseBannerText. Laid out by a UIKit FlexLayout column.
 * Must not: hold session state. AsclepiusMain pushes everything through the setters.
 */
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {COPY, callBadge} from "./Core/copy"
import {EMERGENCY_NUMBER} from "./Core/guidelines"
import {formatMMSS} from "./Core/timers"
import {
  ALARM,
  AMBER,
  BONE,
  FONT_NUM,
  FONT_NUM_MED,
  HUD_ORDER,
  HUD_TEXT_ORDER,
  MINT,
  MIST,
  PANEL,
  SLATE,
  breathe,
  childObject,
  dim,
  faceCamera,
  findCameraTransform,
  flexColumn,
  flexItem,
  host,
  label,
  pill,
  roundedRect,
  setTextOrder,
  bindRectFixer,
} from "./AsclepiusSharedUI"

@component
export class AsclepiusChestHudUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusChestHudUI – counter, timer, badge, cards</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint("Counter font size (brief: numerals about 10 cm tall)")
  @widget(new SliderWidget(200, 1400, 20))
  counterTextSize: number = 1000
  @input
  @hint("Turn the HUD toward the user every frame")
  faceUser: boolean = true
  @ui.group_end

  private layout: FlexLayout | null = null
  private badge: SceneObject | null = null
  private hint: SceneObject | null = null
  private counterObj: SceneObject | null = null
  private counter: Text | null = null
  private statusCard: SceneObject | null = null
  private statusText: Text | null = null
  private statusRect: RoundedRectangle | null = null
  private timerObj: SceneObject | null = null
  private timer: Text | null = null
  private cue: SceneObject | null = null
  private cueText: Text | null = null
  private banner: SceneObject | null = null
  private cam: Transform | null = null
  private frozen = false
  private badgeText: Text | null = null
  private liveDot: RoundedRectangle | null = null
  private callStart = -1
  private t = 0
  private pop = 1
  private bannerRect: RoundedRectangle | null = null
  private switchMode = false

  onAwake() {
    const me = "AsclepiusChestHudUI"
    const root = this.getSceneObject()
    const layoutObj = host(root, "HudLayout", me)
    this.layout = flexColumn(layoutObj, 36, 40, 0.6)
    // Lift the column so the timer pill clears the chest dial when seen from a kneeling angle.
    const lp = layoutObj.getTransform().getLocalPosition()
    layoutObj.getTransform().setLocalPosition(new vec3(lp.x, lp.y + 7, lp.z))

    // Live-call pill: blinking dot · "Call 112" · call duration — the call stays on speaker.
    this.badge = host(root, "Badge", me)
    this.badgeText = label(this.badge, callBadge(EMERGENCY_NUMBER), 90, BONE, 20, 3.2, FONT_NUM_MED)
    pill(childObject(this.badge, "BadgePill", new vec3(0, 0, -0.08)), 19, 3.4, dim(ALARM, 0.9), HUD_ORDER)
    const dotObj = childObject(this.badge, "LiveDot", new vec3(-7.6, 0, 0.05))
    this.liveDot = roundedRect(dotObj, 0.9, 0.9, 0.45, ALARM, HUD_ORDER + 1)

    this.hint = host(root, "HintText", me)
    label(this.hint, COPY.pinchChestHint, 130, MINT, 36, 4.5)

    // The count: tall instrument numerals, no effects — the dial on the chest carries the motion.
    this.counterObj = host(root, "CounterText", me)
    this.counter = label(this.counterObj, "1", this.counterTextSize, BONE, 30, 14, FONT_NUM)

    this.statusCard = host(root, "StatusCard", me)
    flexItem(this.statusCard, 32, 9.5)
    this.statusRect = roundedRect(this.statusCard, 32, 9.5, 1.8, new vec4(PANEL.x, PANEL.y, PANEL.z, 0.55), HUD_ORDER)
    this.statusRect.border = true
    this.statusRect.borderSize = 0.16
    this.statusRect.borderColor = MINT
    const statusTextObj = host(root, "StatusText", me)
    this.statusText = label(statusTextObj, "", 120, BONE, 30, 8.5)
    statusTextObj.getTransform().setLocalPosition(new vec3(0, 0, 0.1))

    this.timerObj = host(root, "TimerText", me)
    this.timer = label(this.timerObj, "", 100, MIST, 34, 3.2, FONT_NUM_MED)
    pill(childObject(this.timerObj, "TimerPill", new vec3(0, 0, -0.08)), 15, 3.4, dim(MIST, 0.5), HUD_ORDER)

    this.cue = host(root, "CueText", me)
    this.cueText = label(this.cue, "", 100, AMBER, 34, 3.2)

    // Resume-now banner: the one solid red surface in the whole Lens.
    this.banner = host(root, "PauseBanner", me)
    flexItem(this.banner, 34, 5)
    this.bannerRect = roundedRect(this.banner, 34, 5, 2.5, dim(ALARM, 0.62), HUD_ORDER)
    const bannerTextObj = host(root, "PauseBannerText", me)
    label(bannerTextObj, COPY.pausedWarning, 104, BONE, 33, 4.5)
    bannerTextObj.getTransform().setLocalPosition(new vec3(0, 0, 0.1))

    bindRectFixer(this)
    // HUD text draws before the card panels (see HUD_TEXT_ORDER), so a card held in front
    // of the chest covers the HUD instead of the HUD text bleeding through it.
    setTextOrder(root, HUD_TEXT_ORDER)
    this.cam = findCameraTransform()
    this.createEvent("UpdateEvent").bind(() => {
      if (this.faceUser) faceCamera(root, this.cam)
      this.animate(getDeltaTime())
    })
    this.hide()
  }

  // ---- views ---------------------------------------------------------------

  /** After "Called", before placement: the 112 badge, plus the hint once a mode is picked. */
  public showPlacementHint(withHint: boolean = true): void {
    this.getSceneObject().enabled = true
    if (this.callStart < 0) this.callStart = getTime()
    this.setOnly({badge: true, hint: withHint})
  }

  /** From placement until Stop: badge + counter + timer. */
  public showRunning(): void {
    this.getSceneObject().enabled = true
    this.setOnly({badge: true, counter: true, timer: true})
  }

  public hide(): void {
    this.getSceneObject().enabled = false
  }

  public setCount(n: number): void {
    if (!this.counter) return
    if (this.counter.text !== String(n) && !this.frozen) this.pop = 1.08 // each compression pops the numeral
    this.counter.text = String(n)
  }

  /** New session: the call timer restarts with the next "Called". */
  public resetCall(): void {
    this.callStart = -1
  }

  public setTimer(text: string): void {
    if (this.timer) this.timer.text = text
  }

  public setCue(text: string | null): void {
    if (!this.cue || !this.cueText) return
    const on = text !== null
    if (on) this.cueText.text = text as string
    if (this.cue.enabled !== on) {
      this.cue.enabled = on
      this.relayout()
    }
  }

  /** "Give 2 breaths" card in place of the counter (trained mode). */
  public showBreaths(text: string | null): void {
    this.switchMode = false
    this.showStatus(text, BONE, MINT)
  }

  /** Large red SWITCH card. */
  public showSwitch(text: string | null): void {
    this.switchMode = text !== null
    this.showStatus(text, ALARM, ALARM)
  }

  public showPauseBanner(on: boolean): void {
    if (this.banner && this.banner.enabled !== on) {
      this.banner.enabled = on
      this.relayout()
    }
  }

  /** Paused / AED: counter and timer freeze and turn grey. */
  public setFrozen(frozen: boolean): void {
    this.frozen = frozen
    if (this.counter) this.counter.textFill.color = frozen ? SLATE : BONE
    if (this.timer) this.timer.textFill.color = frozen ? SLATE : MIST
  }

  // ---- read-only state for tests / inspection -------------------------------

  public get counterText(): string {
    return this.counter && this.counterObj && this.counterObj.enabled ? this.counter.text : ""
  }
  public get statusTextValue(): string {
    return this.statusText && this.statusCard && this.statusCard.enabled ? this.statusText.text : ""
  }
  public get timerText(): string {
    return this.timer ? this.timer.text : ""
  }
  public get badgeVisible(): boolean {
    return !!this.badge && this.badge.enabled && this.getSceneObject().enabled
  }
  public get pauseBannerVisible(): boolean {
    return !!this.banner && this.banner.enabled && this.getSceneObject().enabled
  }
  public get isFrozen(): boolean {
    return this.frozen
  }

  // ---- internals -------------------------------------------------------------

  private showStatus(text: string | null, color: vec4, accent: vec4): void {
    if (!this.statusCard || !this.statusText || !this.counterObj) return
    const on = text !== null
    if (on) {
      this.statusText.text = text as string
      this.statusText.textFill.color = color
      if (this.statusRect) this.statusRect.borderColor = accent
    }
    this.statusCard.enabled = on
    this.counterObj.enabled = !on
    this.relayout()
  }

  private setOnly(v: {badge?: boolean; hint?: boolean; counter?: boolean; timer?: boolean}): void {
    if (this.badge) this.badge.enabled = !!v.badge
    if (this.hint) this.hint.enabled = !!v.hint
    if (this.counterObj) this.counterObj.enabled = !!v.counter
    if (this.timerObj) this.timerObj.enabled = !!v.timer
    if (this.statusCard) this.statusCard.enabled = false
    if (this.cue) this.cue.enabled = false
    if (this.banner) this.banner.enabled = false
    this.relayout()
  }

  private animate(dt: number): void {
    this.t += dt
    // Live-call pill: dot blinks slowly, duration ticks.
    if (this.badge && this.badge.enabled) {
      if (this.liveDot) this.liveDot.backgroundColor = dim(ALARM, 0.25 + 0.75 * breathe(this.t, 1.2))
      if (this.badgeText && this.callStart >= 0) {
        this.badgeText.text = callBadge(EMERGENCY_NUMBER) + "   " + formatMMSS((getTime() - this.callStart) * 1000)
      }
    }
    // Counter: a short press-in on each compression (numeral dips, then springs back).
    if (this.counterObj && this.pop > 1) {
      this.pop = Math.max(1, this.pop - dt * 0.6)
      const s = 1 - (this.pop - 1) // 0.92 → 1
      this.counterObj.getTransform().setLocalScale(new vec3(s, s, 1))
    }
    // Alarm surfaces pulse at ~1 Hz — the only fast motion in the Lens, kept for alarms.
    const blink = breathe(this.t, 1.0)
    if (this.bannerRect && this.banner && this.banner.enabled) this.bannerRect.backgroundColor = dim(ALARM, 0.45 + 0.3 * blink)
    if (this.statusRect && this.statusCard && this.statusCard.enabled && this.switchMode) {
      this.statusRect.borderColor = dim(ALARM, 0.5 + 0.5 * blink)
    }
  }

  private relayout(): void {
    if (this.layout) this.layout.refreshChildren()
  }
}
