/**
 * Test-only auto-runner: runs every registered LEAF scenario once, in order, in whichever preview
 * the Lens is running, and prints one PASS/FAIL line per scenario plus a summary.
 * The "LeafTests" SceneObject that carries it is DISABLED in the saved scene; enable it only to test.
 */
import {DefaultScenarioManager} from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"

@component
export class AsclepiusScenarioClient extends BaseScriptComponent {
  @input @hint("Comma-separated scenario ids to run; empty = all") only: string = ""

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      this.runAll().catch((e) => print("[AsclepiusLEAF] RUNNER ERROR " + e))
    })
  }

  private async runAll(): Promise<void> {
    const mgr = DefaultScenarioManager.getInstance()
    await sleep(2500)
    let ids = mgr.listScenarioIds()
    const filter = this.only.split(",").map((s) => s.trim()).filter((s) => s.length > 0)
    if (filter.length > 0) ids = ids.filter((id) => filter.indexOf(id) >= 0)
    else ids = ids.filter((id) => id !== "visual-tour") // the tour is for screenshots, run it explicitly
    print("[AsclepiusLEAF] scenarios: " + ids.join(", "))
    const results: string[] = []
    for (const id of ids) {
      print("[AsclepiusLEAF] RUN " + id)
      try {
        await mgr.startScenario(id)
        results.push("PASS " + id)
        print("[AsclepiusLEAF] PASS " + id)
      } catch (e) {
        results.push("FAIL " + id + " :: " + e)
        print("[AsclepiusLEAF] FAIL " + id + " :: " + e)
      }
      await sleep(800)
    }
    print("[AsclepiusLEAF] SUMMARY " + results.join(" | "))
  }
}
