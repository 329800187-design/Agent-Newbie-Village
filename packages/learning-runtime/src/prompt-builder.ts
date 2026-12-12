import { sha256Json } from "./canonical";
import type { BuiltPrompt, PromptInput, PromptRequest } from "./types";

export const REQUIRED_OUTPUT_FIELDS = ["summary", "facts", "unknowns", "next_steps"] as const;

function normalizeInput(input: PromptInput): PromptInput {
  return {
    goal: input.goal.trim(),
    sources: [...input.sources]
      .map((source) => ({ path: source.path.trim(), content: source.content }))
      .sort((left, right) => left.path.localeCompare(right.path)),
    outputSchema: [...input.outputSchema].map((field) => field.trim()).filter(Boolean),
    constraints: [...input.constraints].map((constraint) => constraint.trim()).filter(Boolean),
    format: input.format,
  };
}

export class PromptBuilder {
  static async build(input: PromptInput, fixtureHash: string, providerVersion: string): Promise<BuiltPrompt> {
    const normalized = normalizeInput(input);
    const request: PromptRequest = {
      goal: normalized.goal,
      sources: normalized.sources,
      output_schema: normalized.outputSchema,
      constraints: normalized.constraints,
      format: normalized.format,
      fixtureHash,
      providerVersion,
    };
    const readablePrompt = [
      "# 工作资料整理与结构化简报 Prompt",
      `目标：${normalized.goal}`,
      `输入资料：${normalized.sources.map((source) => source.path).join("、") || "（未提供）"}`,
      `输出结构：${normalized.outputSchema.join("、") || "（缺失）"}`,
      `限制：${normalized.constraints.join("；") || "（未设置）"}`,
      `格式：${normalized.format}`,
      "验收：只使用 fixture 事实，标出未知项，并保留来源和执行 trace。",
    ].join("\n");
    return { readablePrompt, request, requestHash: await sha256Json(request) };
  }
}
