/**
 * Shared LEAF helpers for the Asclepius done-criteria scenarios (devpost/design-brief.md).
 * Test-only. Reads the Lens through the public read-only getters of its components and drives it
 * only through Interactables (UIKit buttons and the manikin chest), like a user would.
 */
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusMain} from "../Scripts/AsclepiusMain"
import {AsclepiusStartCardUI} from "../Scripts/AsclepiusStartCardUI"
import {AsclepiusChestHudUI} from "../Scripts/AsclepiusChestHudUI"
import {AsclepiusChestOverlayUI} from "../Scripts/AsclepiusChestOverlayUI"
import {AsclepiusAedUI} from "../Scripts/AsclepiusAedUI"
import {AsclepiusDockUI} from "../Scripts/AsclepiusDockUI"

export function comp<T>(objectName: string, typeName: string): T {
  const so = findSceneObjectByName(objectName)
  if (!so) throw new Error(`scene object "${objectName}" not found`)
  const c = so.getComponent(typeName as any)
  if (!c) throw new Error(`component ${typeName} not found on "${objectName}"`)
  return c as unknown as T
}

export const lens = {
  main: () => comp<AsclepiusMain>("Asclepius", AsclepiusMain.getTypeName()),
  startCard: () => comp<AsclepiusStartCardUI>("StartCard", AsclepiusStartCardUI.getTypeName()),
  hud: () => comp<AsclepiusChestHudUI>("ChestHud", AsclepiusChestHudUI.getTypeName()),
  overlay: () => comp<AsclepiusChestOverlayUI>("HandsOverlay", AsclepiusChestOverlayUI.getTypeName()),
  aed: () => comp<AsclepiusAedUI>("AedCard", AsclepiusAedUI.getTypeName()),
  dock: () => comp<AsclepiusDockUI>("ControlDock", AsclepiusDockUI.getTypeName()),
}

export function log(msg: string): void {
  print("[AsclepiusLEAF] " + msg)
}

/** Poll until cond() is true or timeout; returns whether it became true. */
export async function waitFor(cond: () => boolean, timeoutMs: number, stepMs: number = 50): Promise<boolean> {
  const end = getTime() * 1000 + timeoutMs
  while (getTime() * 1000 < end) {
    if (cond()) return true
    await sleep(stepMs)
  }
  return cond()
}

export async function mustReach(cond: () => boolean, timeoutMs: number, what: string): Promise<void> {
  if (!(await waitFor(cond, timeoutMs))) throw new Error(`timed out after ${timeoutMs} ms waiting for: ${what}`)
}

export class AsclepiusLeafInteractor extends DefaultLeafInteractor {
  /** Pinch the Interactable on the named scene object (a UIKit button or the manikin chest). */
  async tap(name: string): Promise<void> {
    const target = findInteractablesByName(name, undefined, true)[0]
    if (!target) throw new Error(`interactable "${name}" not found or not enabled`)
    // Buttons ignore presses in their first 0.35 s on screen (SharedUI ARM_SECS), as a person
    // would need anyway to see a new button before pinching it.
    await sleep(450)
    await this.trigger(target)
    await sleep(150)
  }

  /** Bring the Lens back to the call card from whatever state a previous scenario left. */
  async backToCallCard(): Promise<void> {
    const main = lens.main()
    if (main.state === "CALL_FIRST") return
    if (main.state === "PLACE_HANDS") {
      main.command("stop") // no dock is visible before placement; same path a "stop" keyword takes
    } else if (main.state !== "SUMMARY" && main.state !== "IDLE") {
      await this.tap("StopButton")
    }
    if (main.state === "SUMMARY") await this.tap("SummaryStartButton")
    await mustReach(() => lens.main().state === "CALL_FIRST", 3000, "state CALL_FIRST")
  }

  /** Called -> pick mode (optionally the 20 s demo switch) -> pinch the chest. */
  async startCompressions(mode: "trained" | "untrained", demoSwitch: boolean = false): Promise<void> {
    await this.backToCallCard()
    await this.tap("CalledButton")
    await mustReach(() => lens.startCard().visibleView === "mode", 2000, "mode card")
    if (lens.main().demoSwitchOn !== demoSwitch) await this.tap("DemoSwitchButton")
    await this.tap(mode === "trained" ? "TrainedButton" : "UntrainedButton")
    await mustReach(() => lens.main().mode === mode, 2000, "mode " + mode)
    await this.tap("ManikinChest")
    await mustReach(() => lens.main().state === "COMPRESSING", 2000, "state COMPRESSING")
  }
}
