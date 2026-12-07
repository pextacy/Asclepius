// Reachability check (not a done criterion): an inverse-kinematics avatar reaches for "Called" on
// the call card 70 cm ahead, the way a real user would.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {AsclepiusLeafInteractor, lens, mustReach} from "./AsclepiusLeafHelpers"

@component
export class AsclepiusIKReachScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await new AsclepiusLeafInteractor().backToCallCard()
    const ik = createIKInteractor()
    await ik.trigger(findInteractableByName("CalledButton"))
    await mustReach(() => lens.startCard().visibleView === "mode", 3000, "mode card after IK pinch")
    expect(lens.main().state).toBe("PLACE_HANDS")
  }
}
