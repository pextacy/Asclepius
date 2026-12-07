/**
 * AsclepiusAudio — metronome click and attention chime.
 *
 * Owns: two AudioComponents (LowLatency so the click lands on the beat), their volumes.
 * Inputs: clickTrack (GeneratedSFX/BeatClick.wav), chimeTrack (GeneratedSFX/AlertChime.wav).
 * Must not: decide when to play — AsclepiusMain calls playClick() on each beat and playChime()
 * for the SWITCH card and the pause banner.
 */
@component
export class AsclepiusAudio extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusAudio – click + chime</span>')
  @ui.separator
  @ui.group_start("References")
  @input @allowUndefined @hint("Metronome click (Assets/GeneratedSFX/BeatClick.wav)") clickTrack: AudioTrackAsset
  @input @allowUndefined @hint("Attention chime (Assets/GeneratedSFX/AlertChime.wav)") chimeTrack: AudioTrackAsset
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input @hint("Play an audio click on every beat (brief: on by default)") clickEnabled: boolean = true
  @input @hint("Click volume") @widget(new SliderWidget(0, 1, 0.05)) clickVolume: number = 0.8
  @input @hint("Chime volume") @widget(new SliderWidget(0, 1, 0.05)) chimeVolume: number = 0.9
  @ui.group_end

  private click: AudioComponent | null = null
  private chime: AudioComponent | null = null
  private _clicks = 0

  onAwake() {
    this.click = this.makeSource("Click", this.clickTrack, this.clickVolume)
    this.chime = this.makeSource("Chime", this.chimeTrack, this.chimeVolume)
  }

  public playClick(): void {
    if (!this.clickEnabled || !this.click) return
    this._clicks++
    if (this.click.isPlaying()) this.click.stop(false)
    this.click.play(1)
  }

  public playChime(): void {
    if (!this.chime) return
    if (this.chime.isPlaying()) this.chime.stop(false)
    this.chime.play(1)
  }

  public get clickCount(): number {
    return this._clicks
  }

  private makeSource(name: string, track: AudioTrackAsset, volume: number): AudioComponent | null {
    if (!track) {
      print("[AsclepiusAudio] " + name + " track not wired; sound disabled")
      return null
    }
    const obj = global.scene.createSceneObject(name)
    obj.setParent(this.getSceneObject())
    const a = obj.createComponent("Component.AudioComponent") as AudioComponent
    a.audioTrack = track
    a.volume = volume
    a.playbackMode = Audio.PlaybackMode.LowLatency
    return a
  }
}
