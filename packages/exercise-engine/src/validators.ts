import { hashFixtureSet } from "../../learning-runtime/src/fixtures";
import { MockProvider, validateProviderResult } from "../../learning-runtime/src/mock-provider";
import { PromptBuilder } from "../../learning-runtime/src/prompt-builder";
import type { PromptInput, SemanticOutput } from "../../learning-runtime/src/types";
import type { ExerciseDefinition } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && [...value].every((entry) => typeof entry === "string");
}

function isNonblankText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPromptInput(value: unknown): value is PromptInput {
  return isRecord(value)
    && isNonblankText(value.goal)
    && (value.format === "brief" || value.format === "table")
    && isStringList(value.outputSchema)
    && isStringList(value.constraints)
    && Array.isArray(value.sources)
    && value.sources.length > 0
    && [...value.sources].every((source) =>
      isRecord(source) && isNonblankText(source.path) && isNonblankText(source.content)
    );
}

function isSemanticOutput(value: unknown): value is SemanticOutput {
  if (!isRecord(value) || (value.outputFormat !== "brief" && value.outputFormat !== "table")) return false;
  const hasTable = Array.isArray(value.table) && [...value.table].every((row) =>
    isRecord(row) && typeof row.field === "string" && typeof row.value === "string"
  );
  return typeof value.summary === "string"
    && [value.facts, value.unknowns, value.next_steps, value.sourcePaths, value.constraintsApplied, value.schemaFields]
      .every(isStringList)
    && (value.outputFormat === "table" ? hasTable : value.table === undefined);
}

const provider = new MockProvider("mock-provider-v1");

export const PROMPT_BUILDER_EXERCISE: ExerciseDefinition<PromptInput, SemanticOutput> = {
  exerciseId: "prompt-builder",
  type: "prompt-builder",
  inputSchema: { accepts: isPromptInput },
  outputSchema: { accepts: isSemanticOutput },
  initialState: { status: "READY" },
  async validate(input) {
    const fixtureHash = await hashFixtureSet(input.sources);
    const built = await PromptBuilder.build(input, fixtureHash, provider.providerVersion);
    const result = await provider.run(built.request, "prompt-builder-exercise");
    const validation = validateProviderResult(result);
    return {
      valid: validation.valid,
      errorCode: validation.errorCode,
      output: result.output,
      details: {
        mode: "SIMULATION",
        providerVersion: result.providerVersion,
        readablePrompt: built.readablePrompt,
        requestHash: result.requestHash,
        semanticOutputHash: result.semanticOutputHash,
        checks: validation.checks,
      },
    };
  },
  evidence: (state) => state.attempts,
  hint(state) {
    const errorCode = state.attempts.at(-1)?.errorCode;
    if (errorCode === "OUTPUT_SCHEMA_MISSING" || errorCode === "OUTPUT_SCHEMA_INCOMPLETE") {
      return "对照资料中的输出模板，检查结构约定是否齐全。";
    }
    return "先确认目标、资料和输出要求，再检查展示格式。";
  },
  maxRetries: 2,
  completionRule: (state) => state.attempts.at(-1)?.valid === true,
};
