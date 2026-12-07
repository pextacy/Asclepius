// Done criterion 6: pinching "Pause" freezes the ring and counter; after 10 s a red
// "Resume compressions" banner appears, and pinching "Resume" starts counting again.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC6PauseScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.startCompressions("untrained")
    await sleep(1500)

    await it.tap("PauseButton")
    await mustReach(() => lens.main().state === "PAUSED", 2000, "PAUSED")
    const c0 = lens.hud().counterText
    const p0 = lens.overlay().pulseCount
    expect(lens.hud().isFrozen).toBe(true)
    expect(lens.overlay().isFrozen).toBe(true)
    await sleep(3000)
    expect(lens.hud().counterText).toBe(c0)
    expect(lens.overlay().pulseCount).toBe(p0)
    expect(lens.hud().pauseBannerVisible).toBe(false)
    log("frozen at " + c0 + ", dock button now reads Resume")

    await mustReach(() => lens.hud().pauseBannerVisible, 8500, "pause banner after 10 s")
    log("banner visible")

    await it.tap("PauseButton") // reads "Resume" while paused
    await mustReach(() => lens.main().state === "COMPRESSING", 2000, "COMPRESSING again")
    expect(lens.hud().pauseBannerVisible).toBe(false)
    const b1 = lens.main().beatsFired
    await sleep(1500)
    log(`after Resume: beats +${lens.main().beatsFired - b1}, counter ${lens.hud().counterText}`)
    expect(lens.main().beatsFired > b1).toBe(true)
    expect(Number(lens.hud().counterText) > Number(c0)).toBe(true)
  }
}
