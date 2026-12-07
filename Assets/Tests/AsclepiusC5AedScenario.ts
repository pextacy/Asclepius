// Done criterion 5: pinching "AED" pauses counting and shows the four AED step cards one at a time
// with "Next"; after the last one, counting resumes.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AED_CARD_KEYS, COPY} from "../Scripts/Core/copy"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC5AedScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.startCompressions("untrained")
    await sleep(1200)

    await it.tap("AedButton")
    await mustReach(() => lens.main().state === "AED_STEPS", 2000, "AED_STEPS")
    const b0 = lens.main().beatsFired
    await sleep(1500)
    expect(lens.main().beatsFired).toBe(b0) // counting paused
    expect(lens.hud().isFrozen).toBe(true)

    for (let i = 0; i < AED_CARD_KEYS.length; i++) {
      expect(lens.aed().visibleStep).toBe(i)
      const text = lens.aed().stepTextValue
      log(`AED card ${i + 1}: ${text}`)
      expect(text).toBe(COPY[AED_CARD_KEYS[i]])
      await it.tap("AedNextButton")
    }
    await mustReach(() => lens.main().state === "COMPRESSING", 2000, "counting resumes")
    expect(lens.aed().visibleStep).toBe(-1)
    const b1 = lens.main().beatsFired
    await sleep(1500)
    log(`beats after AED: +${lens.main().beatsFired - b1}`)
    expect(lens.main().beatsFired > b1).toBe(true)
  }
}
