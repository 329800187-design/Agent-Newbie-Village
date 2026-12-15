import { sha256Json } from "./canonical";
import { REQUIRED_OUTPUT_FIELDS } from "./prompt-builder";
import type { PromptRequest, ProviderResult, SemanticOutput } from "./types";

function makeRunId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `run-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function extractFacts(request: PromptRequest): string[] {
  const lines = request.sources.flatMap((source) => source.content.split("\n").map((line) => line.trim()));
  const facts = lines.filter((line) => line.startsWith("-")).map((line) => line.slice(1).trim());
  return facts.length > 0 ? facts.slice(0, 8) : ["fixture 未提供可提取事实"];
}

export class MockProvider {
  constructor(public readonly providerVersion: string) {}

  async run(request: PromptRequest, suppliedRunId?: string): Promise<ProviderResult> {
    const runId = suppliedRunId ?? makeRunId();
    const requestHash = await sha256Json(request);
    const missing = REQUIRED_OUTPUT_FIELDS.filter((field) => !request.output_schema?.includes(field));
    if (!request.output_schema || request.output_schema.length === 0) {
      const semanticOutputHash = await sha256Json({ status: "contract_error", errorCode: "OUTPUT_SCHEMA_MISSING", missing: ["output_schema"] });
      return { status: "contract_error", errorCode: "OUTPUT_SCHEMA_MISSING", missing: ["output_schema"], runId, providerVersion: this.providerVersion, requestHash, semanticOutputHash };
    }
    if (missing.length > 0) {
      const semanticOutputHash = await sha256Json({ status: "contract_error", errorCode: "OUTPUT_SCHEMA_INCOMPLETE", missing });
      return { status: "contract_error", errorCode: "OUTPUT_SCHEMA_INCOMPLETE", missing, runId, providerVersion: this.providerVersion, requestHash, semanticOutputHash };
    }
    const facts = extractFacts(request);
    const sourceSignalsUnknown = request.sources.some((source) => /未知|待确认|风险|冲突/u.test(source.content));
    const unknowns = request.constraints.some((constraint) => constraint.includes("未知")) && sourceSignalsUnknown
      ? ["有一项反馈来源仍需人工确认"]
      : [];
    const output: SemanticOutput = {
      outputFormat: request.format,
      summary: `${request.goal}（${request.format === "table" ? "表格" : "简报"}）`,
      facts,
      unknowns,
      next_steps: ["核对每条事实的来源", "确认未知项后再对外使用"],
      sourcePaths: request.sources.map((source) => source.path),
      constraintsApplied: [...request.constraints],
      schemaFields: [...request.output_schema],
    };
    if (request.format === "table") {
      output.table = [
        { field: "summary", value: output.summary },
        { field: "facts", value: output.facts.join("；") },
        { field: "unknowns", value: output.unknowns.join("；") || "无" },
        { field: "next_steps", value: output.next_steps.join("；") },
      ];
    }
    const semanticOutputHash = await sha256Json({ status: "ok", output });
    return { status: "ok", runId, providerVersion: this.providerVersion, requestHash, semanticOutputHash, output };
  }
}

export function validateProviderResult(result: ProviderResult) {
  const checks = {
    providerReturnedSuccess: result.status === "ok",
    hasSummary: Boolean(result.output?.summary),
    hasFacts: Boolean(result.output?.facts?.length),
    hasUnknowns: Array.isArray(result.output?.unknowns),
    hasNextSteps: Boolean(result.output?.next_steps?.length),
  };
  return {
    valid: Object.values(checks).every(Boolean),
    checks,
    errorCode: result.errorCode,
  };
}
