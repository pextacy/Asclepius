// Done criterion 1: at start the call card shows "Call 112 — speaker on"; pinching "Called" turns it
// into a small "112" badge, and the mode card appears.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC1CallCardScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.backToCallCard()

    expect(lens.startCard().visibleView).toBe("call")
    const title = (findSceneObjectByName("CallTitle").getComponent("Component.Text") as Text).text
    log("call title: " + title)
    expect(title).toBe("Call 112 — speaker on")
    expect(lens.hud().badgeVisible).toBe(false)

    await it.tap("CalledButton")
    await mustReach(() => lens.startCard().visibleView === "mode", 2000, "mode card visible")
    expect(lens.main().state).toBe("PLACE_HANDS")
    expect(lens.hud().badgeVisible).toBe(true)
    const badge = (findSceneObjectByName("Badge").getComponent("Component.Text") as Text).text
    log("badge: " + badge)
    expect(badge.includes("112")).toBe(true)
  }
}
