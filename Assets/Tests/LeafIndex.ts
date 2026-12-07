import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {AsclepiusC1CallCardScenario} from "./AsclepiusC1CallCardScenario"
import {AsclepiusC2PlacementScenario} from "./AsclepiusC2PlacementScenario"
import {AsclepiusC3CycleScenario} from "./AsclepiusC3CycleScenario"
import {AsclepiusC4SwitchScenario} from "./AsclepiusC4SwitchScenario"
import {AsclepiusC5AedScenario} from "./AsclepiusC5AedScenario"
import {AsclepiusC6PauseScenario} from "./AsclepiusC6PauseScenario"
import {AsclepiusIKReachScenario} from "./AsclepiusIKReachScenario"
import {AsclepiusVisualTourScenario} from "./AsclepiusVisualTourScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "c1-call-card", typename: AsclepiusC1CallCardScenario.getTypeName()},
    {id: "c2-place-hands-metronome", typename: AsclepiusC2PlacementScenario.getTypeName()},
    {id: "c3-cycle-30-2-and-continuous", typename: AsclepiusC3CycleScenario.getTypeName()},
    {id: "c4-switch-card-demo-timer", typename: AsclepiusC4SwitchScenario.getTypeName()},
    {id: "c5-aed-steps", typename: AsclepiusC5AedScenario.getTypeName()},
    {id: "c6-pause-banner-resume", typename: AsclepiusC6PauseScenario.getTypeName()},
    {id: "ik-reach-called-button", typename: AsclepiusIKReachScenario.getTypeName()},
    {id: "visual-tour", typename: AsclepiusVisualTourScenario.getTypeName()},
  ]
}
