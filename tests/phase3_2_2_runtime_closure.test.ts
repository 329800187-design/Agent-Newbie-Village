import { describe, expect, it } from "vitest";
import {
  PHASE32_EXERCISE_REGISTRY,
  createMasteryChallengeRegistry,
  createPhase32ExerciseEngine,
} from "../packages/exercise-engine/src";
import {
  ArtifactStore,
  GraduationValidator,
  MemoryRepository,
  PythonRuntime,
  createProjectDraft,
  exportProjectBundle,
  importProjectBundle,
  runProjectDraft,
  saveProjectWorkspace,
  verifyProjectDraftIndependently,
} from "../packages/learning-runtime/src";
import { createNodePyodideWorker } from "../packages/learning-runtime/src/pyodide-node-adapter";
import { PYTHON_CLEANING_SOURCE } from "../packages/learning-runtime/src/project-runtime";

describe("Phase 3.2.2 runtime evidence closure", () => {
  it("creates a runtime receipt and ignores user-declared execution fields", async () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m3_python_basics;
    const engine = createPhase32ExerciseEngine();
    engine.start(definition.exerciseId);
    const fake = await engine.submit({ status: "completed", stdout: "999", repaired: true });
    expect(fake.state.status).toBe("FAILED");
    engine.retry();
    const actual = await engine.submit({ code: "total = 2 + 3\nprint(total)", status: "completed", stdout: "forged" });
    expect(actual.state.status).toBe("COMPLETED");
    expect(actual.evidence.at(-1)?.output?.receipt.runtimeType).toBe("PYTHON_CODE_EDITOR");
    expect(actual.evidence.at(-1)?.output?.receipt.executionStatus).toBe("COMPLETED");
    expect(actual.evidence.at(-1)?.output?.receipt.outputHash).toMatch(/^[a-f0-9]{64}$/u);
  });

  it("does not accept a declared repairedPath without terminal execution", async () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m1_terminal;
    const result = await definition.validate({ repairedPath: true, outputs: ["/workspace"] }, { exerciseId: definition.exerciseId, status: "READY", retriesUsed: 0, attempts: [] });
    expect(result.valid).toBe(false);
  });

  it("generates terminal, VFS, Git and API evidence instead of trusting declared outputs", async () => {
    const context = { status: "READY" as const, retriesUsed: 0, attempts: [] };
    const terminal = PHASE32_EXERCISE_REGISTRY.m1_terminal;
    const terminalResult = await terminal.validate({ commands: ["pwd", "ls", "cat notes/weekly_updates.md"], outputs: ["FORGED"], repairedPath: false }, { exerciseId: terminal.exerciseId, ...context });
    expect(terminalResult.valid).toBe(true);
    expect(JSON.stringify(terminalResult.output?.artifact.content)).not.toContain("FORGED");

    const vfs = PHASE32_EXERCISE_REGISTRY.m1_files;
    const vfsResult = await vfs.validate({ files: { "/workspace/source.md": "ATTACKER_SOURCE", "/workspace/draft.md": "draft", "/workspace/out.md": "out" }, operations: ["mkdir", "writeFile", "readFile", "listDir"], sourcePreserved: false }, { exerciseId: vfs.exerciseId, ...context });
    expect(vfsResult.valid).toBe(true);
    expect(JSON.stringify(vfsResult.output?.artifact.content)).toContain("本周原始资料");

    const git = PHASE32_EXERCISE_REGISTRY.m1_git;
    const gitResult = await git.validate({ baseline: "title: old", current: "title: new", diff: ["FORGED_DIFF"], rollbackTarget: "baseline" }, { exerciseId: git.exerciseId, ...context });
    expect(gitResult.valid).toBe(true);
    expect(JSON.stringify(gitResult.output?.artifact.content)).not.toContain("FORGED_DIFF");

    const api = PHASE32_EXERCISE_REGISTRY.m3_http_api;
    const apiResult = await api.validate({ request: { method: "POST", path: "/brief", body: { title: "weekly" } }, response: { status: 500, body: { id: "forged" } }, schema: { required: ["id"] } }, { exerciseId: api.exerciseId, ...context });
    expect(apiResult.valid).toBe(true);
    expect(JSON.stringify(apiResult.output?.artifact.content)).not.toContain("forged");
  });

  it("rejects constant Python output across independent CSV fixtures", async () => {
    const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: () => createNodePyodideWorker() });
    const inputs = [
      "order_id,amount\nA-001,10.50\nA-002,invalid\nA-001,12.00\n",
      "order_id,amount\nB-001,1\nB-002,2\nB-003,3\n",
      "order_id,amount\nC-001,0\n,4\nC-001,5\nC-002,7.25\n",
    ];
    for (const inputCsv of inputs) {
      const run = await runProjectDraft({ ...createProjectDraft("python-cleaning"), inputs: { inputCsv } }, runtime);
      expect(run.draft.status).toBe("VALIDATED");
      expect(run.result.files["input.csv"]).toBe(inputCsv);
      expect(run.result.files["eval-report.json"]).toContain("calculatePythonCleaningReference");
    }
    const constant = await runProjectDraft({ ...createProjectDraft("python-cleaning"), config: { source: 'import json\nprint(json.dumps({"cleaned":[],"summary":{"count":0,"total":0,"warning_count":0},"warnings":[]}))' } }, runtime);
    expect(constant.draft.status).toBe("FAILED");
    expect(constant.result.failureCode).toBe("PYTHON_REFERENCE_MISMATCH");
  }, 60_000);

  it("issues a system mastery fixture and rejects context-only changes", async () => {
    const definitions = PHASE32_EXERCISE_REGISTRY;
    const challenge = createMasteryChallengeRegistry(definitions).m3_python_basics;
    const training = definitions.m3_python_basics.exampleInput;
    const copied = await challenge.validate({ challengeId: challenge.challengeId, context: "新的业务资料场景", input: training }, training);
    expect(copied.errorCode).toBe("MASTERY_INPUT_REUSED");
    const irrelevant = await challenge.validate({ challengeId: challenge.challengeId, context: "另一个新的业务资料场景", input: { ...training, context: "only-context-changed" } }, training);
    expect(irrelevant.errorCode).toBe("MASTERY_IRRELEVANT_CHANGE");
    const issued = challenge.getChallenge();
    expect(issued.fixtureId).toContain("mastery-fixture");
    expect("input" in issued).toBe(false);
    const accepted = await challenge.validate({ challengeId: challenge.challengeId, context: "把代码练习迁移到客户数据", input: { code: "total = 7\nlabel = 'customer'", input: { value: 7 } } }, training);
    expect(accepted.valid).toBe(true);
    expect(accepted.fixtureHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(accepted.output?.receipt.fixtureHash).toBe(accepted.fixtureHash);
  });

  it("binds graduation to an imported project revision and real artifact hashes", async () => {
    const repository = new MemoryRepository();
    const draft = createProjectDraft("local-agent");
    const run = await runProjectDraft({ ...draft, config: { ...draft.config, topic: "毕业验收" } });
    const challenge = {
      ...run.draft,
      config: { ...run.draft.config, topic: "独立毕业验收" },
      inputs: { ...run.draft.inputs, task: "从独立资料提取会议主题和优先级" },
    };
    const verified = await verifyProjectDraftIndependently(run, challenge);
    expect(verified.verification.status).toBe("PASSED");
    const bundle = await exportProjectBundle(verified.baseline, verified.independent);
    const imported = await importProjectBundle(JSON.stringify(bundle));
    await saveProjectWorkspace(repository, { projectId: "local-agent", draft: imported.draft, run: imported, bundle });
    const manifest = JSON.parse(imported.result.files["artifact-manifest.json"]!) as { bundleHash: string };
    const candidate = {
      graduationCandidateId: "graduation-test-1",
      projectId: "local-agent" as const,
      projectRevision: imported.result.projectRevision!,
      projectConfigHash: imported.result.projectConfigHash!,
      inputFixtureHash: imported.result.inputFixtureHash!,
      agentRunId: imported.result.agentRunId!,
      workflowRunId: imported.result.workflowRunId!,
      evalRunId: imported.result.evalRunId!,
      approvalReceiptId: imported.result.approvalReceiptId!,
      artifactBundleHash: manifest.bundleHash,
      importVerificationId: imported.result.importVerificationId!,
      capstoneChallengeId: "capstone-acceptance-test-1",
      acceptanceType: "CAPSTONE_ACCEPTANCE" as const,
    };
    const validator = new GraduationValidator();
    expect((await validator.validateCandidate(candidate, repository)).valid).toBe(true);
    const tampered = { ...imported, result: { ...imported.result, files: { ...imported.result.files, "eval-report.json": "tampered" } } };
    await saveProjectWorkspace(repository, { projectId: "local-agent", draft: tampered.draft, run: tampered, bundle });
    expect((await validator.validateCandidate(candidate, repository)).valid).toBe(false);
  });

  it("rehashes persisted artifact files instead of trusting manifest presence", async () => {
    const repository = new MemoryRepository();
    const artifacts = new ArtifactStore(repository);
    await artifacts.collectFiles("run-1", { "execution-trace.json": "{}", "eval-report.json": "{}" });
    expect((await artifacts.verifyFiles("run-1")).valid).toBe(true);
    await repository.put("artifact-file/[\"run-1\",\"eval-report.json\"]", { runId: "run-1", path: "eval-report.json", content: "tampered", sha256: "bad" });
    expect((await artifacts.verifyFiles("run-1")).valid).toBe(false);
  });
});
