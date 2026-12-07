/**
 * AsclepiusSummaryUI — training summary card after Stop (training mode), 70 cm in front.
 *
 * Owns: a card with title, disclaimer, four rows (average set tempo, pauses, longest pause,
 * switches), the training tag and a "Start" button that begins a new session in one step.
 * Scene hosts: SummaryLayout/{SummaryTitle, SummaryDisclaimer, SummaryRows/Row0..Row3,
 * SummaryTrainingTag, SummaryStartButton}. Emits onStart. Must not: compute the summary.
 */
import Event from "InteractionKit.lspkg/Utils/Event"
import {COPY} from "./Core/copy"
import {
  AMBER,
  BONE,
  FONT_NUM_MED,
  MINT,
  MIST,
  HeadFollow,
  Reveal,
  button,
  mix,
  childObject,
  dim,
  faceCamera,
  findCameraTransform,
  flexColumn,
  flexItem,
  floatingText,
  host,
  label,
  cardBacking,
  roundedRect,
  pill,
  tagStyle,
  bindRectFixer,
} from "./AsclepiusSharedUI"

export interface SummaryRow {
  label: string
  value: string
}

@component
export class AsclepiusSummaryUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusSummaryUI – training summary</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input("vec2", "{30,24}")
  @hint("Card size in cm")
  cardSize: vec2 = new vec2(30, 24)
  @ui.group_end

  public readonly onStart = new Event<void>()

  private rows: Text[] = []
  private values: Text[] = []
  private reveal: Reveal | null = null
  private follow: HeadFollow | null = null

  onAwake() {
    const me = "AsclepiusSummaryUI"
    const root = this.getSceneObject()
    const w = this.cardSize.x
    const h = this.cardSize.y
    flexColumn(host(root, "SummaryLayout", me), w - 4, h + 2, 0.5)
    label(host(root, "SummaryTitle", me), COPY.summaryTitle, 60, BONE, w - 4, 3)
    label(host(root, "SummaryDisclaimer", me), COPY.summaryDisclaimer, 30, MIST, w - 4, 1.8)
    const rowsObj = host(root, "SummaryRows", me)
    flexColumn(rowsObj, w - 6, 11, 0.4)
    flexItem(rowsObj, w - 6, 11)
    // A real table: label left (words), value right (numerals), hairline between rows.
    for (let i = 0; i < 4; i++) {
      const rowObj = host(root, "Row" + i, me)
      const t = label(rowObj, "", 38, mix(MIST, BONE, 0.35), w - 6, 2.3)
      t.horizontalAlignment = HorizontalAlignment.Left
      this.rows.push(t)
      this.values.push(floatingText(rowObj, "Value", "", 52, BONE, new vec3(0, 0, 0.05), w - 6, 2.3, FONT_NUM_MED, HorizontalAlignment.Right))
      if (i < 3) roundedRect(childObject(rowObj, "Rule", new vec3(0, -1.35, 0)), w - 6, 0.06, 0.03, dim(MIST, 0.35), 18)
    }
    const tagObj = host(root, "SummaryTrainingTag", me)
    tagStyle(label(tagObj, COPY.trainingTag, 24, AMBER, w - 4, 1.8))
    pill(childObject(tagObj, "TagPill", new vec3(0, 0, -0.05)), 16.5, 1.9, dim(AMBER, 0.8))
    button(host(root, "SummaryStartButton", me), COPY.startButton, 14, 4, "Prism", () => this.onStart.invoke(), undefined, 52)

    // Content (title, note, four rows, tag, button) needs ~25 cm; the panel grows to fit it
    // plus a header band on top for the "Session complete" eyebrow.
    const panelH = h + 7
    const panelY = 1
    cardBacking(root, w, panelH, MINT).layout(w, panelH, panelY)
    const eyebrow = floatingText(root, "SummaryEyebrow", COPY.summaryEyebrow, 30, MINT, new vec3(0, panelY + panelH / 2 - 2.4, 0.4), w - 6, 1.6)
    tagStyle(eyebrow, 0.2)
    bindRectFixer(this)
    const cam = findCameraTransform()
    this.reveal = new Reveal(root)
    this.follow = new HeadFollow(root, cam)
    this.createEvent("UpdateEvent").bind(() => {
      const dt = getDeltaTime()
      if (this.follow) this.follow.update(dt)
      faceCamera(root, cam)
      if (this.reveal) this.reveal.update(dt)
    })
    root.enabled = false
  }

  public show(rows: SummaryRow[]): void {
    for (let i = 0; i < this.rows.length; i++) {
      const r = rows[i]
      this.rows[i].text = r ? r.label : ""
      this.values[i].text = r ? r.value : ""
    }
    if (this.follow) this.follow.snap()
    this.getSceneObject().enabled = true
  }

  public hide(): void {
    this.getSceneObject().enabled = false
  }

  public get isVisible(): boolean {
    return this.getSceneObject().enabled
  }
}
