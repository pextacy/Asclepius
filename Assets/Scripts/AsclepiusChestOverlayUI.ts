/**
 * AsclepiusChestOverlayUI — lies flat on the chest where it was pinched: the two-hand outline,
 * the centre dot and the compression dial.
 *
 * The dial is 30 ticks around the hands — one per compression of a 30:2 cycle. Each compression
 * lights the next tick (mint); the newest one flashes. A full ring means "give 2 breaths". On a
 * pause the lit ticks drain one by one to slate (hands-off time made visible, after the "empties
 * when you stop" indicators on professional CPR monitors). Untrained mode wraps every 30.
 *
 * Inputs: handTexture (icon). Scene hosts: LeftHand, RightHand, CentreDot, MetronomeRing (dial root).
 * Must not: decide when beats happen — AsclepiusMain calls pulse() and setProgress(n).
 */
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {IMAGE_MATERIAL_ASSET} from "UIKit.lspkg/Scripts/Utility/Assets"
import {BONE, SLATE, bindRectFixer, childObject, host, mix, outline, roundedRect} from "./AsclepiusSharedUI"

const TICKS = 30
const RIPPLES = 3
const RIPPLE_SECS = 0.7

/** Same colour at a given opacity: light that lets the body show through, never a dark fill. */
function alpha(c: vec4, a: number): vec4 {
  return new vec4(c.x, c.y, c.z, a)
}

@component
export class AsclepiusChestOverlayUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">AsclepiusChestOverlayUI – hands outline + compression dial</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @allowUndefined
  @hint("Hand outline texture (Assets/Icons/back_hand.png)")
  handTexture: Texture
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint("Width of each hand outline in cm (two hands ≈ 18 × 12 cm)")
  @widget(new SliderWidget(6, 14, 0.5))
  handSizeCm: number = 11
  @input
  @hint("Dial diameter in cm")
  @widget(new SliderWidget(15, 40, 1))
  ringDiameterCm: number = 25
  @input("vec4", "{0.486,0.961,0.769,1}")
  @hint("Lit tick / hand colour while running")
  @widget(new ColorWidget())
  activeColor: vec4 = new vec4(0.486, 0.961, 0.769, 1)
  @input
  @hint("How much the newest tick grows on its beat")
  @widget(new SliderWidget(1, 2, 0.05))
  pulseScale: number = 1.6
  @ui.group_end

  private hands: Image[] = []
  private dot: RoundedRectangle | null = null
  private ticks: {obj: SceneObject; rr: RoundedRectangle; halo: RoundedRectangle; lit: number}[] = []
  private rimHalo: RoundedRectangle | null = null
  private rimCore: RoundedRectangle | null = null
  private ripples: {rr: RoundedRectangle; t: number}[] = []
  private nextRipple = 0
  private progress = 0 // ticks lit (0…30)
  private newest = -1
  private pulseT = 1
  private frozen = false
  private _pulseCount = 0
  private drainClock = 0

  onAwake() {
    const me = "AsclepiusChestOverlayUI"
    const root = this.getSceneObject()

    // Hands: stacked like real CPR — the lower hand a quieter shade, the upper one bright and
    // offset a little toward the head, so the pair reads as "one hand on top of the other".
    const lower = host(root, "LeftHand", me)
    const upper = host(root, "RightHand", me)
    for (const h of [lower, upper]) {
      const img = h.createComponent("Component.Image") as Image
      img.mainMaterial = IMAGE_MATERIAL_ASSET.clone()
      if (this.handTexture) img.mainPass.baseTex = this.handTexture
      img.mainPass.depthWrite = false
      img.mainPass.depthTest = false
      img.stretchMode = StretchMode.Fit
      h.getTransform().setLocalScale(new vec3(this.handSizeCm, this.handSizeCm * 1.1, 1))
      this.hands.push(img)
    }
    this.hands[0].setRenderOrder(4)
    this.hands[1].setRenderOrder(5)
    const o = this.handSizeCm * 0.07
    lower.getTransform().setLocalPosition(new vec3(-o, -o, 0.1))
    upper.getTransform().setLocalPosition(new vec3(o, o, 0.2))
    lower.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, 0.12))
    upper.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, -0.08))
    this.tintHands()

    // Centre dot: where the heel of the hand goes.
    const dotObj = host(root, "CentreDot", me)
    this.dot = roundedRect(dotObj, 1.8, 1.8, 0.9, this.activeColor, 4, true)
    dotObj.getTransform().setLocalPosition(new vec3(0, 0, 0.3))

    // Dial: light only (it sits on a body, and the display is additive). A soft rim, a hairline,
    // 30 radial ticks with a halo when lit, and a ripple that leaves the hands on every beat.
    const dial = host(root, "MetronomeRing", me)
    dial.getTransform().setLocalScale(vec3.one())
    const r = this.ringDiameterCm / 2
    const rim = r + 2.4
    this.rimHalo = outline(childObject(dial, "RimHalo", new vec3(0, 0, -0.03)), rim * 2, rim * 2, rim, alpha(this.activeColor, 0.2), 1.4, 1, true)
    this.rimCore = outline(childObject(dial, "RimCore", new vec3(0, 0, -0.02)), rim * 2, rim * 2, rim, alpha(this.activeColor, 0.85), 0.18, 2, true)
    const inner = r - 2.2
    outline(childObject(dial, "DialHairline", new vec3(0, 0, 0)), inner * 2, inner * 2, inner, alpha(BONE, 0.22), 0.08, 2, true)
    for (let i = 0; i < RIPPLES; i++) {
      const rr = outline(childObject(dial, "Ripple" + i, new vec3(0, 0, 0.02)), 1, 1, 0.5, alpha(this.activeColor, 0), 0.22, 3, true)
      this.ripples.push({rr, t: 1})
    }
    for (let i = 0; i < TICKS; i++) {
      // Tick 1 at 12 o'clock, clockwise as seen from above.
      const a = Math.PI / 2 - (i / TICKS) * Math.PI * 2
      const o = childObject(dial, "Tick" + (i + 1), new vec3(Math.cos(a) * r, Math.sin(a) * r, 0.05))
      o.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, a - Math.PI / 2))
      const long = (i + 1) % 5 === 0 // every 5th tick a little longer, like a watch bezel
      const len = long ? 3.0 : 2.3
      const halo = roundedRect(childObject(o, "Halo", new vec3(0, 0, -0.01)), 1.9, len + 1.1, 0.95, alpha(this.activeColor, 0), 3, true)
      const rr = roundedRect(o, 0.85, len, 0.42, alpha(this.activeColor, 0.16), 4, true)
      this.ticks.push({obj: o, rr, halo, lit: 0})
    }

    bindRectFixer(this)
    this.createEvent("UpdateEvent").bind(() => this.tick(getDeltaTime()))
  }

  /** One metronome beat: the newest tick flashes. */
  public pulse(): void {
    if (this.frozen) return
    this.pulseT = 0
    this._pulseCount++
    this.ripples[this.nextRipple].t = 0
    this.nextRipple = (this.nextRipple + 1) % RIPPLES
  }

  /** Compressions done in this cycle (1…30); lights that many ticks. */
  public setProgress(n: number): void {
    const p = Math.max(0, Math.min(TICKS, Math.round(n)))
    if (p === this.progress) return
    if (p < this.progress) for (const t of this.ticks) t.lit = 0 // new cycle: dial resets
    this.progress = p
    this.newest = p - 1
    for (let i = 0; i < p; i++) this.ticks[i].lit = 1
  }

  /** Paused / AED / switch: hands go slate, lit ticks drain one by one. */
  public setFrozen(frozen: boolean): void {
    if (frozen === this.frozen) return
    this.frozen = frozen
    this.drainClock = 0
    this.tintHands()
    if (this.dot) this.dot.backgroundColor = frozen ? SLATE : this.activeColor
    const rimC = frozen ? SLATE : this.activeColor
    if (this.rimHalo) this.rimHalo.borderColor = alpha(rimC, 0.2)
    if (this.rimCore) this.rimCore.borderColor = alpha(rimC, frozen ? 0.5 : 0.85)
    if (!frozen) for (let i = 0; i < this.progress; i++) this.ticks[i].lit = 1
  }

  /** Lower hand dim, upper hand bright; both slate while frozen. */
  private tintHands(): void {
    const base = this.frozen ? SLATE : this.activeColor
    if (this.hands[0]) this.hands[0].mainPass.baseColor = alpha(base, 0.32)
    if (this.hands[1]) this.hands[1].mainPass.baseColor = alpha(base, this.frozen ? 0.7 : 0.92)
  }

  public setVisible(visible: boolean): void {
    this.getSceneObject().enabled = visible
  }

  public get pulseCount(): number {
    return this._pulseCount
  }

  public get isFrozen(): boolean {
    return this.frozen
  }

  private tick(dt: number): void {
    if (this.pulseT < 1) this.pulseT = Math.min(1, this.pulseT + dt / 0.32)
    const k = 1 - this.pulseT // 1 right on the beat, 0 relaxed

    // Drain: while frozen, one lit tick goes dark every 0.12 s, from the newest backwards.
    if (this.frozen) {
      this.drainClock += dt
      if (this.drainClock > 0.12) {
        this.drainClock = 0
        for (let i = this.ticks.length - 1; i >= 0; i--) {
          if (this.ticks[i].lit > 0.5) {
            this.ticks[i].lit = 0.35
            break
          }
        }
      }
    }

    for (let i = 0; i < this.ticks.length; i++) {
      const t = this.ticks[i]
      let c: vec4
      let h = 0
      if (t.lit >= 1) {
        c = this.activeColor
        h = 0.3
      } else if (t.lit > 0) c = alpha(SLATE, 0.7) // drained: remembered, but no longer flowing
      else c = alpha(this.activeColor, 0.16)
      let s = 1
      if (i === this.newest && !this.frozen && t.lit >= 1) {
        c = mix(this.activeColor, BONE, k)
        h = 0.3 + 0.4 * k
        s = 1 + (this.pulseScale - 1) * k * k
      }
      t.rr.backgroundColor = c
      t.halo.backgroundColor = alpha(this.activeColor, h)
      t.obj.getTransform().setLocalScale(new vec3(1, s, 1))
    }

    // Ripples: each beat sends a ring from the hands out past the dial, fading as it goes.
    const r0 = 2.5
    const r1 = this.ringDiameterCm / 2 + 4
    for (const rp of this.ripples) {
      if (rp.t >= 1) continue
      rp.t = Math.min(1, rp.t + dt / RIPPLE_SECS)
      const e = 1 - Math.pow(1 - rp.t, 3)
      const rad = r0 + (r1 - r0) * e
      rp.rr.size = new vec2(rad * 2, rad * 2)
      rp.rr.cornerRadius = rad
      rp.rr.borderColor = alpha(this.activeColor, this.frozen ? 0 : 0.7 * (1 - rp.t))
    }
    if (this.dot && !this.frozen) {
      const d = 1.8 + 0.7 * k * k
      this.dot.size = new vec2(d, d)
    }
  }
}
