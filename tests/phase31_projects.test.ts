import { describe, expect, it } from "vitest";
import {
  PYTHON_CLEANING_FAILURE_SOURCE,
  PYTHON_CLEANING_SOURCE,
  PythonRuntime,
  runLocalAgentProject,
  runPythonCleaningProject,
  runWorkBriefRepairScenario,
} from "../packages/learning-runtime/src";
import { createNodePyodideWorker } from "../packages/learning-runtime/src/pyodide-node-adapter";

describe("Phase 3.1 integrated projects", () => {
  it("runs the work brief failure, repair, validation and export path", async () => {
    const { failed, repaired } = await runWorkBriefRepairScenario();
    expect(failed.status).toBe("FAILED");
    expect(failed.failureCode).toBe("OUTPUT_SCHEMA_INCOMPLETE");
    expect(repaired.status).toBe("COMPLETED");
    expect(Object.keys(repaired.files)).toEqual(expect.arrayContaining([
      "brief.md", "brief.json", "source-map.json", "execution-trace.json", "artifact-manifest.json",
    ]));
    expect(repaired.artifactHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("executes the Python cleaning project in real Pyodide", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: createNodePyodideWorker, defaultTimeoutMs: 10_000 });
    const failed = await runPythonCleaningProject(runtime, { source: PYTHON_CLEANING_FAILURE_SOURCE, runId: "python-failed" });
    expect(failed.status).toBe("FAILED");
    expect(failed.python?.mode).toBe("PYODIDE");
    const repaired = await runPythonCleaningProject(runtime, { source: PYTHON_CLEANING_SOURCE, runId: "python-repaired" });
    expect(repaired.status).toBe("COMPLETED");
    expect((repaired.output as { summary: { count: number; total: number } }).summary).toEqual({ count: 2, total: 15.75, warning_count: 2 });
    expect(repaired.files["cleaned.csv"]).toContain("A-001,10.5");
    expect(repaired.files["summary.json"]).toContain('"count": 2');
  }, 20_000);

  it("runs the local Agent through approval, resume and eval", async () => {
    const result = await runLocalAgentProject({ runId: "agent-run-1" });
    expect(result.status).toBe("COMPLETED");
    expect(result.evaluation?.score).toBe(1);
    expect(result.agent?.trace.some(event => event.type === "stopped" && event.value === "approval_required")).toBe(true);
    expect(result.agent?.trace.some(event => event.type === "approved" && event.toolId === "write_artifact")).toBe(true);
    expect(Object.keys(result.files)).toEqual(expect.arrayContaining([
      "agent-config.json", "tools.json", "knowledge-base.json", "workflow.json", "execution-trace.json", "eval-report.json", "final-report.md", "artifact-manifest.json",
    ]));
  });
});
