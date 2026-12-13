import { ExerciseEngine, PROMPT_BUILDER_EXERCISE } from "../packages/exercise-engine/src/index";
import { DEFAULT_FIXTURES } from "../packages/learning-runtime/src/index";
import type { PromptInput, SemanticOutput } from "../packages/learning-runtime/src/index";

const validInput: PromptInput = {
  goal: "整理演示资料",
  sources: DEFAULT_FIXTURES,
  outputSchema: ["summary", "facts", "unknowns", "next_steps"],
  constraints: ["只使用内置资料", "标记未知项"],
  format: "brief",
};
const missingSchema = { ...validInput, outputSchema: [] };

function startPromptBuilder(maxRetries = PROMPT_BUILDER_EXERCISE.maxRetries) {
  const engine = new ExerciseEngine<SemanticOutput>();
  engine.register({ ...PROMPT_BUILDER_EXERCISE, maxRetries });
  engine.start(PROMPT_BUILDER_EXERCISE.exerciseId);
  return engine;
}

describe("exercise engine with the real Prompt Builder adapter", () => {
  it("changes the generated output and hashes when format changes", async () => {
    const brief = await startPromptBuilder().submit(validInput);
    const table = await startPromptBuilder().submit({ ...validInput, format: "table" });

    expect(brief.state.status).toBe("COMPLETED");
    expect(table.state.status).toBe("COMPLETED");
    expect(brief.evidence[0].details?.mode).toBe("SIMULATION");
    expect(table.evidence[0].details?.mode).toBe("SIMULATION");
    expect(brief.evidence[0].output).toMatchObject({ outputFormat: "brief" });
    expect(brief.evidence[0].output?.table).toBeUndefined();
    expect(table.evidence[0].output).toMatchObject({
      outputFormat: "table",
      table: expect.arrayContaining([{ field: "summary", value: "整理演示资料（表格）" }]),
    });
    expect(table.evidence[0].details?.requestHash).not.toEqual(brief.evidence[0].details?.requestHash);
    expect(table.evidence[0].details?.semanticOutputHash).not.toEqual(brief.evidence[0].details?.semanticOutputHash);
  });

  it("keeps failed validation evidence through retry and completion", async () => {
    const engine = startPromptBuilder();
    const failed = await engine.submit(missingSchema);
    expect(failed.state.status).toBe("FAILED");
    expect(failed.evidence[0]).toMatchObject({
      attempt: 1,
      valid: false,
      errorCode: "OUTPUT_SCHEMA_MISSING",
      details: { mode: "SIMULATION", requestHash: expect.any(String), semanticOutputHash: expect.any(String) },
    });

    expect(engine.retry()).toMatchObject({ state: { status: "READY" }, evidence: failed.evidence });
    const completed = await engine.submit(validInput);
    expect(completed.state.status).toBe("COMPLETED");
    expect(completed.evidence).toHaveLength(2);
    expect(completed.evidence[0]).toEqual(failed.evidence[0]);
  });

  it("offers a hint without expected output fields or a rendered answer", async () => {
    const engine = startPromptBuilder();
    const failed = await engine.submit(missingSchema);
    const hinted = engine.hint();

    expect(hinted.hint).toEqual(expect.any(String));
    expect(hinted.hint?.trim()).not.toBe("");
    for (const answer of [...validInput.outputSchema, "整理演示资料（简报）"]) {
      expect(hinted.hint).not.toContain(answer);
    }
    expect(engine.snapshot()).toEqual(failed);
  });

  it("keeps a second successful submission and UI actions idempotent", async () => {
    const engine = startPromptBuilder();
    const ready = engine.snapshot();
    expect(engine.hint().state.status).toBe("READY");
    expect(engine.retry()).toEqual(ready);

    const first = await engine.submit(validInput);
    expect(first.state.status).toBe("COMPLETED");
    expect(await engine.submit({ ...validInput, format: "table" })).toEqual(first);
    expect(engine.retry()).toEqual(first);
    expect(engine.hint()).toEqual(first);
    expect(engine.snapshot()).toEqual(first);
  });

  it("stops after the retry budget and retains both failed attempts", async () => {
    const engine = startPromptBuilder(1);
    const first = await engine.submit(missingSchema);
    expect(await engine.submit(validInput)).toEqual(first);
    engine.retry();

    const stopped = await engine.submit(missingSchema);
    expect(stopped.state.status).toBe("STOPPED");
    expect(stopped.evidence.map(({ attempt }) => attempt)).toEqual([1, 2]);
    expect(engine.retry()).toEqual(stopped);
    expect(await engine.submit(validInput)).toEqual(stopped);
  });

  it("treats malformed submission data as a failed attempt", async () => {
    const result = await startPromptBuilder().submit({ format: "invalid" });

    expect(result.state.status).toBe("FAILED");
    expect(result.evidence[0]).toMatchObject({ valid: false, errorCode: "INVALID_INPUT" });
  });

  it.each([
    ["an empty task", { goal: " \n\t", sources: [] }],
    ["a blank goal with sources", { goal: " \n\t" }],
    ["a goal with no sources", { sources: [] }],
    ["an unnamed source", { sources: [{ path: " ", content: "- 记录" }] }],
    ["a blank source", { sources: [{ path: "fixtures/notes.md", content: " \n\t" }] }],
  ] satisfies [string, Partial<PromptInput>][])("rejects %s", async (_label, overrides) => {
    const result = await startPromptBuilder().submit({ ...validInput, ...overrides });

    expect(result.state.status).toBe("FAILED");
    expect(result.evidence).toMatchObject([{ attempt: 1, valid: false, errorCode: "INVALID_INPUT" }]);
    expect(result.evidence[0].output).toBeUndefined();
  });
});

describe("generic exercise rules", () => {
  it("retains INVALID_OUTPUT evidence when a successful validator breaches the output schema", async () => {
    const engine = new ExerciseEngine<number>();
    engine.register({
      exerciseId: "positive-measurement",
      type: "measurement",
      inputSchema: { accepts: (value): value is number => typeof value === "number" },
      outputSchema: { accepts: (value): value is number => typeof value === "number" && value > 0 },
      initialState: { status: "READY" },
      validate: (input) => ({ valid: true, output: input, details: { measuredValue: input } }),
      evidence: (state) => state.attempts,
      hint: () => "Recheck the measurement.",
      maxRetries: 1,
      completionRule: () => true,
    });
    engine.start("positive-measurement");

    const rejected = await engine.submit(-1);
    expect(rejected.state.status).toBe("FAILED");
    expect(rejected.evidence).toEqual([{
      attempt: 1,
      valid: false,
      errorCode: "INVALID_OUTPUT",
      details: { measuredValue: -1 },
    }]);
    expect(engine.retry().evidence).toEqual(rejected.evidence);
  });

  it("requires the completion rule and ignores overlapping submissions", async () => {
    const engine = new ExerciseEngine<number>();
    engine.register({
      exerciseId: "measure",
      type: "measurement",
      inputSchema: { accepts: (value): value is string => typeof value === "string" },
      outputSchema: { accepts: (value): value is number => typeof value === "number" },
      initialState: { status: "READY" },
      validate: async (input) => ({ valid: true, output: Number(input) }),
      evidence: (state) => state.attempts,
      hint: () => "Recheck the measurement.",
      maxRetries: 1,
      completionRule: (state) => state.attempts.at(-1)?.output === 10,
    });
    expect(engine.start("measure").state.status).toBe("READY");
    const pending = engine.submit("8");
    const overlapping = await engine.submit("10");
    expect(overlapping.state.status).toBe("VALIDATING");

    const failed = await pending;
    expect(failed.state.status).toBe("FAILED");
    expect(failed.evidence.map(({ output }) => output)).toEqual([8]);
    engine.retry();
    expect((await engine.submit("10")).state.status).toBe("COMPLETED");
  });
});
