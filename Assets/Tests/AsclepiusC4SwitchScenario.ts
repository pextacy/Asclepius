// Done criterion 4: with the switch timer shortened for the demo, a red "SWITCH" card appears when
// it reaches 0:00, and pinching "Switch" restarts the timer.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC4SwitchScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.startCompressions("untrained", true)
    expect(lens.main().demoSwitchOn).toBe(true)
    const secs = lens.main().switchSecs
    log("demo switch interval s: " + secs)
    expect(secs < 120).toBe(true)

    await mustReach(() => lens.main().state === "SWITCH_PROMPT", secs * 1000 + 3000, "SWITCH card")
    log("timer at prompt: " + lens.hud().timerText + " | card: " + lens.hud().statusTextValue.replace("\n", " / "))
    expect(lens.hud().statusTextValue.includes("SWITCH")).toBe(true)
    expect(lens.hud().timerText.includes("0:00")).toBe(true)

    await it.tap("SwitchButton")
    await mustReach(() => lens.main().state === "COMPRESSING", 2000, "back to COMPRESSING")
    await sleep(200)
    const t = lens.hud().timerText
    log("timer after Switch: " + t)
    expect(lens.hud().statusTextValue).toBe("")
    expect(t.includes("0:" + secs) || t.includes("0:" + (secs - 1))).toBe(true)
  }
}
