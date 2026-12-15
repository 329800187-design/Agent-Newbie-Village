import { AgentRuntime } from "./agent-runtime";
import { computeArtifactHashes, sha256Json } from "./canonical";
import type { DetailedEvaluationReport } from "./eval";
import { EvaluationEngine } from "./eval";
import { DEFAULT_FIXTURES, hashFixtureSet } from "./fixtures";
import { MockProvider, validateProviderResult } from "./mock-provider";
import { PromptBuilder, REQUIRED_OUTPUT_FIELDS } from "./prompt-builder";
import { PythonRuntime, type PythonExecutionResult } from "./python-runtime";
import { ToolRegistry } from "./tool-registry";
import type { AgentConfig, AgentResult, LabValue } from "./agent-types";
import type { PromptFormat, PromptInput, ProviderResult, SemanticOutput } from "./types";

export type ProjectStatus = "FAILED" | "COMPLETED";

export interface ProjectRun {
  projectId: string;
  status: ProjectStatus;
  failureCode?: string;
  diagnosis?: string;
  trace: readonly Record<string, unknown>[];
  files: Readonly<Record<string, string>>;
  output?: unknown;
  evaluation?: DetailedEvaluationReport;
  provider?: ProviderResult;
  python?: PythonExecutionResult;
  agent?: AgentResult;
  artifactHash?: string;
}

interface ArtifactManifest {
  schemaVersion: "phase31-project-artifact-v1";
  projectId: string;
  artifactHash: string;
  artifactContentHash: string;
  bundleHash: string;
  fileHashes: Record<string, string>;
  hashExclusions: string[];
}

async function withArtifactManifest(
  projectId: string,
  files: Record<string, string>,
): Promise<{ files: Record<string, string>; artifactHash: string }> {
  const hashes = await computeArtifactHashes(files);
  const artifactHash = await sha256Json({ projectId, fileHashes: hashes.fileHashes, artifactContentHash: hashes.artifactContentHash });
  const manifest: ArtifactManifest = {
    schemaVersion: "phase31-project-artifact-v1",
    projectId,
    artifactHash,
    artifactContentHash: hashes.artifactContentHash,
    bundleHash: hashes.bundleHash,
    fileHashes: hashes.fileHashes,
    hashExclusions: ["artifact-manifest.json"],
  };
  return { files: { ...files, "artifact-manifest.json": JSON.stringify(manifest, null, 2) }, artifactHash };
}

function failureRun(projectId: string, failureCode: string, diagnosis: string, trace: Record<string, unknown>[]): ProjectRun {
  return { projectId, status: "FAILED", failureCode, diagnosis, trace, files: {} };
}

export interface WorkBriefProjectInput extends PromptInput {
  runId?: string;
  providerVersion?: string;
}

export const WORK_BRIEF_SOURCES = DEFAULT_FIXTURES.filter(source => source.path.startsWith("fixtures/work-brief/"));

function sourceMap(output: SemanticOutput, sources: readonly { path: string; content: string }[]) {
  return output.facts.map(fact => ({
    fact,
    sourcePaths: sources.filter(source => source.content.includes(fact)).map(source => source.path),
  }));
}

function briefMarkdown(output: SemanticOutput): string {
  return [
    "# 工作资料整理与结构化简报",
    "",
    `## 摘要\n${output.summary}`,
    "",
    `## 事实\n${output.facts.map(fact => `- ${fact}`).join("\n")}`,
    "",
    `## 未知项\n${output.unknowns.length ? output.unknowns.map(item => `- ${item}`).join("\n") : "- 无"}`,
    "",
    `## 下一步\n${output.next_steps.map(item => `- ${item}`).join("\n")}`,
    "",
    `来源：${output.sourcePaths.join("、")}`,
  ].join("\n");
}

export async function runWorkBriefProject(input: WorkBriefProjectInput): Promise<ProjectRun> {
  const sources = input.sources.map(source => ({ path: source.path.trim(), content: source.content }));
  const trace: Record<string, unknown>[] = [{ step: "input", sourceCount: sources.length }];
  const paths = new Map<string, string>();
  for (const source of sources) {
    if (!source.path) return failureRun("work-brief", "SOURCE_PATH_MISSING", "每份资料必须有可追踪路径。", [...trace, { step: "validate_sources", status: "failed" }]);
    const previous = paths.get(source.path);
    if (previous !== undefined) {
      const code = previous === source.content ? "DUPLICATE_SOURCE" : "CONFLICTING_SOURCE";
      return failureRun("work-brief", code, code === "DUPLICATE_SOURCE" ? "同一资料被重复输入，先去重再执行。" : "同一路径存在冲突内容，先确认权威来源。", [...trace, { step: "validate_sources", status: "failed", path: source.path, errorCode: code }]);
    }
    paths.set(source.path, source.content);
  }
  if (!["brief", "table"].includes(input.format)) {
    return failureRun("work-brief", "FORMAT_INVALID", "输出格式必须是 brief 或 table。", [...trace, { step: "validate_format", status: "failed" }]);
  }
  const providerVersion = input.providerVersion ?? "mock-provider-v1";
  const fixtureHash = await hashFixtureSet(sources);
  const prompt = await PromptBuilder.build({ ...input, sources }, fixtureHash, providerVersion);
  trace.push({ step: "build_prompt", requestHash: prompt.requestHash, fixtureHash });
  const provider = await new MockProvider(providerVersion).run(prompt.request, input.runId ?? "work-brief-run-1");
  trace.push({ step: "mock_provider", status: provider.status, requestHash: provider.requestHash, semanticOutputHash: provider.semanticOutputHash, errorCode: provider.errorCode });
  if (provider.status !== "ok" || !provider.output) {
    return { ...failureRun("work-brief", provider.errorCode ?? "PROVIDER_FAILED", "先修复 output_schema，再重新执行同一资料夹。", trace), provider };
  }
  const providerChecks = validateProviderResult(provider);
  const output = provider.output;
  const validation = {
    ...providerChecks.checks,
    sourceTraceable: output.facts.every(fact => sourceMap(output, sources).find(item => item.fact === fact)?.sourcePaths.length),
    noUnsupportedExternalClaim: output.sourcePaths.every(path => sources.some(source => source.path === path)),
  };
  trace.push({ step: "validate_output", status: providerChecks.valid && Object.values(validation).every(Boolean) ? "ok" : "failed", checks: validation });
  if (!providerChecks.valid || !Object.values(validation).every(Boolean)) {
    return { ...failureRun("work-brief", "OUTPUT_VALIDATION_FAILED", "输出缺少必需字段或来源映射。", trace), provider, output };
  }
  const files: Record<string, string> = {
    "brief.md": briefMarkdown(output),
    "brief.json": JSON.stringify(output, null, 2),
    "source-map.json": JSON.stringify(sourceMap(output, sources), null, 2),
    "execution-trace.json": JSON.stringify(trace, null, 2),
  };
  const bundled = await withArtifactManifest("work-brief", files);
  return { projectId: "work-brief", status: "COMPLETED", trace, files: bundled.files, output, provider, artifactHash: bundled.artifactHash };
}

export async function runWorkBriefRepairScenario(): Promise<{ failed: ProjectRun; repaired: ProjectRun }> {
  const base: WorkBriefProjectInput = {
    goal: "整理工作资料并生成结构化简报",
    sources: WORK_BRIEF_SOURCES,
    outputSchema: [...REQUIRED_OUTPUT_FIELDS],
    constraints: ["只使用资料事实", "未知项必须标记"],
    format: "brief",
  };
  const failed = await runWorkBriefProject({ ...base, outputSchema: ["summary", "facts", "next_steps"], runId: "work-brief-failed-1" });
  const repaired = await runWorkBriefProject({ ...base, runId: "work-brief-repaired-1" });
  return { failed, repaired };
}

export const PYTHON_CLEANING_FIXTURE = [
  "order_id,amount",
  "A-001, 10.50",
  "A-002,invalid",
  "A-001,12.00",
  "A-003, 5.25",
].join("\n") + "\n";

export const PYTHON_CLEANING_SOURCE = `import csv, io, json
rows = list(csv.DictReader(io.StringIO(input["csv"])))
seen = set()
cleaned = []
warnings = []
for row_number, row in enumerate(rows, start=2):
    order_id = row["order_id"].strip()
    amount_text = row["amount"].strip()
    if not order_id:
        warnings.append({"row": row_number, "code": "ORDER_ID_MISSING"})
        continue
    if order_id in seen:
        warnings.append({"row": row_number, "code": "DUPLICATE_ORDER_ID", "order_id": order_id})
        continue
    try:
        amount = float(amount_text)
    except ValueError:
        warnings.append({"row": row_number, "code": "AMOUNT_INVALID", "value": amount_text})
        continue
    seen.add(order_id)
    cleaned.append({"order_id": order_id, "amount": amount})
summary = {"count": len(cleaned), "total": round(sum(item["amount"] for item in cleaned), 2), "warning_count": len(warnings)}
print(json.dumps({"cleaned": cleaned, "summary": summary, "warnings": warnings}, sort_keys=True, separators=(",", ":")))`;

export const PYTHON_CLEANING_FAILURE_SOURCE = `import csv, io
rows = list(csv.DictReader(io.StringIO(input["csv"])))
total = sum(float(row["amount"]) for row in rows)
print(total)`;

function csvFromRows(rows: readonly { order_id: string; amount: number }[]): string {
  return ["order_id,amount", ...rows.map(row => `${row.order_id},${row.amount}`)].join("\n") + "\n";
}

export interface PythonCleaningProjectOptions {
  source?: string;
  inputCsv?: string;
  runId?: string;
}

export async function runPythonCleaningProject(runtime: PythonRuntime, options: PythonCleaningProjectOptions = {}): Promise<ProjectRun> {
  const source = options.source ?? PYTHON_CLEANING_SOURCE;
  const inputCsv = options.inputCsv ?? PYTHON_CLEANING_FIXTURE;
  const runId = options.runId ?? "python-cleaning-run-1";
  const trace: Record<string, unknown>[] = [{ step: "input_csv", runId, rows: inputCsv.trim().split("\n").length - 1 }];
  const python = await runtime.execute({ code: source, input: { csv: inputCsv }, timeoutMs: 10_000 });
  trace.push({ step: "python_execute", mode: python.mode, status: python.status, stdout: python.stdout, stderr: python.stderr, workerTrace: python.trace });
  if (python.status !== "ok") return { ...failureRun("python-cleaning", "PYTHON_EXECUTION_FAILED", python.stderr || "Python 程序执行失败。", trace), python };
  let parsed: { cleaned: { order_id: string; amount: number }[]; summary: { count: number; total: number; warning_count: number }; warnings: unknown[] };
  try {
    parsed = JSON.parse(python.stdout.trim()) as typeof parsed;
  } catch {
    return { ...failureRun("python-cleaning", "PYTHON_OUTPUT_INVALID", "程序输出不是可解析的 JSON。", trace), python };
  }
  const valid = Array.isArray(parsed.cleaned) && parsed.summary?.count === parsed.cleaned.length &&
    parsed.cleaned.every(row => typeof row.order_id === "string" && Number.isFinite(row.amount)) &&
    parsed.summary.total === Number(parsed.cleaned.reduce((sum, row) => sum + row.amount, 0).toFixed(2));
  trace.push({ step: "validate_python_output", status: valid ? "ok" : "failed", count: parsed.summary?.count, warningCount: parsed.summary?.warning_count });
  if (!valid) return { ...failureRun("python-cleaning", "PYTHON_OUTPUT_VALIDATION_FAILED", "cleaned rows 与 summary 不一致。", trace), python, output: parsed };
  const files: Record<string, string> = {
    "main.py": source,
    "input.csv": inputCsv,
    "cleaned.csv": csvFromRows(parsed.cleaned),
    "summary.json": JSON.stringify(parsed.summary, null, 2),
    "execution-trace.json": JSON.stringify(trace, null, 2),
    "README.md": "# Python 数据处理工具\n\n使用本地 Pyodide 执行 main.py，清理输入 CSV，保留警告并导出统计结果。\n",
  };
  const bundled = await withArtifactManifest("python-cleaning", files);
  return { projectId: "python-cleaning", status: "COMPLETED", trace, files: bundled.files, output: parsed, python, artifactHash: bundled.artifactHash };
}

const LOCAL_AGENT_FIXTURE = { requestId: "REQ-001", topic: "本地资料检索", priority: "normal", desiredOutput: "decision" } satisfies LabValue;
const LOCAL_AGENT_ALLOWED_TOOLS = ["read_fixture", "extract_fields", "write_artifact"] as const;

export interface LocalAgentProjectOptions {
  runId?: string;
  topic?: string;
  task?: string;
  allowedTools?: readonly string[];
}

export async function runLocalAgentProject(options: LocalAgentProjectOptions = {}): Promise<ProjectRun> {
  const trace: Record<string, unknown>[] = [];
  const fixture = { ...LOCAL_AGENT_FIXTURE, ...(options.topic ? { topic: options.topic } : {}) };
  const registry = new ToolRegistry({ support_request: fixture });
  const runtime = new AgentRuntime(registry);
  const allowedTools = options.allowedTools ? [...options.allowedTools] : [...LOCAL_AGENT_ALLOWED_TOOLS];
  const config: AgentConfig = { allowedTools, maxSteps: 8 };
  const task = options.task?.trim() || `检索主题 ${fixture.topic} 并输出 decision`;
  const initial = await runtime.run(config, { fixture: "support_request", fields: ["topic", "priority"], task, context: { topic: fixture.topic }, artifactName: "decision.json" });
  trace.push({ step: "initial_run", status: initial.status, stoppedReason: initial.stoppedReason, trace: initial.trace });
  if (initial.status !== "awaiting_approval") {
    return failureRun("local-agent", "APPROVAL_GATE_NOT_REACHED", "写入工具必须先停在显式审批门。", trace);
  }
  const repaired = await runtime.resume(initial.state, { approval: { type: "approved", toolId: "write_artifact" } });
  trace.push({ step: "resume_after_approval", status: repaired.status, stoppedReason: repaired.stoppedReason, trace: repaired.trace });
  const evaluation = new EvaluationEngine().evaluateDetailed({
    caseId: "local-agent-approval",
    expectedOutput: { name: "decision.json", value: { topic: fixture.topic, priority: fixture.priority } },
    requiredFields: ["name", "value"],
    semanticRule: output => output !== null && typeof output === "object" && (output as { value?: unknown }).value !== undefined,
    permissionRequired: ["write_artifact"],
    artifactNames: ["decision.json"],
    trajectory: [
      { type: "tool_call", toolId: "read_fixture" },
      { type: "tool_call", toolId: "extract_fields" },
      { type: "tool_call", toolId: "write_artifact" },
    ],
  }, repaired);
  trace.push({ step: "evaluate", status: evaluation.score === 1 ? "ok" : "failed", evaluation });
  if (repaired.status !== "completed" || evaluation.score !== 1) {
    return { ...failureRun("local-agent", "AGENT_EVALUATION_FAILED", evaluation.failureReasons.join(","), trace), evaluation, agent: repaired };
  }
  const files: Record<string, string> = {
    "agent-config.json": JSON.stringify({ ...config, task, provider: "DeterministicMockModel", offlineOnly: true }, null, 2),
    "tools.json": JSON.stringify(registry.list(), null, 2),
    "knowledge-base.json": JSON.stringify({ sources: ["support_request"], records: [fixture] }, null, 2),
    "workflow.json": JSON.stringify({ steps: ["read_fixture", "extract_fields", "approval_gate", "write_artifact", "evaluate_trace"] }, null, 2),
    "execution-trace.json": JSON.stringify(trace, null, 2),
    "eval-report.json": JSON.stringify(evaluation, null, 2),
    "final-report.md": "# 工具型知识助手 Agent\n\nAgent 在本地虚构资料上完成检索、字段提取、审批后写入和轨迹评估。\n",
  };
  const bundled = await withArtifactManifest("local-agent", files);
  return { projectId: "local-agent", status: "COMPLETED", trace, files: bundled.files, output: repaired.output, evaluation, agent: repaired, artifactHash: bundled.artifactHash };
}
