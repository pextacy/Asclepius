// Done criterion 2: after picking a mode, pinching the manikin's chest places the two-hand outline
// there, and the ring starts pulsing at 110 beats per minute with the counter going up one per beat.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {AsclepiusLeafInteractor, lens, log} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusC2PlacementScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const it = new AsclepiusLeafInteractor()
    await it.startCompressions("trained")

    // Outline placed on the chest: overlay enabled and sitting on the manikin chest.
    const overlay = findSceneObjectByName("HandsOverlay")
    expect(overlay.isEnabledInHierarchy).toBe(true)
    const chest = findSceneObjectByName("ManikinChest").getTransform().getWorldPosition()
    const hands = overlay.getTransform().getWorldPosition()
    const dist = hands.distance(chest)
    log("hands-to-chest distance cm: " + dist.toFixed(2))
    expect(dist < 15).toBe(true)
    expect(lens.main().currentBpm).toBe(110)

    // 110/min -> 10 beats in 60000*10/110 = 5454.5 ms.
    await sleep(300)
    const b0 = lens.main().beatsFired
    const p0 = lens.overlay().pulseCount
    const c0 = Number(lens.hud().counterText)
    await sleep(5455)
    const db = lens.main().beatsFired - b0
    const dp = lens.overlay().pulseCount - p0
    const dc = Number(lens.hud().counterText) - c0
    log(`in 5455 ms: beats +${db}, ring pulses +${dp}, counter ${c0} -> ${c0 + dc}`)
    expect(db >= 9 && db <= 11).toBe(true)
    expect(dp).toBe(db)
    expect(dc).toBe(db)
  }
}
