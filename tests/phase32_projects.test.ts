import { describe, expect, it } from "vitest";
import {
  createProjectDraft,
  exportProjectBundle,
  importProjectBundle,
  repairWorkBriefDraft,
  runProjectDraft,
} from "../packages/learning-runtime/src/project-workspace";
import { PythonRuntime } from "../packages/learning-runtime/src/python-runtime";
import { createNodePyodideWorker } from "../packages/learning-runtime/src/pyodide-node-adapter";

describe("Phase 3.2 guided project workspaces", () => {
  it("starts Work Brief as DRAFT, fails missing schema, then validates after repair and reimports", async () => {
    const draft = createProjectDraft("work-brief");
    expect(draft.status).toBe("DRAFT");
    const failed = await runProjectDraft({ ...draft, config: { ...draft.config, goal: "整理资料" } });
    expect(failed.draft.status).toBe("FAILED");
    const repaired = await runProjectDraft(repairWorkBriefDraft(failed.draft));
    expect(repaired.draft.status).toBe("VALIDATED");
    const bundle = await exportProjectBundle(repaired);
    const imported = await importProjectBundle(JSON.stringify(bundle));
    expect(imported.draft.status).toBe("VALIDATED");
    expect(imported.result.files["artifact-manifest.json"]).toBeTruthy();
  });

  it("runs the Python project from editable source and input", async () => {
    const draft = createProjectDraft("python-cleaning");
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    const run = await runProjectDraft(runtime ? draft : draft, runtime);
    expect(run.draft.status).toBe("VALIDATED");
    expect(run.result.files["main.py"]).toContain("csv");
  }, 30_000);

  it("keeps Local Agent configuration input-dependent", async () => {
    const draft = createProjectDraft("local-agent");
    const first = await runProjectDraft({ ...draft, config: { ...draft.config, topic: "主题 A" } });
    const second = await runProjectDraft({ ...draft, config: { ...draft.config, topic: "主题 B" } });
    expect(first.result.status).toBe("COMPLETED");
    expect(second.result.status).toBe("COMPLETED");
    expect(first.result.files["knowledge-base.json"]).not.toBe(second.result.files["knowledge-base.json"]);
  });
});
