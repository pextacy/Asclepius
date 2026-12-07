/**
 * AsclepiusAedUI — AED step cards, one at a time, about 60 cm above the chest, facing the user.
 *
 * Owns: a 30 × 20 cm card turned toward the user: step counter, step text, a pad-position picture
 * (torso outline + two pads, shown on the pads step) and the "Next" button.
 * Scene hosts: AedLayout/{AedStepCounter, AedStepText, PadPicture/{PadUpperRight, PadLowerLeft},
 * AedNextButton}. Emits onNext. Must not: track which step is current.
 */
import Event from "InteractionKit.lspkg/Utils/Event"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {COPY, aedStepCounter} from "./Core/copy"
import {
  AMBER,
  BONE,
  MINT,
  PANEL_RAISED,
  Panel,
  Reveal,
  button,
  childObject,
  dim,
  faceCamera,
  findCameraTransform,
  flexColumn,
  flexItem,
  host,
  label,
  cardBacking,
  outline,
  roundedRect,
  tagStyle,
  bindRectFixer,
} from "./AsclepiusSharedUI"

@component
export class AsclepiusAedUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusAedUI – AED step cards</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input("vec2", "{30,20}")
  @hint("Card size in cm (brief: 30 x 20 cm)")
  cardSize: vec2 = new vec2(30, 20)
  @input("vec4", "{1,0.788,0.42,1}")
  @hint("Pad colour in the pad-position picture")
  @widget(new ColorWidget())
  padColor: vec4 = new vec4(1, 0.788, 0.42, 1)
  @ui.group_end

  public readonly onNext = new Event<void>()

  private stepCounter: Text | null = null
  private stepText: Text | null = null
  private picture: SceneObject | null = null
  private layout: FlexLayout | null = null
  private _step = -1
  private panel: Panel | null = null
  private reveal: Reveal | null = null

  onAwake() {
    const me = "AsclepiusAedUI"
    const root = this.getSceneObject()
    const w = this.cardSize.x
    const h = this.cardSize.y
    this.layout = flexColumn(host(root, "AedLayout", me), w - 4, h, 0.6)
    // "STEP n OF 4" eyebrow: the AED steps are a real sequence.
    this.stepCounter = label(host(root, "AedStepCounter", me), "", 30, MINT, w - 4, 1.6)
    this.stepText = label(host(root, "AedStepText", me), "", 76, BONE, w - 4, 4.6)

    // Pad picture: a patient seen from the front — head, neck, torso in quiet bone line on a
    // raised fill; the two pads are the only solid, warm shapes, so the eye goes straight to them.
    this.picture = host(root, "PadPicture", me)
    flexItem(this.picture, 10, 9)
    const line = dim(BONE, 0.75)
    const torso = roundedRect(childObject(this.picture, "Torso", new vec3(0, -1.1, 0)), 7.6, 6.6, 2.0, PANEL_RAISED, 17)
    torso.border = true
    torso.borderSize = 0.12
    torso.borderColor = line
    outline(childObject(this.picture, "Neck", new vec3(0, 2.55, 0.01)), 1.6, 1.0, 0.3, line, 0.12, 17)
    outline(childObject(this.picture, "Head", new vec3(0, 3.6, 0.01)), 2.4, 2.0, 1.0, line, 0.12, 17)
    // Breastbone hint: a short centre line, so "upper right" / "lower left" have a reference.
    roundedRect(childObject(this.picture, "Sternum", new vec3(0, -0.2, 0.02)), 0.1, 2.6, 0.05, dim(BONE, 0.45), 18)
    // As you face the patient: their upper right chest is on your left, lower left side on your right.
    const pads: [string, vec3][] = [
      ["PadUpperRight", new vec3(-1.9, 0.6, 0.05)],
      ["PadLowerLeft", new vec3(2.5, -2.6, 0.05)],
    ]
    for (const [name, pos] of pads) {
      const pad = host(root, name, me)
      pad.getTransform().setLocalPosition(pos)
      roundedRect(pad, 2.2, 2.8, 0.45, this.padColor, 19)
    }

    button(host(root, "AedNextButton", me), COPY.aedNextButton, 14, 4, "Prism", () => this.onNext.invoke(), undefined, 56)

    // Pads step needs ~21 cm (eyebrow, two-line text, picture, button): the panel is 4.5 cm taller.
    this.panel = cardBacking(root, w, h + 4.5, MINT)
    // Sit clear above the HUD column (badge · counter · timer), which ends ~45 cm over the chest.
    const p = root.getTransform().getLocalPosition()
    root.getTransform().setLocalPosition(new vec3(p.x, Math.max(p.y, 70), p.z))
    this.reveal = new Reveal(root)
    bindRectFixer(this)
    const cam = findCameraTransform()
    this.createEvent("UpdateEvent").bind(() => {
      faceCamera(root, cam)
      if (this.reveal) this.reveal.update(getDeltaTime())
    })
    root.enabled = false
  }

  /** Show card `index` (0-based) of `total` with its text; the picture only on the pads step. */
  public showStep(index: number, total: number, text: string, showPads: boolean): void {
    this._step = index
    this.getSceneObject().enabled = true
    if (this.stepCounter) {
      this.stepCounter.text = aedStepCounter(index + 1, total)
      tagStyle(this.stepCounter, 0.2)
    }
    if (this.stepText) this.stepText.text = text
    if (this.picture) this.picture.enabled = showPads
    if (this.layout) this.layout.refreshChildren() // the picture joins/leaves the column
    if (this.panel) this.panel.setSteps(index + 1, total) // the rule doubles as step progress
    if (this.reveal) this.reveal.play()
  }

  public hide(): void {
    this._step = -1
    this.getSceneObject().enabled = false
  }

  public get visibleStep(): number {
    return this.getSceneObject().enabled ? this._step : -1
  }

  public get stepTextValue(): string {
    return this.stepText ? this.stepText.text : ""
  }
}
