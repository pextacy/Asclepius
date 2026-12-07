/**
 * AsclepiusStartCardUI — the call card and the mode card (same spot, one card).
 *
 * Call view: an alarm-red eyebrow with a live dot, a huge instrument-style "112", the
 * "Call 112 — speaker on" line, the dispatcher hint, the "Called" action and the training tag.
 * Mode view: "Choose mode", the two mode buttons and the demo-switch toggle.
 * Inputs: none required; scene hosts are found by name under this SceneObject.
 * Emits: onCalled, onModePicked(mode), onDemoToggle. Must not: hold session state.
 */
import Event from "InteractionKit.lspkg/Utils/Event"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {Mode} from "./Core/state"
import {COPY, callCardTitle, demoSwitchLabel, flowStep, modeTrainedButton, modeTrainedSub} from "./Core/copy"
import {BREATHS_PER_CYCLE, COMPRESSIONS_PER_CYCLE, EMERGENCY_NUMBER} from "./Core/guidelines"
import {
  ALARM,
  AMBER,
  BONE,
  FONT_NUM,
  MINT,
  MIST,
  HeadFollow,
  PANEL_RAISED,
  Panel,
  Reveal,
  SLATE,
  breathe,
  button,
  childObject,
  dim,
  faceCamera,
  findCameraTransform,
  flexColumn,
  floatingText,
  host,
  label,
  pill,
  roundedRect,
  setButtonText,
  tagStyle,
  bindRectFixer,
} from "./AsclepiusSharedUI"

/** Extra panel height above the content column, holding the eyebrow and the big number. */
const HEADER_CM = 9
/** Mode view: eyebrow + title + two two-line keys + demo toggle. */
const MODE_COL_H = 21
const MODE_PANEL_H = 25
const MODE_PANEL_Y = 0.8
/** Pre-CPR flow: call (1) → mode (2) → hands on the chest (3). */
const FLOW_STEPS = 3

@component
export class AsclepiusStartCardUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusStartCardUI – call card + mode card</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input("vec2", "{30,18}")
  @hint("Card size in cm (brief: about 30 x 18 cm)")
  cardSize: vec2 = new vec2(30, 18)

  @input
  @hint("Show the 'TRAINING — not a medical device' tag")
  showTrainingTag: boolean = true
  @ui.group_end

  public readonly onCalled = new Event<void>()
  public readonly onModePicked = new Event<Mode>()
  public readonly onDemoToggle = new Event<void>()

  private callView: SceneObject | null = null
  private modeView: SceneObject | null = null
  private demoButton: SceneObject | null = null
  private header: SceneObject | null = null
  private bigNumber: Text | null = null
  private liveDot: RoundedRectangle | null = null
  private panel: Panel | null = null
  private modeHeader: SceneObject | null = null
  private knobObj: SceneObject | null = null
  private knob: RoundedRectangle | null = null
  private track: RoundedRectangle | null = null
  private reveal: Reveal | null = null
  private follow: HeadFollow | null = null
  private t = 0

  onAwake() {
    const me = "AsclepiusStartCardUI"
    const root = this.getSceneObject()
    this.callView = host(root, "CallView", me)
    this.modeView = host(root, "ModeView", me)
    const w = this.cardSize.x
    const h = this.cardSize.y

    // ---- Call view: content column (bottom part of the card) ----
    flexColumn(this.callView, w - 4, h - 2, 0.7)
    label(host(root, "CallTitle", me), callCardTitle(EMERGENCY_NUMBER), 64, BONE, w - 4, 3)
    label(host(root, "CallBody", me), COPY.callCardBody, 40, MIST, w - 4, 2.2)
    const calledObj = host(root, "CalledButton", me)
    button(calledObj, COPY.calledButton, 17, 5, "Prism", () => this.onCalled.invoke(), undefined, 56)
    const tag = host(root, "CallTrainingTag", me)
    tagStyle(label(tag, COPY.trainingTag, 24, AMBER, w - 4, 1.8))
    pill(childObject(tag, "TagPill", new vec3(0, 0, -0.05)), 16.5, 1.9, dim(AMBER, 0.8))
    tag.enabled = this.showTrainingTag

    // ---- Call view: header above the column — eyebrow + the number itself ----
    this.header = childObject(root, "CallHeader", new vec3(0, h / 2, 0.4))
    const eyebrow = floatingText(this.header, "CallEyebrow", "Emergency call", 30, ALARM, new vec3(0.9, HEADER_CM - 2.3, 0), w - 6, 1.6)
    tagStyle(eyebrow, 0.2)
    const dotObj = childObject(this.header, "LiveDot", new vec3(-4.9, HEADER_CM - 2.3, 0))
    this.liveDot = roundedRect(dotObj, 0.9, 0.9, 0.45, ALARM, 19)
    this.bigNumber = floatingText(this.header, "CallNumber", EMERGENCY_NUMBER, 340, ALARM, new vec3(0, HEADER_CM / 2 - 1.6, 0), w - 4, 6, FONT_NUM)

    // ---- Mode view ----
    flexColumn(this.modeView, w - 4, MODE_COL_H, 0.8)
    label(host(root, "ModeTitle", me), COPY.modeCardTitle, 56, BONE, w - 4, 3)
    button(
      host(root, "TrainedButton", me),
      modeTrainedButton(COMPRESSIONS_PER_CYCLE, BREATHS_PER_CYCLE),
      24, 6, "Prism", () => this.onModePicked.invoke("trained"), undefined, 50,
      modeTrainedSub(COMPRESSIONS_PER_CYCLE, BREATHS_PER_CYCLE),
    )
    button(
      host(root, "UntrainedButton", me),
      COPY.modeUntrainedButton,
      24, 6, "Prism", () => this.onModePicked.invoke("untrained"), undefined, 50,
      COPY.modeUntrainedSub,
    )
    this.demoButton = host(root, "DemoSwitchButton", me)
    button(this.demoButton, demoSwitchLabel(false, 20), 24, 3, "Ghost", () => this.onDemoToggle.invoke(), undefined, 30)
    // A real switch next to the demo label: track + knob (off = slate left, on = amber right).
    const sw = childObject(this.demoButton, "DemoToggle", new vec3(-8.4, 0, 0.05))
    this.track = roundedRect(sw, 2.6, 1.3, 0.65, PANEL_RAISED, 18)
    this.track.border = true
    this.track.borderSize = 0.08
    this.track.borderColor = dim(SLATE, 1.3)
    this.knobObj = childObject(sw, "Knob", new vec3(-0.65, 0, 0.03))
    this.knob = roundedRect(this.knobObj, 0.95, 0.95, 0.475, SLATE, 19)

    // Mode header: the step eyebrow sits above the column, under the progress rule.
    this.modeHeader = childObject(root, "ModeHeader", new vec3(0, MODE_PANEL_Y + MODE_PANEL_H / 2 - 2.0, 0.4))
    tagStyle(floatingText(this.modeHeader, "ModeEyebrow", flowStep(2, FLOW_STEPS), 30, MINT, vec3.zero(), w - 6, 1.6), 0.2)
    this.modeHeader.enabled = false

    this.panel = new Panel(root, w, h + HEADER_CM, ALARM)
    this.panel.layout(w, h + HEADER_CM, HEADER_CM / 2)
    this.panel.setSteps(1, FLOW_STEPS)

    bindRectFixer(this)
    const cam = findCameraTransform()
    this.reveal = new Reveal(root)
    this.follow = new HeadFollow(root, cam)
    this.follow.snap()
    this.createEvent("UpdateEvent").bind(() => {
      const dt = getDeltaTime()
      if (this.follow) this.follow.update(dt)
      faceCamera(root, cam)
      if (this.reveal) this.reveal.update(dt)
      this.animate(dt)
    })

    this.modeView.enabled = false
  }

  /** Call card: "Call 112 — speaker on" + "Called". */
  public showCall(): void {
    this.appear()
    if (this.callView) this.callView.enabled = true
    if (this.modeView) this.modeView.enabled = false
    if (this.header) this.header.enabled = true
    if (this.modeHeader) this.modeHeader.enabled = false
    if (this.panel) {
      this.panel.layout(this.cardSize.x, this.cardSize.y + HEADER_CM, HEADER_CM / 2)
      this.panel.setAccent(ALARM)
      this.panel.setSteps(1, FLOW_STEPS)
    }
  }

  /** Mode card at the same spot. */
  public showMode(): void {
    this.appear()
    if (this.callView) this.callView.enabled = false
    if (this.modeView) this.modeView.enabled = true
    if (this.header) this.header.enabled = false
    if (this.modeHeader) this.modeHeader.enabled = true
    if (this.panel) {
      this.panel.layout(this.cardSize.x, MODE_PANEL_H, MODE_PANEL_Y)
      this.panel.setAccent(MINT)
      this.panel.setSteps(2, FLOW_STEPS)
    }
  }

  /** Every view change replays the entrance; a card coming back from hidden re-centres first. */
  private appear(): void {
    const root = this.getSceneObject()
    if (!root.enabled && this.follow) this.follow.snap()
    root.enabled = true
    if (this.reveal) this.reveal.play()
  }

  public hide(): void {
    this.getSceneObject().enabled = false
  }

  public setDemoSwitch(on: boolean, secs: number): void {
    if (this.demoButton) setButtonText(this.demoButton, demoSwitchLabel(on, secs))
    if (this.knobObj) this.knobObj.getTransform().setLocalPosition(new vec3(on ? 0.65 : -0.65, 0, 0.03))
    if (this.knob) this.knob.backgroundColor = on ? AMBER : SLATE
    if (this.track) this.track.borderColor = on ? dim(AMBER, 0.8) : dim(SLATE, 1.3)
  }

  /** Visible view name for tests/inspection: "call" | "mode" | "hidden". */
  public get visibleView(): string {
    if (!this.getSceneObject().enabled) return "hidden"
    if (this.callView && this.callView.enabled) return "call"
    if (this.modeView && this.modeView.enabled) return "mode"
    return "hidden"
  }

  /** Slow, calm life: the number glows a little brighter and dimmer; the live dot blinks. */
  private animate(dt: number): void {
    if (!this.header || !this.header.enabled) return
    this.t += dt
    if (this.bigNumber) this.bigNumber.textFill.color = dim(ALARM, 0.78 + 0.22 * breathe(this.t, 2.4))
    if (this.liveDot) this.liveDot.backgroundColor = dim(ALARM, 0.25 + 0.75 * breathe(this.t, 1.2))
  }
}
