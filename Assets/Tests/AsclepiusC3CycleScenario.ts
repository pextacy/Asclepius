// Done criterion 3: in trained mode, after 30 the counter shows "2 breaths" and then starts again
// at 1; in untrained mode it goes from 30 back to 1 without stopping.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC3CycleScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()

    // Trained: 1..30, then "2 breaths", then 1 again.
    await it.startCompressions("trained")
    let saw30 = false
    let maxSeen = 0
    const ok = await (async () => {
      const end = getTime() * 1000 + 22000
      while (getTime() * 1000 < end) {
        const t = lens.hud().counterText
        const n = Number(t)
        if (n > maxSeen) maxSeen = n
        if (n === 30) saw30 = true
        if (lens.hud().statusTextValue.includes("2 breaths")) return true
        await sleep(20)
      }
      return false
    })()
    log(`trained: max counter ${maxSeen}, saw 30: ${saw30}, breaths card: ${ok}`)
    expect(saw30).toBe(true)
    expect(ok).toBe(true)
    expect(lens.main().state).toBe("BREATHS")
    expect(lens.hud().counterText).toBe("") // counter replaced by the card
    await mustReach(() => lens.main().state === "COMPRESSING", 8000, "counting restarts after breaths")
    await mustReach(() => lens.hud().counterText === "1", 1500, "counter back at 1")
    log("trained: restarted at 1")

    // Untrained: 30 -> 1 with no breath pause.
    await it.startCompressions("untrained")
    let prev = 0
    let wrapped = false
    let leftCompressing = false
    const end = getTime() * 1000 + 22000
    while (getTime() * 1000 < end && !wrapped) {
      const n = Number(lens.hud().counterText)
      if (lens.main().state !== "COMPRESSING") leftCompressing = true
      if (prev === 30 && n === 1) wrapped = true
      if (n > 0) prev = n
      await sleep(20)
    }
    log(`untrained: wrapped 30 -> 1: ${wrapped}, left COMPRESSING: ${leftCompressing}`)
    expect(wrapped).toBe(true)
    expect(leftCompressing).toBe(false)
    expect(lens.hud().statusTextValue).toBe("")
  }
}
