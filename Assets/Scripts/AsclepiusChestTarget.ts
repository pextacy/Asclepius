/**
 * AsclepiusChestTarget — the pinchable chest of the training manikin (the preview stand-in for a
 * real person's chest). Nothing is detected: the rescuer marks the chest with one pinch.
 *
 * Owns: a box collider + IK Interactable on this SceneObject ("ManikinChest").
 * Emits: onPlaced(worldPoint) — the pinched point on the chest top, or the default centre of the
 * lower sternum when the interactor reports no hit point (e.g. scripted/LEAF triggers).
 * Must not: move any overlay itself — AsclepiusMain owns the chest anchor.
 */
import Event from "InteractionKit.lspkg/Utils/Event"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractorEvent} from "InteractionKit.lspkg/Core/Interactor/InteractorEvent"

@component
export class AsclepiusChestTarget extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusChestTarget – pinch the chest</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input("vec3", "{36,6,30}")
  @hint("Pinchable chest area in cm (local X along the body, Y up, Z across)")
  chestAreaCm: vec3 = new vec3(36, 6, 30)
  @input
  @hint("Draw the chest collider for debugging")
  debugCollider: boolean = false
  @ui.group_end

  public readonly onPlaced = new Event<vec3>()
  private interactable: Interactable | null = null
  private lastPinch = -1

  onAwake() {
    const so = this.getSceneObject()
    const collider = so.createComponent("Physics.ColliderComponent") as ColliderComponent
    const shape = Shape.createBoxShape()
    shape.size = this.chestAreaCm
    collider.shape = shape
    collider.fitVisual = false
    collider.debugDrawEnabled = this.debugCollider
    this.interactable = so.createComponent(Interactable.getTypeName()) as Interactable
    this.createEvent("OnStartEvent").bind(() => {
      if (!this.interactable) return
      this.interactable.onTriggerStart.add((e: InteractorEvent) => this.onPinch(e))
    })
  }

  /** World point on top of the chest used when no hit point is available. */
  public get defaultPoint(): vec3 {
    const tr = this.getSceneObject().getTransform()
    return tr.getWorldPosition().add(tr.up.uniformScale(this.chestAreaCm.y / 2))
  }

  private onPinch(e: InteractorEvent): void {
    // One pinch, one placement: drop a repeat within half a second.
    if (this.lastPinch >= 0 && getTime() - this.lastPinch < 0.5) return
    this.lastPinch = getTime()
    let p = this.defaultPoint
    const info = e && e.interactor ? e.interactor.targetHitInfo : null
    const hit = info && info.hit ? info.hit.position : null
    if (hit) {
      // Keep the overlay flat on the chest top; only the along-body/across position follows the pinch.
      p = new vec3(hit.x, p.y, hit.z)
    }
    this.onPlaced.invoke(p)
  }
}
