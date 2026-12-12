import {
  DEFAULT_FIXTURES,
  MemoryStorage,
  LearningRuntime,
  MockProvider,
  PromptBuilder,
  REQUIRED_OUTPUT_FIELDS,
  hashFixtureSet,
} from "../packages/learning-runtime/src/index";

const validInput = {
  goal: "把工作资料整理成结构化简报",
  sources: DEFAULT_FIXTURES,
  outputSchema: [...REQUIRED_OUTPUT_FIELDS],
  constraints: ["只使用内置资料", "标记未知项", "不要编造事实"],
  format: "brief" as const,
};

describe("deterministic MockProvider contract", () => {
  it("uses structured inputs and excludes run identity from semantic output", async () => {
    const fixtureHash = await hashFixtureSet(DEFAULT_FIXTURES);
    const built = await PromptBuilder.build(validInput, fixtureHash, "mock-provider-v1");
    const provider = new MockProvider("mock-provider-v1");
    const first = await provider.run(built.request, "run-a");
    const second = await provider.run(built.request, "run-b");
    expect(first.status).toBe("ok");
    expect(first.semanticOutputHash).toBe(second.semanticOutputHash);
    expect(first.requestHash).toBe(second.requestHash);
    expect(first.runId).not.toBe(second.runId);

    const tableInput = { ...validInput, format: "table" as const };
    const table = await PromptBuilder.build(tableInput, fixtureHash, "mock-provider-v1");
    const tableResult = await provider.run(table.request, "run-table");
    expect(tableResult.status).toBe("ok");
    expect(tableResult.semanticOutputHash).not.toBe(first.semanticOutputHash);
    expect(tableResult.output?.outputFormat).toBe("table");

    const changedConstraint = await PromptBuilder.build({ ...validInput, constraints: ["只使用内置资料", "不要编造事实"] }, fixtureHash, "mock-provider-v1");
    const changedConstraintResult = await provider.run(changedConstraint.request, "run-constraint-change");
    expect(changedConstraintResult.semanticOutputHash).not.toBe(first.semanticOutputHash);
  });

  it("returns OUTPUT_SCHEMA_MISSING instead of a fake success", async () => {
    const fixtureHash = await hashFixtureSet(DEFAULT_FIXTURES);
    const built = await PromptBuilder.build({ ...validInput, outputSchema: [] }, fixtureHash, "mock-provider-v1");
    const result = await new MockProvider("mock-provider-v1").run(built.request, "run-missing-schema");
    expect(result.status).toBe("contract_error");
    expect(result.errorCode).toBe("OUTPUT_SCHEMA_MISSING");
    expect(result.output).toBeUndefined();
  });
});

describe("learning runtime state and artifacts", () => {
  it("keeps failed evidence, records repair, exports artifacts, and completes idempotently", async () => {
    const storage = new MemoryStorage();
    const runtime = new LearningRuntime({ storage, providerVersion: "mock-provider-v1" });
    runtime.exposePrerequisites([
      "m0_ai_boundary",
      "m0_verify",
      "m1_terminal",
      "m1_files",
      "m2_state",
      "m2_control_flow",
      "m2_function_io",
    ]);

    const failed = await runtime.run(validInput, { injectMissingSchema: true });
    expect(failed.validator.valid).toBe(false);
    expect(failed.errorCode).toBe("OUTPUT_SCHEMA_MISSING");
    expect(runtime.getState().runs).toHaveLength(1);
    expect(runtime.getState().formalMastery).toEqual({});

    const repaired = await runtime.run(validInput);
    expect(repaired.validator.valid).toBe(true);
    expect(runtime.getState().repairs).toHaveLength(1);
    expect(runtime.getState().runs).toHaveLength(2);

    const bundle = await runtime.exportArtifacts(repaired.runId);
    expect(Object.keys(bundle.files)).toEqual([
      "prompt.md",
      "work_brief.md",
      "execution_trace.json",
      "artifact-manifest.json",
    ]);
    expect(bundle.manifest.artifactContentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(bundle.manifest.bundleHash).toMatch(/^[a-f0-9]{64}$/);
    expect(bundle.files["execution_trace.json"]).toContain(bundle.manifest.artifactContentHash);
    expect(bundle.files["work_brief.md"]).toContain("结构化简报");
    expect(bundle.files["execution_trace.json"]).toContain("OUTPUT_SCHEMA_MISSING");

    const completed = await runtime.submitCompletion(repaired.runId);
    const duplicate = await runtime.submitCompletion(repaired.runId);
    expect(completed.rewardGranted).toBe(true);
    expect(duplicate.rewardGranted).toBe(false);
    expect(runtime.getState().completion.rewardCount).toBe(1);

    const restored = new LearningRuntime({ storage, providerVersion: "mock-provider-v1" });
    expect(restored.getState().completion.prototypeCompleted).toBe(true);
    expect(restored.getState().runs).toHaveLength(2);
    expect(restored.getState().exposedPrerequisites).toContain("m2_function_io");
  });

  it("does not fake completion when persistence fails", async () => {
    const storage = new MemoryStorage();
    const runtime = new LearningRuntime({ storage, providerVersion: "mock-provider-v1" });
    const success = await runtime.run(validInput);
    storage.failWrites = true;
    await expect(runtime.submitCompletion(success.runId)).rejects.toThrow("SAVE_FAILED");
    expect(runtime.getState().completion.prototypeCompleted).toBe(false);
    expect(runtime.getState().completion.rewardCount).toBe(0);
  });
});
