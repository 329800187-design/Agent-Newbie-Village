import { describe, expect, it } from "vitest";
import {
  createProjectDraft,
  exportProjectBundle,
  importProjectBundle,
  repairWorkBriefDraft,
  runProjectDraft,
  verifyProjectDraftIndependently,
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
    await expect(exportProjectBundle(repaired)).rejects.toThrow("PROJECT_INDEPENDENT_VERIFICATION_REQUIRED");
    const challenge = {
      ...repaired.draft,
      config: { ...repaired.draft.config, goal: "整理独立会议资料" },
      inputs: { ...repaired.draft.inputs, sources: [{ path: "independent-notes.md", content: "# 独立会议\n- 完成一次新的访谈。\n- 风险：还有一项反馈待确认。\n" }] },
    };
    const verified = await verifyProjectDraftIndependently(repaired, challenge);
    expect(verified.verification.status).toBe("PASSED");
    const bundle = await exportProjectBundle(verified.baseline, verified.independent);
    expect(bundle.files["independent-verification.json"]).toContain('"status": "PASSED"');
    expect(Object.keys(bundle.files).some((path) => path.startsWith("independent/"))).toBe(true);
    const imported = await importProjectBundle(JSON.stringify(bundle));
    expect(imported.draft.status).toBe("VALIDATED");
    expect(imported.draft.independentVerification?.status).toBe("PASSED");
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
