/**
 * AsclepiusSharedUI — small UIKit composition helpers shared by the Asclepius *UI.ts modules.
 *
 * Owns: colours, scene-host lookup (fail closed), Flex column/row setup, Text labels placed
 * by a FlexLayout, UIKit Buttons on scene-authored hosts, camera lookup and facing.
 * Must not: hold app state or make decisions. UI modules stay passive views.
 */
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle, RoundedRectBlendMode} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"

// ---- "Monitor light" design system ------------------------------------------------------
// Spectacles adds light to the world: black is see-through, alpha is brightness, alpha
// gradients band. So: solid near-black panels (a veil on glass, real contrast in captures),
// luminous content on top, colour reserved for meaning — the way a defibrillator screen works.
export const BONE = new vec4(0.918, 0.949, 0.941, 1) // #EAF2F0 primary text (pure white halates)
export const MIST = new vec4(0.62, 0.7, 0.71, 1) // #9EB3B5 secondary text
export const SLATE = new vec4(0.369, 0.42, 0.439, 1) // #5E6B70 inactive / frozen
export const MINT = new vec4(0.486, 0.961, 0.769, 1) // #7CF5C4 rhythm, on target, go
export const AMBER = new vec4(1, 0.788, 0.42, 1) // #FFC96B attention, training
export const ALARM = new vec4(1, 0.353, 0.306, 1) // #FF5A4E 112, SWITCH, resume-now only
export const PANEL = new vec4(0.043, 0.071, 0.078, 1) // #0B1214 solid panel
export const PANEL_RAISED = new vec4(0.071, 0.106, 0.114, 1) // #121B1D cards inside cards
export const TICK_OFF = new vec4(0.16, 0.2, 0.21, 1) // #293335 unlit dial tick

// Type: Barlow Condensed for instrument numerals, Atkinson Hyperlegible (Braille Institute,
// built for low-vision legibility) for words. Bold weights only: thin type fails on glass.
export const FONT_NUM: Font = requireAsset("../Fonts/BarlowCondensed-SemiBold.ttf") as Font
export const FONT_NUM_MED: Font = requireAsset("../Fonts/BarlowCondensed-Medium.ttf") as Font
export const FONT_TEXT: Font = requireAsset("../Fonts/AtkinsonHyperlegible-Bold.ttf") as Font

/**
 * Draw order, back to front: manikin (0) · chest dial (1–5, no depth test) · HUD surfaces (11–12)
 * · HUD text (13) · card panels (14, solid, write depth) · shapes on cards (16–19) · card text (30).
 * The chest HUD is drawn before the cards so a card in front of it covers it cleanly. Shapes
 * don't write depth, so anything drawn before the manikin would be painted over.
 */
export const TEXT_ORDER = 30
export const HUD_ORDER = 11
export const HUD_TEXT_ORDER = 13

/** Set the render order of every Text below root (HUD text goes under the cards). */
export function setTextOrder(root: SceneObject, order: number): void {
  const t = root.getComponent("Component.Text") as Text | null
  if (t) t.setRenderOrder(order)
  for (let i = 0; i < root.getChildrenCount(); i++) setTextOrder(root.getChild(i), order)
}

/** Same hue, less light (the additive-display way to make a colour quieter). */
export function dim(c: vec4, k: number): vec4 {
  return new vec4(c.x * k, c.y * k, c.z * k, 1)
}

export function mix(a: vec4, b: vec4, t: number): vec4 {
  return new vec4(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.w + (b.w - a.w) * t)
}

/** Recursive name search below root (SceneObject has no findByName). */
export function findDescendant(root: SceneObject, name: string): SceneObject | null {
  const n = root.getChildrenCount()
  for (let i = 0; i < n; i++) {
    const c = root.getChild(i)
    if (c.name === name) return c
    const deeper = findDescendant(c, name)
    if (deeper) return deeper
  }
  return null
}

/** Fail closed: a missing scene host is a scene-authoring error, logged loudly. */
export function host(root: SceneObject, name: string, owner: string): SceneObject {
  const found = findDescendant(root, name)
  if (!found) {
    throw new Error(`[${owner}] scene host "${name}" not found under "${root.name}" — check Scene.scene authoring`)
  }
  return found
}

export function flexColumn(obj: SceneObject, w: number, h: number, gap: number): FlexLayout {
  const col = obj.createComponent(FlexLayout.getTypeName()) as FlexLayout
  col.direction = FlexDirection.Column
  col.width = w
  col.height = h
  col.justifyContent = FlexJustify.Center
  col.alignItems = FlexAlign.Center
  col.rowGap = gap
  return col
}

export function flexRow(obj: SceneObject, w: number, h: number, gap: number): FlexLayout {
  const row = obj.createComponent(FlexLayout.getTypeName()) as FlexLayout
  row.direction = FlexDirection.Row
  row.width = w
  row.height = h
  row.justifyContent = FlexJustify.Center
  row.alignItems = FlexAlign.Center
  row.columnGap = gap
  return row
}

export function flexItem(obj: SceneObject, w: number, h: number): FlexItem {
  const item = obj.createComponent(FlexItem.getTypeName()) as FlexItem
  item.overrideWidth = w
  item.overrideHeight = h
  item.flexShrink = 0
  item.flexGrow = 0
  return item
}

/** World-space Text on a scene host, sized and placed by the parent FlexLayout. */
export function label(
  obj: SceneObject,
  text: string,
  size: number,
  color: vec4,
  w: number,
  h: number,
  font: Font = FONT_TEXT,
): Text {
  const t = obj.createComponent("Component.Text") as Text
  t.font = font
  t.setRenderOrder(TEXT_ORDER)
  t.text = text
  t.size = size
  t.textFill.color = color
  t.horizontalAlignment = HorizontalAlignment.Center
  t.verticalAlignment = VerticalAlignment.Center
  t.horizontalOverflow = HorizontalOverflow.Wrap
  t.verticalOverflow = VerticalOverflow.Overflow
  t.depthTest = true
  t.twoSided = false
  // Initial text box; a parent FlexLayout replaces it, free-standing labels (card text) keep it.
  t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2)
  flexItem(obj, w, h)
  return t
}

/**
 * Button roles. Colour = meaning, same as everywhere else: primary (mint) moves the flow
 * forward, neutral (bone) is a tool, quiet (slate) is a secondary tool, ghost has no cap.
 * Old UIKit style names map onto roles so call sites read as before.
 */
export type KeyRole = "primary" | "neutral" | "quiet" | "danger" | "ghost"
const STYLE_ROLE: {[k: string]: KeyRole} = {Prism: "primary", Primary: "neutral", Secondary: "quiet", Ghost: "ghost"}

function roleColor(role: KeyRole): vec4 {
  if (role === "primary") return MINT
  if (role === "danger") return ALARM
  if (role === "quiet") return MIST
  return BONE
}

type Key = {
  obj: SceneObject
  cap: SceneObject
  face: RoundedRectangle
  ring: vec4
  role: KeyRole
  hover: number
  press: number
  hovering: boolean
  pressing: boolean
  content: ElementContent
  styled: boolean
  font: Font
  visible: boolean
  shownAt: number
  armedPress: boolean
  lastFire: number
  fire: () => void
}

/**
 * A pinch that ends on one button must not also press the button that appears under the hand
 * when the view changes (e.g. "Called" silently picking a mode, or "Start" skipping the call card).
 * A button only accepts a press that began after it had been on screen for this long.
 */
const ARM_SECS = 0.35
/**
 * One press, one action: a button that stays put while its card changes (AED "Next") must not
 * fire twice for one pinch — that skipped the "stand clear" step. Repeat presses inside this
 * window are dropped.
 */
const REPEAT_SECS = 0.5

function isArmed(k: Key): boolean {
  return k.visible && getTime() - k.shownAt >= ARM_SECS
}
const keys: Key[] = []
let keyAnimatorBound = false

/** Snap OS pinch buttons hint their action with a squish: the cap sinks onto its base. */
function animateKeys(dt: number): void {
  for (const k of keys) {
    const vis = k.obj.isEnabledInHierarchy
    if (vis && !k.visible) k.shownAt = getTime()
    k.visible = vis
    if (!vis) {
      k.pressing = false
      k.hovering = false
      k.armedPress = false
    }
    if (!k.styled) {
      const t = k.content.textComponent
      if (t && !isNull(t)) {
        t.font = k.font
        k.styled = true
      }
    }
    const ease = Math.min(1, dt * 14)
    k.hover += ((k.hovering ? 1 : 0) - k.hover) * ease
    k.press += ((k.pressing ? 1 : 0) - k.press) * Math.min(1, dt * 22)
    if (k.role === "ghost") continue
    const lift = 0.35 * (1 - k.press)
    k.cap.getTransform().setLocalPosition(new vec3(0, 0, -0.4 + lift))
    const sq = 1 - 0.04 * k.press
    k.cap.getTransform().setLocalScale(new vec3(sq, sq, 1))
    k.face.backgroundColor = mix(PANEL_RAISED, dim(k.ring, 0.28), 0.25 + 0.75 * Math.max(k.hover, k.press))
    k.face.borderColor = dim(k.ring, 0.7 + 0.3 * k.hover)
  }
}

/**
 * Button on a scene-authored host (host name = the Interactable name LEAF finds). UIKit's Ghost
 * button gives the interaction; the look is our own "keycap" — a dark cap with a role-coloured
 * ring over a darker base, like the hard keys on a defibrillator — so it reads on glass.
 */
export function button(
  obj: SceneObject,
  text: string,
  w: number,
  h: number,
  style: string,
  onTrigger: () => void,
  icon?: Texture,
  textSize: number = 40,
  sub?: string,
): Button {
  const role: KeyRole = STYLE_ROLE[style] ?? (style as KeyRole)
  const b = obj.createComponent(Button.getTypeName()) as Button
  b.setVariant({theme: "System3", shape: "Rectangle", style: "Ghost"})
  b.size = new vec3(w, h, 1)
  b.initialize()
  b.renderOrder = 19
  const content = addContentToElement(obj, {text, leadingIcon: icon, textSize, iconLayout: icon ? "top" : undefined})
  if (icon) content.leadingIconSize = Math.min(w, h) * 0.38
  content.renderOrder = TEXT_ORDER
  content.useTextColorOverride = true
  content.textColorOverride = role === "ghost" ? MIST : BONE
  if (sub) {
    // Two-line key: the action on top, a quiet line saying what it means underneath.
    content.paddingTop = 0.2
    content.paddingBottom = 2.1
    const st = floatingText(obj, "KeySub", sub, 32, MIST, new vec3(0, -h / 2 + 1.35, 0.1), w - 2, 1.4)
    st.depthTest = true
  }

  const ring = roleColor(role)
  const radius = icon ? Math.min(w, h) * 0.22 : h / 2
  const base = childObject(obj, "KeyBase", new vec3(0, -0.3, -0.6))
  const cap = childObject(obj, "KeyCap", new vec3(0, 0, -0.4))
  const face = roundedRect(cap, w, h, radius, PANEL_RAISED, 17)
  if (role !== "ghost") {
    roundedRect(base, w, h, radius, dim(ring, 0.16), 16)
    face.border = true
    face.borderSize = role === "primary" ? 0.16 : 0.1
    face.borderColor = dim(ring, 0.7)
  } else {
    base.enabled = false
    cap.enabled = false
  }
  const k: Key = {
    obj, cap, face, ring, role,
    hover: 0, press: 0, hovering: false, pressing: false,
    content, styled: false, font: FONT_TEXT,
    visible: false, shownAt: 0, armedPress: false, lastFire: -1, fire: onTrigger,
  }
  keys.push(k)
  b.onHoverEnter.add(() => (k.hovering = true))
  b.onHoverExit.add(() => {
    k.hovering = false
    k.pressing = false
  })
  b.onTriggerDown.add(() => {
    k.armedPress = isArmed(k)
    k.pressing = k.armedPress
  })
  b.onTriggerEndOutside.add(() => (k.pressing = k.armedPress = false))
  b.onTriggerCanceled.add(() => (k.pressing = k.armedPress = false))
  b.onTriggerUp.add(() => {
    const fire = k.armedPress && getTime() - k.lastFire >= REPEAT_SECS
    k.pressing = k.armedPress = false
    if (!fire) return
    k.lastFire = getTime()
    onTrigger()
  })
  if (!keyAnimatorBound) {
    keyAnimatorBound = true
    const animator = global.scene.createSceneObject("AsclepiusKeyAnimator")
    const sc = animator.createComponent("Component.ScriptComponent") as ScriptComponent
    sc.createEvent("UpdateEvent").bind(() => animateKeys(getDeltaTime()))
  }
  flexItem(obj, w, h)
  return b
}

/**
 * Scripted press for the recorded demo (AsclepiusDemoAutopilot): hover glow, the cap sinks, then
 * the button's own action runs on release — exactly what a pinch does, minus the hand.
 */
export function pressKey(obj: SceneObject, holdSecs: number = 0.22): boolean {
  const k = keys.filter((key) => key.obj === obj)[0]
  if (!k || !k.visible) return false
  k.hovering = true
  k.pressing = true
  const sc = global.scene.createSceneObject("PressTimer").createComponent("Component.ScriptComponent") as ScriptComponent
  const ev = sc.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
  ev.bind(() => {
    k.pressing = false
    k.hovering = false
    k.lastFire = getTime()
    k.fire()
    sc.getSceneObject().destroy()
  })
  ev.reset(holdSecs)
  return true
}

export function setButtonText(obj: SceneObject, text: string): void {
  const c = obj.getComponent(ElementContent.getTypeName()) as ElementContent | null
  if (c) c.text = text
}

export function setButtonIcon(obj: SceneObject, icon: Texture | undefined): void {
  const c = obj.getComponent(ElementContent.getTypeName()) as ElementContent | null
  if (c && icon) c.leadingIcon = icon
}

/** The scene camera (first root object with a Camera component). */
export function findCameraTransform(): Transform | null {
  const n = global.scene.getRootObjectsCount()
  for (let i = 0; i < n; i++) {
    const o = global.scene.getRootObject(i)
    if (o.getComponent("Component.Camera")) return o.getTransform()
  }
  return null
}

/** Turn obj so its +Z (the readable side of Text) faces the camera. Yaw + pitch. */
export function faceCamera(obj: SceneObject, cam: Transform | null): void {
  if (!cam) return
  const tr = obj.getTransform()
  const dir = cam.getWorldPosition().sub(tr.getWorldPosition())
  if (dir.length < 0.001) return
  tr.setWorldRotation(quat.lookAt(dir.normalize(), vec3.up()))
}

/**
 * RoundedRectangle builds its RenderMeshVisual lazily (on first enable), so pass settings made at
 * creation are lost. Pending settings are kept here and applied once the visual exists.
 */
type PendingRect = {obj: SceneObject; order: number; overBody: boolean; writeDepth: boolean}
const pendingRects: PendingRect[] = []

function applyRect(p: PendingRect): boolean {
  const v = p.obj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual | null
  if (!v || !v.mainMaterial) return false
  v.mainPass.depthWrite = p.writeDepth
  if (p.overBody) v.mainPass.depthTest = false
  v.setRenderOrder(p.order)
  return true
}

/** Call from every UI module's onAwake: applies pending shape settings each frame until done. */
export function bindRectFixer(script: BaseScriptComponent): void {
  script.createEvent("UpdateEvent").bind(() => {
    for (let i = pendingRects.length - 1; i >= 0; i--) {
      if (applyRect(pendingRects[i])) pendingRects.splice(i, 1)
    }
  })
}

/**
 * New RoundedRectangle: blended, no depth write, explicit render order (see TEXT_ORDER).
 * overBody: also skip the depth test — for marks projected onto the manikin.
 */
export function newRect(
  obj: SceneObject,
  renderOrder: number = 18,
  overBody: boolean = false,
  writeDepth: boolean = false,
): RoundedRectangle {
  const rr = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
  rr.blendMode = RoundedRectBlendMode.Normal
  const p = {obj, order: renderOrder, overBody, writeDepth}
  if (!applyRect(p)) pendingRects.push(p)
  return rr
}

/** Runtime child SceneObject at a local offset (decoration only; never a FlexLayout host). */
export function childObject(parent: SceneObject, name: string, pos: vec3 = vec3.zero()): SceneObject {
  const o = global.scene.createSceneObject(name)
  o.setParent(parent)
  o.getTransform().setLocalPosition(pos)
  o.layer = parent.layer
  return o
}

/** Plain rounded shape. */
export function roundedRect(
  obj: SceneObject,
  w: number,
  h: number,
  radius: number,
  fill: vec4,
  renderOrder: number = 18,
  overBody: boolean = false,
): RoundedRectangle {
  const rr = newRect(obj, renderOrder, overBody)
  rr.size = new vec2(w, h)
  rr.cornerRadius = radius
  rr.backgroundColor = fill
  return rr
}

/** Outline-only shape (transparent fill). */
export function outline(
  obj: SceneObject,
  w: number,
  h: number,
  radius: number,
  stroke: vec4,
  width: number,
  renderOrder: number = 18,
  overBody: boolean = false,
): RoundedRectangle {
  const rr = roundedRect(obj, w, h, radius, new vec4(0, 0, 0, 0), renderOrder, overBody)
  rr.border = true
  rr.borderSize = width
  rr.borderColor = stroke
  return rr
}

/** Free-standing text on a fresh child (not part of any FlexLayout). */
export function floatingText(
  parent: SceneObject,
  name: string,
  text: string,
  size: number,
  color: vec4,
  pos: vec3,
  w: number,
  h: number,
  font: Font = FONT_TEXT,
  align: HorizontalAlignment = HorizontalAlignment.Center,
): Text {
  const o = childObject(parent, name, pos)
  const t = o.createComponent("Component.Text") as Text
  t.font = font
  t.setRenderOrder(TEXT_ORDER)
  t.text = text
  t.size = size
  t.textFill.color = color
  t.horizontalAlignment = align
  t.verticalAlignment = VerticalAlignment.Center
  t.horizontalOverflow = HorizontalOverflow.Overflow
  t.verticalOverflow = VerticalOverflow.Overflow
  t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2)
  return t
}

/**
 * Card backing: a solid panel with a short accent rule on its top edge — the colour of the rule
 * says what kind of card it is (alarm = call, mint = action, amber = training).
 * Lives on its own child so the card can resize/re-centre it per view.
 */
/** Panels sit 1 cm behind their content so keycaps (which sink to −0.6 cm) stay in front. */
const PANEL_Z = -1.0

export class Panel {
  public readonly rect: RoundedRectangle
  private ruleObj: SceneObject
  private rule: RoundedRectangle
  private obj: SceneObject
  private accent: vec4
  private segs: RoundedRectangle[] = []
  private segObjs: SceneObject[] = []
  private step = 0

  constructor(parent: SceneObject, w: number, h: number, accent: vec4) {
    this.accent = accent
    this.obj = childObject(parent, "PanelBacking", new vec3(0, 0, PANEL_Z))
    // The panel is a solid object: it writes depth, so HUD text or pills that happen to sit
    // behind a card (e.g. the call badge under the mode card) are hidden, not drawn through.
    this.rect = newRect(this.obj, 14, false, true)
    this.rect.size = new vec2(w, h)
    this.rect.cornerRadius = 1.8
    this.rect.backgroundColor = PANEL
    this.rect.border = true
    this.rect.borderSize = 0.08
    this.rect.borderColor = dim(accent, 0.35)
    this.ruleObj = childObject(this.obj, "AccentRule", new vec3(0, 0, 0.05))
    this.rule = roundedRect(this.ruleObj, 6, 0.32, 0.16, accent, 16)
    this.layout(w, h, 0)
  }

  /** Resize; centreY moves the panel up/down inside its card. */
  public layout(w: number, h: number, centreY: number): void {
    this.obj.getTransform().setLocalPosition(new vec3(0, centreY, PANEL_Z))
    this.rect.size = new vec2(w, h)
    this.ruleObj.getTransform().setLocalPosition(new vec3(0, h / 2 - 0.75, 0.05))
  }

  public setAccent(accent: vec4): void {
    this.accent = accent
    this.rule.backgroundColor = accent
    this.rect.borderColor = dim(accent, 0.35)
    this.paintSteps()
  }

  /**
   * Turn the accent rule into a progress rule: `total` short segments, the first `n` lit.
   * The pre-CPR cards share it (call → mode → hands) so the flow reads as one sequence.
   */
  public setSteps(n: number, total: number): void {
    this.step = n
    while (this.segs.length < total) {
      const i = this.segs.length
      const o = childObject(this.ruleObj, "StepSeg" + i, new vec3(0, 0, 0.01))
      this.segObjs.push(o)
      this.segs.push(roundedRect(o, 1, 0.32, 0.16, this.accent, 16))
    }
    const segW = 2.6
    const gap = 0.5
    const span = total * segW + (total - 1) * gap
    for (let i = 0; i < this.segs.length; i++) {
      this.segObjs[i].enabled = i < total
      this.segObjs[i].getTransform().setLocalPosition(new vec3(-span / 2 + segW / 2 + i * (segW + gap), 0, 0.01))
      this.segs[i].size = new vec2(segW, 0.32)
    }
    this.rule.backgroundColor = new vec4(0, 0, 0, 0)
    this.paintSteps()
  }

  private paintSteps(): void {
    if (this.segs.length === 0) return
    this.rule.backgroundColor = new vec4(0, 0, 0, 0)
    for (let i = 0; i < this.segs.length; i++) {
      this.segs[i].backgroundColor = i < this.step ? this.accent : dim(this.accent, 0.4)
    }
  }
}

/** Panel on a card root. */
export function cardBacking(obj: SceneObject, w: number, h: number, accent: vec4 = MINT): Panel {
  return new Panel(obj, w, h, accent)
}

/** Capsule tag: dark fill, coloured hairline. */
export function pill(obj: SceneObject, w: number, h: number, tint: vec4, renderOrder: number = 17): RoundedRectangle {
  const rr = roundedRect(obj, w, h, h / 2, new vec4(PANEL_RAISED.x, PANEL_RAISED.y, PANEL_RAISED.z, 0.45), renderOrder)
  rr.border = true
  rr.borderSize = 0.1
  rr.borderColor = tint
  return rr
}

/** Small caps eyebrow / tag type: caps + a little tracking. */
export function tagStyle(t: Text, spacing: number = 0.15): void {
  t.text = t.text.toUpperCase()
  t.letterSpacing = spacing
}

/** Slow sine 0…1 with the given period in seconds (ambient "alive" motion, never faster than ~1 s). */
export function breathe(t: number, period: number): number {
  return 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / period)
}


/** easeOutCubic 0…1. */
export function easeOut(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t))
  return 1 - u * u * u
}

/**
 * Entrance motion for a card: it grows from 94 % to full size over ~0.3 s (it also plays
 * by itself whenever the card is enabled).
 * Calm and short — content is readable from the first frame. Call play() whenever the card
 * appears or swaps its view; call update(dt) every frame.
 */
export class Reveal {
  private t = 1
  private readonly baseScale: vec3
  private wasOn = false

  constructor(private readonly target: SceneObject, private readonly secs: number = 0.3) {
    this.baseScale = target.getTransform().getLocalScale()
  }

  public play(): void {
    this.t = 0
  }

  public update(dt: number): void {
    const on = this.target.isEnabledInHierarchy
    if (on && !this.wasOn) this.t = 0
    this.wasOn = on
    if (this.t >= 1) return
    this.t = Math.min(1, this.t + dt / this.secs)
    const k = 0.94 + 0.06 * easeOut(this.t)
    this.target.getTransform().setLocalScale(this.baseScale.uniformScale(k))
  }
}

/**
 * Lazy head-follow for cards meant to be read, not placed (call, mode, summary).
 * A card snaps in front of the eyes when it appears, then stays put while the head moves a
 * little — it only glides back once it drifts out of the comfortable reading cone, the way
 * Snap OS system panels behave. Height: a little below the gaze (reading posture).
 */
export class HeadFollow {
  private following = false

  constructor(
    private readonly obj: SceneObject,
    private readonly cam: Transform | null,
    private readonly distance: number = 62,
    private readonly drop: number = 6,
    private readonly coneDeg: number = 20,
  ) {}

  private target(): vec3 | null {
    if (!this.cam) return null
    // Follow the real gaze (a camera looks along its -Z), pitch clamped so a card never ends up
    // straight overhead or under the feet: someone looking down at the manikin gets the card
    // in front of the manikin, someone standing gets it at reading height.
    const look = this.cam.back
    const flatLen = Math.sqrt(look.x * look.x + look.z * look.z)
    const yaw = flatLen > 0.001 ? new vec3(look.x / flatLen, 0, look.z / flatLen) : new vec3(0, 0, -1)
    const pitch = Math.max(-1.0, Math.min(0.2, Math.atan2(look.y, flatLen))) // ≈ −57°…+11°
    const dir = yaw.uniformScale(Math.cos(pitch)).add(new vec3(0, Math.sin(pitch), 0))
    return this.cam.getWorldPosition().add(dir.uniformScale(this.distance)).add(new vec3(0, -this.drop, 0))
  }

  /** Put the card straight in front now (on show). */
  public snap(): void {
    const t = this.target()
    if (t) this.obj.getTransform().setWorldPosition(t)
    this.following = false
  }

  public update(dt: number): void {
    const t = this.target()
    if (!t || !this.cam) return
    const tr = this.obj.getTransform()
    const p = tr.getWorldPosition()
    const eye = this.cam.getWorldPosition()
    const toCard = p.sub(eye).normalize()
    const toTarget = t.sub(eye).normalize()
    const angle = (Math.acos(Math.max(-1, Math.min(1, toCard.dot(toTarget)))) * 180) / Math.PI
    if (angle > this.coneDeg) this.following = true
    if (!this.following) return
    const k = Math.min(1, dt * 4)
    const next = vec3.lerp(p, t, k)
    tr.setWorldPosition(next)
    if (next.distance(t) < 0.5) this.following = false
  }
}
