// Not a done criterion: walks every screen and holds it so a reviewer (or an agent capture) can look.
// Prints "[AsclepiusLEAF] TOUR <screen>" when each screen is up.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

const HOLD = 7000

@component
export class AsclepiusVisualTourScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.backToCallCard()
    log("TOUR call-card"); await sleep(HOLD)
    await it.tap("CalledButton")
    log("TOUR mode-card"); await sleep(HOLD)
    await it.tap("DemoSwitchButton")
    await it.tap("TrainedButton")
    log("TOUR pinch-hint"); await sleep(HOLD)
    await it.tap("ManikinChest")
    log("TOUR compressing"); await sleep(HOLD)
    await mustReach(() => lens.hud().statusTextValue.includes("breaths"), 20000, "breaths card")
    log("TOUR breaths"); await sleep(3500)
    await mustReach(() => lens.main().state === "SWITCH_PROMPT", 20000, "switch card")
    log("TOUR switch"); await sleep(HOLD)
    await it.tap("SwitchButton")
    await it.tap("AedButton")
    log("TOUR aed-1"); await sleep(HOLD)
    await it.tap("AedNextButton")
    log("TOUR aed-2"); await sleep(HOLD)
    for (let i = 0; i < 3; i++) await it.tap("AedNextButton")
    await it.tap("PauseButton")
    await mustReach(() => lens.hud().pauseBannerVisible, 12000, "pause banner")
    log("TOUR pause-banner"); await sleep(HOLD)
    await it.tap("PauseButton")
    await it.tap("StopButton")
    log("TOUR summary"); await sleep(HOLD)
    log("TOUR done")
  }
}
