/**
 * AsclepiusDemoAutopilot — plays the flow by itself for the recorded demo video only.
 *
 * Off unless the camera carries a recording cue: the recorder sets the preview camera at an
 * integer x position plus stage × 0.01 cm (a tenth of a millimetre, invisible). Each new stage
 * runs its timeline of presses from the moment it appears, so the clip and the actions line up.
 * A real device or a normal preview never sits on such a position for long enough to matter:
 * the cue must hold for CUE_HOLD_SECS before anything happens.
 *
 * Presses go through SharedUI.pressKey (same visuals and handlers as a pinch); the chest pinch
 * goes through the chest target's own event. Must not: change any rule — it only presses buttons.
 */
import {AsclepiusChestTarget} from "./AsclepiusChestTarget"
import {AsclepiusStartCardUI} from "./AsclepiusStartCardUI"
import {findCameraTransform, findDescendant, pressKey} from "./AsclepiusSharedUI"

type Step = [number, () => void]
const CUE_HOLD_SECS = 0.15

@component
export class AsclepiusDemoAutopilot extends BaseScriptComponent {
  @input @allowUndefined @hint("Pinchable manikin chest") chestTarget: AsclepiusChestTarget

  private cam: Transform | null = null
  private stage = 0
  private pending = 0
  private pendingFor = 0
  private t = 0
  private next = 0
  private steps: Step[] = []
  private staged = false

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => (this.cam = findCameraTransform()))
    this.createEvent("UpdateEvent").bind(() => this.tick(getDeltaTime()))
  }

  private cue(): number {
    if (!this.cam) return 0
    const x = this.cam.getWorldPosition().x
    const f = (x - Math.floor(x)) * 100
    const n = Math.round(f)
    return Math.abs(f - n) < 0.2 && n >= 1 && n <= 9 ? n : 0
  }

  private tick(dt: number): void {
    const c = this.cue()
    if (c !== this.stage) {
      this.pendingFor = c === this.pending ? this.pendingFor + dt : 0
      this.pending = c
      if (this.pendingFor >= CUE_HOLD_SECS) this.begin(c)
    }
    this.t += dt
    while (this.next < this.steps.length && this.t >= this.steps[this.next][0]) {
      this.steps[this.next][1]()
      this.next++
    }
  }

  private begin(stage: number): void {
    if (!this.staged) this.stageForCompositing()
    this.stage = stage
    this.t = 0
    this.next = 0
    this.steps = this.timeline(stage)
    print("[DemoAutopilot] stage " + stage)
  }

  /**
   * Recording only: the clip is composited over separately filmed footage, the way a Specs display
   * adds light to the real world, so the stand-in manikin meshes are hidden (the footage has its own).
   * Stage 9 records the empty room: everything the Lens draws is switched off, so subtracting that
   * plate from a take leaves only the Lens's light.
   */
  private stageForCompositing(): void {
    this.staged = true
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const r = global.scene.getRootObject(i)
      if (r.name === "TrainingManikin") this.hideMeshes(r)
    }
  }

  private hideAll(): void {
    const keep = new Set(["Camera Object", "Lighting", "DemoAutopilot"])
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const r = global.scene.getRootObject(i)
      if (!keep.has(r.name)) r.enabled = false
    }
  }

  private hideMeshes(o: SceneObject): void {
    for (const m of o.getComponents("Component.RenderMeshVisual")) (m as RenderMeshVisual).enabled = false
    for (let i = 0; i < o.getChildrenCount(); i++) this.hideMeshes(o.getChild(i))
  }

  /** The demo timer is switched on off-camera and its row hidden: the film shows the real flow. */
  private demoOnQuietly(): () => void {
    return () => {
      this.demoSwitchOff()() // toggles: off → on here
      const row = this.find("DemoSwitchButton")
      if (row) row.enabled = false
    }
  }

  private find(name: string): SceneObject | null {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const r = global.scene.getRootObject(i)
      const f = r.name === name ? r : findDescendant(r, name)
      if (f) return f
    }
    return null
  }

  private press(name: string): () => void {
    return () => {
      let found: SceneObject | null = null
      for (let i = 0; i < global.scene.getRootObjectsCount() && !found; i++) {
        const r = global.scene.getRootObject(i)
        found = r.name === name ? r : findDescendant(r, name)
      }
      if (!found || !pressKey(found)) print("[DemoAutopilot] could not press " + name)
    }
  }

  private pinchChest(): () => void {
    return () => {
      if (this.chestTarget) this.chestTarget.onPlaced.invoke(this.chestTarget.defaultPoint)
    }
  }

  /** After the switch scene the 20 s demo timer would keep interrupting the AED / pause scenes. */
  private demoSwitchOff(): () => void {
    return () => {
      for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
        const r = global.scene.getRootObject(i)
        if (r.name !== "StartCard") continue
        const card = r.getComponent(AsclepiusStartCardUI.getTypeName()) as AsclepiusStartCardUI
        if (card) card.onDemoToggle.invoke() // AsclepiusMain flips demoSwitch: on → off
      }
    }
  }

  /** Seconds are from the start of each recorded clip (see the recorder's clip lengths). */
  private timeline(stage: number): Step[] {
    switch (stage) {
      case 1: // call card
        return [[0.5, this.demoOnQuietly()], [8.6, this.press("CalledButton")]]
      case 2: // mode card
        return [[5.4, this.press("TrainedButton")]]
      case 3: // chest: pinch, compressions, breaths, switch card
        return [[2.0, this.pinchChest()], [26.5, this.press("SwitchButton")], [29.0, this.demoSwitchOff()]]
      case 4: // AED cards
        return [
          [1.2, this.press("AedButton")],
          [5.0, this.press("AedNextButton")],
          [9.0, this.press("AedNextButton")],
          [12.4, this.press("AedNextButton")],
          [15.6, this.press("AedNextButton")],
        ]
      case 5: // pause: the dial drains, the banner comes at 10 s, resume
        return [[1.2, this.press("PauseButton")], [14.5, this.press("PauseButton")]]
      case 9: // empty-room plate
        return [[0.0, () => this.hideAll()]]
      case 6: // stop: summary
        return [[1.0, this.press("StopButton")]]
      default:
        return []
    }
  }
}
