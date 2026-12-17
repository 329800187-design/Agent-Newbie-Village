import { AgentRuntime } from "./agent-runtime";
import { canonicalJson, computeArtifactHashes, sha256Json } from "./canonical";
import type { DetailedEvaluationReport } from "./eval";
import { EvaluationEngine } from "./eval";
import { DEFAULT_FIXTURES, hashFixtureSet } from "./fixtures";
import { MockProvider, validateProviderResult } from "./mock-provider";
import { PromptBuilder, REQUIRED_OUTPUT_FIELDS } from "./prompt-builder";
import { PythonRuntime, type PythonExecutionResult } from "./python-runtime";
import { ToolRegistry } from "./tool-registry";
import { WorkflowRuntime, type WorkflowGraph, type WorkflowResult } from "./workflow";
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
  workflow?: WorkflowResult;
  projectConfigHash?: string;
  inputFixtureHash?: string;
  projectRevision?: string;
  agentRunId?: string;
  workflowRunId?: string;
  evalRunId?: string;
  approvalReceiptId?: string;
  importVerificationId?: string;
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
  const projectConfigHash = await sha256Json({ goal: input.goal, outputSchema: input.outputSchema, constraints: input.constraints, format: input.format, providerVersion, projectId: "work-brief" });
  trace.push({ step: "project_identity", projectConfigHash, inputFixtureHash: fixtureHash, runId: input.runId ?? "work-brief-run-1" });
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
  return { projectId: "work-brief", status: "COMPLETED", trace, files: bundled.files, output, provider, projectConfigHash, inputFixtureHash: fixtureHash, evalRunId: (input.runId ?? "work-brief-run-1") + "-eval", artifactHash: bundled.artifactHash };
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

/** Additional system fixtures used by the guided project acceptance run. */
export const PYTHON_CLEANING_ADDITIONAL_FIXTURES = [
  "order_id,amount\nB-101, 7.50\nB-102,invalid\nB-101,9.00\nB-103, 2.25\n",
  "order_id,amount\nC-201, 3.00\nC-202, 4.25\nC-202, 5.00\nC-203,\n",
] as const;

export interface PythonCleaningExpected {
  cleaned: { order_id: string; amount: number }[];
  summary: { count: number; total: number; warning_count: number };
  warnings: Array<Record<string, unknown>>;
}

function parseCsvRows(inputCsv: string): Array<{ order_id: string; amount: string; row: number }> {
  const lines = inputCsv.replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
  const header = (lines.shift() ?? "").split(",").map(value => value.trim());
  if (header.length < 2 || header[0] !== "order_id" || header[1] !== "amount") return [];
  return lines.filter(line => line.trim().length > 0).map((line, index) => {
    const [order_id = "", amount = ""] = line.split(",");
    return { order_id, amount, row: index + 2 };
  });
}

export function calculatePythonCleaningReference(inputCsv: string): PythonCleaningExpected {
  const seen = new Set<string>();
  const cleaned: PythonCleaningExpected["cleaned"] = [];
  const warnings: PythonCleaningExpected["warnings"] = [];
  for (const row of parseCsvRows(inputCsv)) {
    const orderId = row.order_id.trim();
    const amountText = row.amount.trim();
    if (!orderId) { warnings.push({ row: row.row, code: "ORDER_ID_MISSING" }); continue; }
    if (seen.has(orderId)) { warnings.push({ row: row.row, code: "DUPLICATE_ORDER_ID", order_id: orderId }); continue; }
    const amount = Number(amountText);
    if (!amountText || !Number.isFinite(amount)) { warnings.push({ row: row.row, code: "AMOUNT_INVALID", value: amountText }); continue; }
    seen.add(orderId);
    cleaned.push({ order_id: orderId, amount });
  }
  return { cleaned, summary: { count: cleaned.length, total: Number(cleaned.reduce((sum, row) => sum + row.amount, 0).toFixed(2)), warning_count: warnings.length }, warnings };
}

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
  inputCsvs?: readonly string[];
  runId?: string;
}

export async function runPythonCleaningProject(runtime: PythonRuntime, options: PythonCleaningProjectOptions = {}): Promise<ProjectRun> {
  const source = options.source ?? PYTHON_CLEANING_SOURCE;
  const inputCsv = options.inputCsv ?? PYTHON_CLEANING_FIXTURE;
  const inputCsvs = options.inputCsvs?.length ? [...options.inputCsvs] : [inputCsv, ...PYTHON_CLEANING_ADDITIONAL_FIXTURES];
  const runId = options.runId ?? "python-cleaning-run-1";
  const inputFixtureHash = await sha256Json({ inputCsvs });
  const projectConfigHash = await sha256Json({ source, inputFixtureHash, projectId: "python-cleaning" });
  const trace: Record<string, unknown>[] = [{ step: "input_csv_set", runId, inputFixtureHash, projectConfigHash, fixtureCount: inputCsvs.length }];
  const fixtureRuns: Array<{ fixtureIndex: number; inputCsv: string; expected: PythonCleaningExpected; parsed: PythonCleaningExpected; python: PythonExecutionResult; checks: Record<string, boolean> }> = [];
  for (const [index, fixture] of inputCsvs.entries()) {
    const expected = calculatePythonCleaningReference(fixture);
    trace.push({ step: "input_csv", fixtureIndex: index + 1, rows: fixture.trim().split("\n").length - 1 });
    const python = await runtime.execute({ code: source, input: { csv: fixture }, timeoutMs: 10_000 });
    trace.push({ step: "python_execute", fixtureIndex: index + 1, mode: python.mode, status: python.status, stdout: python.stdout, stderr: python.stderr, workerTrace: python.trace });
    if (python.status !== "ok") return { ...failureRun("python-cleaning", "PYTHON_EXECUTION_FAILED", `第 ${index + 1} 份 CSV 执行失败：${python.stderr || "Python 程序执行失败。"}`, trace), python };
    let parsed: PythonCleaningExpected;
    try {
      parsed = JSON.parse(python.stdout.trim()) as PythonCleaningExpected;
    } catch {
      return { ...failureRun("python-cleaning", "PYTHON_OUTPUT_INVALID", `第 ${index + 1} 份 CSV 的程序输出不是可解析的 JSON。`, trace), python };
    }
    const checks = {
      cleanedMatchesReference: canonicalJson(parsed.cleaned) === canonicalJson(expected.cleaned),
      summaryMatchesReference: canonicalJson(parsed.summary) === canonicalJson(expected.summary),
      warningsMatchReference: canonicalJson(parsed.warnings) === canonicalJson(expected.warnings),
    };
    const valid = Object.values(checks).every(Boolean);
    trace.push({ step: "validate_against_independent_reference", fixtureIndex: index + 1, status: valid ? "ok" : "failed", checks, expected, actual: parsed });
    fixtureRuns.push({ fixtureIndex: index + 1, inputCsv: fixture, expected, parsed, python, checks });
    if (!valid) return { ...failureRun("python-cleaning", "PYTHON_REFERENCE_MISMATCH", `第 ${index + 1} 份 CSV 的输出与独立参考计算不一致。`, trace), python, output: parsed };
  }
  const first = fixtureRuns[0];
  if (!first) return { ...failureRun("python-cleaning", "PYTHON_FIXTURES_MISSING", "至少需要一份 CSV Fixture。", trace) };
  const checks = fixtureRuns.map(run => run.checks);
  const evalReport = { projectId: "python-cleaning", inputFixtureHash, fixtureCount: fixtureRuns.length, fixtures: fixtureRuns.map(run => ({ fixtureIndex: run.fixtureIndex, checks: run.checks, stdout: run.python.stdout })), independentReference: "calculatePythonCleaningReference" };
  const files: Record<string, string> = {
    "main.py": source,
    "input.csv": first.inputCsv,
    "cleaned.csv": csvFromRows(first.parsed.cleaned),
    "summary.json": JSON.stringify(first.parsed.summary, null, 2),
    ...Object.fromEntries(fixtureRuns.flatMap(run => [
      [`runs/fixture-${run.fixtureIndex}/input.csv`, run.inputCsv],
      [`runs/fixture-${run.fixtureIndex}/cleaned.csv`, csvFromRows(run.parsed.cleaned)],
      [`runs/fixture-${run.fixtureIndex}/summary.json`, JSON.stringify(run.parsed.summary, null, 2)],
      [`runs/fixture-${run.fixtureIndex}/warnings.json`, JSON.stringify(run.parsed.warnings, null, 2)],
    ])),
    "execution-trace.json": JSON.stringify(trace, null, 2),
    "eval-report.json": JSON.stringify(evalReport, null, 2),
    "README.md": "# Python 数据处理工具\n\n使用本地 Pyodide 执行 main.py，依次清理三份不同 CSV，保留警告并导出统计结果。\n",
  };
  const bundled = await withArtifactManifest("python-cleaning", files);
  return { projectId: "python-cleaning", status: "COMPLETED", trace, files: bundled.files, output: first.parsed, python: first.python, projectConfigHash, inputFixtureHash, evalRunId: runId + "-eval", artifactHash: bundled.artifactHash };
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
  const task = options.task?.trim() || `检索主题 ${options.topic || LOCAL_AGENT_FIXTURE.topic} 并输出 decision`;
  const fixture = { ...LOCAL_AGENT_FIXTURE, ...(options.topic ? { topic: options.topic } : {}), task };
  const registry = new ToolRegistry({ support_request: fixture });
  const runtime = new AgentRuntime(registry);
  const allowedTools = options.allowedTools ? [...options.allowedTools] : [...LOCAL_AGENT_ALLOWED_TOOLS];
  const config: AgentConfig = { allowedTools, maxSteps: 8 };
  const initial = await runtime.run(config, { fixture: "support_request", fields: ["topic", "priority"], task, context: { topic: fixture.topic }, artifactName: "decision.json" });
  trace.push({ step: "initial_run", status: initial.status, stoppedReason: initial.stoppedReason, trace: initial.trace });
  if (initial.status !== "awaiting_approval") {
    return failureRun("local-agent", "APPROVAL_GATE_NOT_REACHED", "写入工具必须先停在显式审批门。", trace);
  }
  const repaired = await runtime.resume(initial.state, { approval: { type: "approved", toolId: "write_artifact" } });
  trace.push({ step: "resume_after_approval", status: repaired.status, stoppedReason: repaired.stoppedReason, trace: repaired.trace });
  const workflowRunId = (options.runId ?? "local-agent-run-1") + "-workflow";
  const workflowGraph = { start: "start", nodes: [
    { id: "start", type: "start", next: "read" },
    { id: "read", type: "tool", toolId: "read_fixture", args: { fixture: "support_request" }, next: "out" },
    { id: "out", type: "output" },
  ] } satisfies WorkflowGraph;
  const workflow = await new WorkflowRuntime(registry).run(workflowGraph, { fixture: "support_request" }, { allowedTools });
  trace.push({ step: "linked_workflow", runId: workflowRunId, status: workflow.status, trace: workflow.trace });
  if (workflow.status !== "completed" || canonicalJson(workflow.output) !== canonicalJson(fixture)) {
    return { ...failureRun("local-agent", "WORKFLOW_LINKAGE_FAILED", "Workflow 没有使用同一份项目资料完成读取。", trace), agent: repaired, workflow };
  }
  const inputFixtureHash = await sha256Json(fixture);
  const projectConfigHash = await sha256Json({ fixture, task, allowedTools, workflowGraph });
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
    "project-config.json": JSON.stringify({ projectConfigHash, inputFixtureHash, task, allowedTools, workflowGraph }, null, 2),
    "tools.json": JSON.stringify(registry.list(), null, 2),
    "knowledge-base.json": JSON.stringify({ sources: ["support_request"], records: [fixture] }, null, 2),
    "workflow.json": JSON.stringify({ steps: ["read_fixture", "extract_fields", "approval_gate", "write_artifact", "evaluate_trace"] }, null, 2),
    "workflow-trace.json": JSON.stringify({ runId: workflowRunId, status: workflow.status, trace: workflow.trace, output: workflow.output }, null, 2),
    "execution-trace.json": JSON.stringify(trace, null, 2),
    "eval-report.json": JSON.stringify(evaluation, null, 2),
    "final-report.md": "# 工具型知识助手 Agent\n\nAgent 在本地虚构资料上完成检索、字段提取、审批后写入和轨迹评估。\n",
  };
  const bundled = await withArtifactManifest("local-agent", files);
  return { projectId: "local-agent", status: "COMPLETED", trace, files: bundled.files, output: repaired.output, evaluation, agent: repaired, workflow, projectConfigHash, inputFixtureHash, agentRunId: options.runId ?? "local-agent-run-1", workflowRunId, evalRunId: (options.runId ?? "local-agent-run-1") + "-eval", approvalReceiptId: (options.runId ?? "local-agent-run-1") + "-approval", artifactHash: bundled.artifactHash };
}
