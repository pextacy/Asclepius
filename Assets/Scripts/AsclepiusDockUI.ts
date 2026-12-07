/**
 * AsclepiusDockUI — the control dock on the floor-side edge, 20 cm toward the user from the chest:
 * Pause/Resume, AED, Switch, Stop, Slower, Faster (big ~6 cm UIKit Buttons) + the tempo label.
 *
 * Scene hosts: DockLayout/TempoText, DockLayout/ButtonRow/{PauseButton, AedButton, SwitchButton,
 * StopButton, SlowerButton, FasterButton}. Icons come in as Texture inputs (from /icon-selector).
 * Emits one event per button. Must not: decide what a button does — AsclepiusMain does.
 */
import Event from "InteractionKit.lspkg/Utils/Event"
import {COPY, tempoLabel} from "./Core/copy"
import {BPM_DEFAULT} from "./Core/guidelines"
import {FONT_NUM_MED, MINT, button, childObject, dim, flexColumn, flexRow, flexItem, host, label, pill, setButtonIcon, setButtonText, bindRectFixer} from "./AsclepiusSharedUI"

@component
export class AsclepiusDockUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusDockUI – control dock</span>')
  @ui.separator
  @ui.group_start("References")
  @input @allowUndefined @hint("Pause icon") pauseIcon: Texture
  @input @allowUndefined @hint("Resume (play) icon") resumeIcon: Texture
  @input @allowUndefined @hint("AED icon") aedIcon: Texture
  @input @allowUndefined @hint("Switch rescuers icon") switchIcon: Texture
  @input @allowUndefined @hint("Stop icon") stopIcon: Texture
  @input @allowUndefined @hint("Slower icon") slowerIcon: Texture
  @input @allowUndefined @hint("Faster icon") fasterIcon: Texture
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint("Button size in cm (brief: about 6 cm)")
  @widget(new SliderWidget(4, 9, 0.5))
  buttonSizeCm: number = 6
  @input
  @hint("Gap between buttons in cm")
  @widget(new SliderWidget(0.5, 4, 0.25))
  gapCm: number = 1.5
  @ui.group_end

  public readonly onPauseResume = new Event<void>()
  public readonly onAed = new Event<void>()
  public readonly onSwitch = new Event<void>()
  public readonly onStop = new Event<void>()
  public readonly onSlower = new Event<void>()
  public readonly onFaster = new Event<void>()

  private pauseObj: SceneObject | null = null
  private tempo: Text | null = null
  private showingResume = false

  onAwake() {
    const me = "AsclepiusDockUI"
    const root = this.getSceneObject()
    const s = this.buttonSizeCm
    const g = this.gapCm
    const rowW = 6 * s + 5 * g
    flexColumn(host(root, "DockLayout", me), rowW + 2, s + 5, 0.8)
    const tempoObj = host(root, "TempoText", me)
    this.tempo = label(tempoObj, tempoLabel(BPM_DEFAULT), 60, MINT, rowW, 2.8, FONT_NUM_MED)
    pill(childObject(tempoObj, "TempoPill", new vec3(0, 0, -0.05)), 15, 3.0, dim(MINT, 0.8))
    const row = host(root, "ButtonRow", me)
    flexRow(row, rowW, s, g)
    flexItem(row, rowW, s)

    bindRectFixer(this)
    this.pauseObj = host(root, "PauseButton", me)
    button(this.pauseObj, COPY.dockPause, s, s, "Primary", () => this.onPauseResume.invoke(), this.pauseIcon, 46)
    button(host(root, "AedButton", me), COPY.dockAed, s, s, "Primary", () => this.onAed.invoke(), this.aedIcon, 46)
    button(host(root, "SwitchButton", me), COPY.dockSwitch, s, s, "Primary", () => this.onSwitch.invoke(), this.switchIcon, 46)
    button(host(root, "StopButton", me), COPY.dockStop, s, s, "Secondary", () => this.onStop.invoke(), this.stopIcon, 46)
    button(host(root, "SlowerButton", me), COPY.tempoSlower, s, s, "Secondary", () => this.onSlower.invoke(), this.slowerIcon, 46)
    button(host(root, "FasterButton", me), COPY.tempoFaster, s, s, "Secondary", () => this.onFaster.invoke(), this.fasterIcon, 46)
  }

  /** Pause/Resume share one button; it reads "Resume" while paused or giving breaths. */
  public setResumeMode(resume: boolean): void {
    if (!this.pauseObj || resume === this.showingResume) return
    this.showingResume = resume
    setButtonText(this.pauseObj, resume ? COPY.dockResume : COPY.dockPause)
    setButtonIcon(this.pauseObj, resume ? this.resumeIcon : this.pauseIcon)
  }

  public setTempo(bpm: number): void {
    if (this.tempo) this.tempo.text = tempoLabel(bpm)
  }

  public setVisible(visible: boolean): void {
    this.getSceneObject().enabled = visible
  }

  public get tempoText(): string {
    return this.tempo ? this.tempo.text : ""
  }
}
