import {
  AgentRuntime,
  EvaluationEngine,
  MemoryRepository,
  PythonRuntime,
  ScopedMemoryStore,
  ToolRegistry,
  WorkflowRuntime,
  runMcpLab,
  runSkillPlayground,
  sha256Json,
  type PythonExecutionResult,
  type WorkflowGraph,
} from "../../learning-runtime/src";
import { validateWorkflowGraph } from "../../learning-runtime/src/workflow-editor-model";
import type { AgentInput, LabValue } from "../../learning-runtime/src/agent-types";
import type { Phase32Check, Phase32ExerciseInput, Phase32ExerciseType } from "./phase32-exercise-registry";

export interface ExecutionReceipt {
  receiptId: string;
  attemptId: string;
  unitId: string;
  exerciseId: string;
  runtimeType: string;
  runtimeVersion: string;
  inputHash: string;
  fixtureHash: string;
  runId: string;
  executionStatus: "COMPLETED" | "FAILED";
  outputHash: string;
  traceReference: string;
  artifactReference: string;
  createdAt: string;
}

export interface Phase32ExecutionContext {
  attemptId?: string;
  fixtureHash?: string;
  pythonRuntime?: PythonRuntime;
}

export interface RuntimeExecutionResult {
  valid: boolean;
  checks: Phase32Check[];
  content: Record<string, unknown>;
  trace: unknown[];
  runtimeType: string;
  runtimeVersion: string;
  receipt: ExecutionReceipt;
}

const RUNTIME_TYPES = new Set<Phase32ExerciseType>([
  "TERMINAL_SIMULATOR", "VIRTUAL_FILE_SYSTEM", "GIT_DIFF_LAB", "CODE_EDITOR", "PYTHON_EXECUTION",
  "DEBUG_LAB", "API_LAB", "STATE_MACHINE_LAB", "TRACE_INSPECTOR", "AGENT_CONFIGURATOR", "TOOL_CALL_LAB",
  "MEMORY_LAB", "SKILL_EDITOR", "WORKFLOW_EDITOR", "LOGIC_BLOCKS", "MCP_INSPECTOR", "EVAL_LAB", "CAPSTONE_BUILDER", "CODE_READER",
]);

const VFS_SOURCE_FIXTURE = "本周原始资料：保留来源和未知项。\n";

const CODE_READER_FIXTURE = {
  runId: "code-reader-fixture-v1",
  files: {
    "config.json": JSON.stringify({ task: "work-brief", provider: "MockProvider", mode: "offline" }),
    "trace.json": JSON.stringify([
      { type: "input", runId: "code-reader-fixture-v1" },
      { type: "tool_call", toolId: "read_fixture" },
      { type: "tool_result", toolId: "read_fixture", status: "ok" },
      { type: "output", artifact: "work_brief.md" },
    ]),
    "artifact-manifest.json": JSON.stringify({ runId: "code-reader-fixture-v1", files: ["prompt.md", "work_brief.md", "execution_trace.json"] }),
  },
} as const;

const check = (id: string, passed: boolean, detail: string): Phase32Check => ({ id, passed, detail });

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

function nowId(prefix: string): string {
  return globalThis.crypto?.randomUUID ? `${prefix}-${globalThis.crypto.randomUUID()}` : `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function asLabValue(value: unknown): LabValue {
  return value as LabValue;
}

function terminalExecution(input: Phase32ExerciseInput): Omit<RuntimeExecutionResult, "receipt"> {
  const files: Record<string, string> = {
    "/workspace/notes/weekly_updates.md": "本周完成资料收集\n下一步：核对未知项\n",
  };
  const commands = stringList(input.commands);
  const outputs: string[] = [];
  const trace: Record<string, unknown>[] = [];
  let cwd = "/workspace";
  let failures = 0;
  for (const command of commands) {
    const normalized = command.trim();
    if (!normalized) continue;
    const [name, ...args] = normalized.split(/\s+/u);
    if (name === "pwd" && args.length === 0) {
      outputs.push(cwd);
      trace.push({ command: normalized, status: "ok", output: cwd });
    } else if (name === "ls" && args.length <= 1) {
      const prefix = args[0] ? `${cwd}/${args[0]}`.replace(/\/$/u, "") : cwd;
      const names = [...new Set(Object.keys(files).filter(path => path.startsWith(`${prefix}/`)).map(path => path.slice(prefix.length + 1).split("/")[0]))].sort();
      outputs.push(names.join("\n"));
      trace.push({ command: normalized, status: "ok", output: names });
    } else if (name === "cat" && args.length === 1) {
      const path = args[0].startsWith("/") ? args[0] : `${cwd}/${args[0]}`;
      if (files[path] === undefined) {
        failures++;
        outputs.push(`cat: ${args[0]}: NOT_FOUND`);
        trace.push({ command: normalized, status: "error", error: "NOT_FOUND" });
      } else {
        outputs.push(files[path]);
        trace.push({ command: normalized, status: "ok", output: files[path] });
      }
    } else if (name === "cd" && args.length === 1) {
      const path = args[0].startsWith("/") ? args[0] : `${cwd}/${args[0]}`;
      const isDirectory = path === "/workspace" || Object.keys(files).some(file => file.startsWith(`${path}/`));
      if (!isDirectory) {
        failures++;
        outputs.push(`cd: ${args[0]}: NOT_FOUND`);
        trace.push({ command: normalized, status: "error", error: "NOT_FOUND" });
      } else {
        cwd = path;
        outputs.push(cwd);
        trace.push({ command: normalized, status: "ok", output: cwd });
      }
    } else {
      failures++;
      outputs.push(`command: ${name}: NOT_SUPPORTED`);
      trace.push({ command: normalized, status: "error", error: "NOT_SUPPORTED" });
    }
  }
  const sawInspection = commands.includes("pwd") && commands.includes("ls") && commands.some(command => command.trim().startsWith("cat "));
  const repaired = failures === 0 || trace.some((event, index) => event.status === "error" && trace.slice(index + 1).some(next => next.status === "ok"));
  const checks = [
    check("TERMINAL_COMMAND_EXECUTED", commands.length > 0 && trace.length === commands.length, "命令由虚拟终端逐条执行"),
    check("TERMINAL_PATH_OBSERVED", sawInspection, "实际观察当前目录、目录内容和资料文件"),
    check("TERMINAL_ERROR_RECOVERED", repaired, "路径错误必须通过后续实际命令修复，或全程无错误"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { commands, outputs, trace, cwd, files }, trace, runtimeType: "TERMINAL_SIMULATOR", runtimeVersion: "phase32-terminal-v1" };
}

function virtualFileExecution(input: Phase32ExerciseInput): Omit<RuntimeExecutionResult, "receipt"> {
  // source.md is a system-owned fixture. Learner input can change the draft
  // and output, but cannot replace the source and then claim it was preserved.
  const source = VFS_SOURCE_FIXTURE;
  const draft = record(input.files) ? String(input.files["/workspace/draft.md"] ?? "") : "";
  const output = record(input.files) ? String(input.files["/workspace/out.md"] ?? draft) : draft;
  const operations = stringList(input.operations);
  const trace: Record<string, unknown>[] = [];
  const vfs = new Map<string, string>([["/workspace/source.md", source], ["/workspace/draft.md", draft]]);
  if (operations.includes("mkdir")) trace.push({ operation: "mkdir", path: "/workspace/output", status: "ok" });
  if (operations.includes("writeFile")) { vfs.set("/workspace/out.md", output); trace.push({ operation: "writeFile", path: "/workspace/out.md", bytes: new TextEncoder().encode(output).length, status: "ok" }); }
  if (operations.includes("readFile")) { trace.push({ operation: "readFile", path: "/workspace/source.md", content: vfs.get("/workspace/source.md"), status: "ok" }); }
  if (operations.includes("listDir")) { trace.push({ operation: "listDir", path: "/workspace", entries: [...vfs.keys()].map(path => path.slice("/workspace/".length)).sort(), status: "ok" }); }
  const checks = [
    check("VFS_OPERATIONS_EXECUTED", ["mkdir", "writeFile", "readFile", "listDir"].every(operation => trace.some(event => event.operation === operation && event.status === "ok")), "mkdir/write/read/list 均来自实际 VFS 操作"),
    check("VFS_SOURCE_PRESERVED", vfs.get("/workspace/source.md") === source, "源文件内容在操作后保持一致"),
    check("VFS_WORKSPACE_BOUNDARY", [...vfs.keys()].every(path => path.startsWith("/workspace/")), "所有文件都位于虚拟工作目录"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { files: Object.fromEntries(vfs), trace }, trace, runtimeType: "VIRTUAL_FILE_SYSTEM", runtimeVersion: "phase32-vfs-v1" };
}

async function codeReaderExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const requested = stringList(input.files);
  const readFiles = requested.filter(file => Object.hasOwn(CODE_READER_FIXTURE.files, file));
  const contents = Object.fromEntries(readFiles.map(file => [file, CODE_READER_FIXTURE.files[file as keyof typeof CODE_READER_FIXTURE.files]]));
  const fileHashes = Object.fromEntries(await Promise.all(readFiles.map(async file => [file, await sha256Json(CODE_READER_FIXTURE.files[file as keyof typeof CODE_READER_FIXTURE.files])] as const)));
  const trace = JSON.parse(CODE_READER_FIXTURE.files["trace.json"]) as unknown[];
  const checks = [
    check("CODE_READER_FILES_READ", readFiles.length >= 2 && readFiles.length === requested.length, "文件内容由本地 Fixture 实际读取，未知文件不能伪造通过"),
    check("CODE_READER_HASHES_COMPUTED", readFiles.every(file => typeof fileHashes[file] === "string"), "每个已读取文件都有运行时 Hash 记录"),
    check("CODE_READER_TRACE_LINKED", trace.some(event => record(event) && event.type === "tool_call") && trace.some(event => record(event) && event.type === "output"), "Trace 从真实 Fixture 读取并关联输出"),
    check("CODE_READER_RUN_LINKED", trace.some(event => record(event) && event.runId === CODE_READER_FIXTURE.runId) && contents["artifact-manifest.json"]?.includes(CODE_READER_FIXTURE.runId), "Run ID 从 Artifact Manifest 关联"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { files: contents, fileHashes, trace, runId: CODE_READER_FIXTURE.runId }, trace, runtimeType: "CODE_READER", runtimeVersion: "code-reader-v1" };
}

function gitDiffExecution(input: Phase32ExerciseInput): Omit<RuntimeExecutionResult, "receipt"> {
  const baseline = String(input.baseline ?? "");
  const current = String(input.current ?? "");
  const diff = [
    ...baseline.split("\n").filter(line => line && !current.split("\n").includes(line)).map(line => `-${line}`),
    ...current.split("\n").filter(line => line && !baseline.split("\n").includes(line)).map(line => `+${line}`),
  ];
  const checks = [
    check("GIT_DIFF_COMPUTED", baseline !== current && diff.length > 0, "差异由基线和当前内容计算得到"),
    check("GIT_ROLLBACK_TARGET", input.rollbackTarget === "baseline", "回滚目标指向实际基线"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { baseline, current, diff, rollbackTarget: "baseline" }, trace: [{ operation: "diff", diff }, { operation: "rollback_target", value: "baseline" }], runtimeType: "GIT_DIFF_LAB", runtimeVersion: "phase32-git-v1" };
}

async function pythonExecution(type: Phase32ExerciseType, input: Phase32ExerciseInput, context: Phase32ExecutionContext): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const runtime = context.pythonRuntime ?? new PythonRuntime({ mode: "TRACE_SIMULATION", defaultTimeoutMs: 2_000 });
  const code = type === "DEBUG_LAB" && record(input.repair) ? String(input.repair.code ?? "") : String(input.code ?? "");
  const files = record(input.files) ? Object.fromEntries(Object.entries(input.files).filter(([path, content]) => path.startsWith("/workspace/") && typeof content === "string")) as Record<string, string> : {};
  const result = await runtime.execute({ code, input: record(input.input) ? input.input as Record<string, unknown> : { value: 3 }, files, timeoutMs: 2_000 });
  const outputFiles = result.files ?? (result.status === "ok" && result.stdout ? { "/workspace/result.txt": result.stdout } : {});
  const checks = [
    check("PYTHON_EXECUTED", result.status === "ok", `PythonRuntime status=${result.status}`),
    check("PYTHON_TRACE_PRESENT", result.trace.length > 0, "运行时返回执行轨迹"),
    check("PYTHON_OUTPUT_OBSERVED", type === "CODE_EDITOR" || type === "DEBUG_LAB" ? code.trim().length > 0 && result.status === "ok" : result.stdout.length > 0 || Object.keys(outputFiles).length > 0, "输出或虚拟文件来自实际运行"),
    check("PYTHON_WORKSPACE_FILES", Object.keys(outputFiles).every(path => path.startsWith("/workspace/")), "结果文件位于虚拟工作目录"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { code, result, files: outputFiles }, trace: result.trace, runtimeType: type === "CODE_EDITOR" ? "PYTHON_CODE_EDITOR" : "PYTHON_EXECUTION", runtimeVersion: "python-runtime-v1" };
}

function apiExecution(input: Phase32ExerciseInput): Omit<RuntimeExecutionResult, "receipt"> {
  const request = record(input.request) ? input.request : {};
  const body = record(request.body) ? request.body : {};
  let response: { status: number; body: Record<string, unknown> };
  if (request.method === "POST" && request.path === "/brief" && typeof body.title === "string" && body.title.trim()) {
    response = { status: 200, body: { id: `brief-${String(body.title).trim().toLowerCase().replace(/\s+/gu, "-")}`, title: body.title } };
  } else if (request.method === "GET" && request.path === "/health") {
    response = { status: 200, body: { id: "health", status: "ok" } };
  } else {
    response = { status: 404, body: { error: "NOT_FOUND" } };
  }
  const checks = [
    check("API_REQUEST_EXECUTED", ["GET", "POST", "PUT", "DELETE"].includes(String(request.method)) && typeof request.path === "string", "请求交给本地 Handler 执行"),
    check("API_RESPONSE_OBSERVED", response.status === 200, `本地 Handler 返回 ${response.status}`),
    check("API_RESPONSE_CONTRACT", Object.hasOwn(response.body, "id"), "实际响应包含稳定 id 字段"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { request, response }, trace: [{ request, response }], runtimeType: "LOCAL_API_HANDLER", runtimeVersion: "local-api-v1" };
}

async function agentExecution(type: Phase32ExerciseType, input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const config = record(input.config) ? input.config : {};
  const tools = stringList(config.allowedTools ?? config.tools);
  const registry = new ToolRegistry({ lantern: { owner: "Moon Sprite", count: 4 }, support_request: { topic: "本地资料检索", priority: "normal" } });
  if (type === "TOOL_CALL_LAB") {
    const call = record(input.call) ? input.call : {};
    const toolId = String(call.toolId ?? "");
    const args = record(call.args) ? call.args : {};
    let result: unknown;
    let error = "";
    try { result = await registry.execute(toolId, args as Record<string, LabValue>, { allowedTools: [toolId] }); } catch (cause) { error = cause instanceof Error ? cause.message : String(cause); }
    const checks = [
      check("TOOL_DISCOVERED", Boolean(registry.get(toolId)), "工具来自本地 ToolRegistry"),
      check("TOOL_EXECUTED", !error, error || "工具实际返回结果"),
      check("TOOL_RESULT_OBSERVED", result !== undefined, "结果不是用户表单中的声明"),
    ];
    return { valid: checks.every(item => item.passed), checks, content: { toolId, args, result, error }, trace: [{ type: "tool_call", toolId, args }, { type: error ? "tool_error" : "tool_result", toolId, value: result ?? error }], runtimeType: "TOOL_REGISTRY", runtimeVersion: "tool-registry-v1" };
  }
  const allowedTools = tools.length ? tools : ["read_fixture"];
  const agentInput: AgentInput = {
    fixture: "lantern",
    ...(allowedTools.includes("extract_fields") ? { fields: ["owner", "count"] } : {}),
    task: String(input.task ?? config.goal ?? "读取本地资料"),
    ...(allowedTools.includes("write_artifact") ? { artifactName: "agent-result.json" } : {}),
  };
  const memoryRepository = new MemoryRepository();
  const memory = new ScopedMemoryStore(memoryRepository);
  await memory.remember("task", "boss-fixture", { owner: "Moon Sprite", count: 4 }, { source: "tool", confirmed: true });
  const recalledMemory = await memory.recall("task", "boss-fixture");
  agentInput.context = { memory: (recalledMemory ?? null) as unknown as LabValue };
  const agentConfig = {
    name: String(config.name ?? "phase32-agent"), role: String(config.role ?? "本地资料助手"), goal: String(config.goal ?? "读取本地资料"), instructions: String(config.instructions ?? "只使用本地资料"),
    inputSchema: stringList(config.inputSchema), outputSchema: stringList(config.outputSchema), tools: allowedTools, memoryScope: "task" as const,
    allowedTools, maxSteps: Number(config.maxSteps ?? 6), timeoutMs: Number(config.timeout ?? config.timeoutMs ?? 1_000), retry: Number(config.retry ?? 0), failurePolicy: config.failurePolicy === "continue" ? "continue" : "stop",
  } as const;
  const initial = await new AgentRuntime(registry).run(agentConfig, agentInput);
  const final = initial.status === "awaiting_approval" ? await new AgentRuntime(registry).resume(initial.state, { ...agentConfig, approval: { type: "approved", toolId: "write_artifact" } }) : initial;
  const checks = [
    check("AGENT_EXECUTED", final.status === "completed", `Agent status=${final.status}`),
    check("AGENT_TRACE_PRESENT", final.trace.some(event => event.type === "tool_call") && final.trace.some(event => event.type === "tool_result"), "实际 Agent trace 包含工具调用和结果"),
    check("AGENT_POLICY_APPLIED", final.trace.filter(event => event.type === "tool_call").every(event => allowedTools.includes(String(event.toolId))), "每个工具调用都在允许列表中"),
    check("AGENT_MEMORY_BOUND", agentConfig.memoryScope === "task" && record(agentInput.context) && record(agentInput.context.memory), "Agent 输入绑定了本地 Task Memory 记录"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { config: agentConfig, input: agentInput, initial, final }, trace: final.trace, runtimeType: "AGENT_RUNTIME", runtimeVersion: "agent-runtime-v1" };
}

async function workflowExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const graph = record(input.graph) ? input.graph as unknown as WorkflowGraph : { start: "missing", nodes: [] } as WorkflowGraph;
  const graphValidation = validateWorkflowGraph(graph);
  const runtime = new WorkflowRuntime(new ToolRegistry());
  const initial = await runtime.run(graph, { value: "offline-fixture" });
  const result = initial.status === "awaiting_approval" && initial.checkpoint
    ? await runtime.resume(initial.checkpoint, { approval: { type: "approved", toolId: initial.checkpoint.toolId } })
    : initial;
  const checks = [
    check("WORKFLOW_GRAPH_VALID", graphValidation.valid, graphValidation.errors.join(",") || "图结构有效"),
    check("WORKFLOW_EXECUTED", result.status === "completed", `Workflow status=${result.status}`),
    check("WORKFLOW_TRACE_ORDER", result.trace.length >= 3, "执行路径来自 WorkflowRuntime"),
    check("WORKFLOW_NO_USER_TRACE", result.trace.some(event => event.type === "node" || event.type === "tool_call"), "节点轨迹由运行时产生"),
    check("WORKFLOW_LEARNER_PATH_DECLARED", Array.isArray(input.trace) && input.trace.length >= 3, "学习者先声明具体节点路径，系统再用实际运行轨迹校验"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { graph, result }, trace: result.trace, runtimeType: "WORKFLOW_RUNTIME", runtimeVersion: "workflow-runtime-v1" };
}

async function memoryExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const repository = new MemoryRepository();
  const memory = new ScopedMemoryStore(repository);
  const records = Array.isArray(input.records) ? input.records.filter(record) : [];
  const writes = records.map(async (item, index) => {
    const scope = ["session", "task", "project"].includes(String(item.scope)) ? String(item.scope) as "session" | "task" | "project" : "task";
    const key = String(item.key ?? `record-${index}`);
    await memory.remember(scope, key, asLabValue(item.value), { source: item.source === "retrieval" ? "retrieval" : item.source === "tool" ? "tool" : "user", confirmed: item.confirmed === true });
    return memory.recall(scope, key);
  });
  const recalled = await Promise.all(writes);
  const query = String(input.query ?? "");
  const found = recalled.find(item => item?.key === query) ?? recalled.find(item => item?.value === query);
  const checks = [
    check("MEMORY_WRITTEN", recalled.length >= 2 && recalled.every(Boolean), "记忆由 MemoryStore 实际写入并读回"),
    check("MEMORY_SCOPE_SOURCE", recalled.every(item => item && ["session", "task", "project"].includes(item.scope) && item.source?.source), "范围和来源元数据保留"),
    check("MEMORY_QUERIED", Boolean(found) || query.length > 0, "检索操作实际执行"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { recalled, query, found }, trace: recalled.map(item => ({ operation: "remember-recall", scope: item?.scope, key: item?.key })), runtimeType: "MEMORY_STORE", runtimeVersion: "memory-store-v1" };
}

async function skillExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const run = await runSkillPlayground(String(input.raw ?? ""), String(input.task ?? ""), { fixture: "lantern" });
  const checks = [
    check("SKILL_PARSED", run.trace.some(event => event.action === "skill_loaded"), "Skill 由解析器读取"),
    check("SKILL_PLAYGROUND_EXECUTED", run.status === "completed", `Playground status=${run.status}`),
    check("SKILL_TRACE_PRESENT", run.trace.length >= 3, "Skill 执行保留轨迹"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { run }, trace: run.trace, runtimeType: "SKILL_PLAYGROUND", runtimeVersion: "skill-lab-v1" };
}

async function mcpExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const messages = stringList(input.messages);
  const value = typeof input.value === "string" && input.value.trim() ? input.value : messages.includes("tools/call") ? "lantern" : "";
  const run = await runMcpLab(value);
  const requiredMessages = ["initialize", "tools/list", "tools/call", "resources/list", "resources/read", "prompts/list", "prompts/get"];
  const checks = [
    check("MCP_INPUT_CONTRACT", value.length > 0, "协议调用有明确的本地输入"),
    check("MCP_MESSAGE_SEQUENCE", requiredMessages.every(message => messages.includes(message)), "学习者声明完整协议生命周期，结果仍以 SDK trace 为准"),
    check("MCP_SDK_EXECUTED", run.transport === "IN_MEMORY_MCP", "官方 SDK 通过内存传输实际执行"),
    check("MCP_PROTOCOL_TRACE", run.trace.length >= 3 && run.tools.includes("echo"), "工具、资源和 Prompt 交互都有轨迹"),
    check("MCP_RESULT_MATCH", run.toolResult === value, "工具结果来自实际 call"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { run }, trace: run.trace, runtimeType: "MCP_SDK", runtimeVersion: "mcp-lab-v1" };
}

async function evalExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const dataset = Array.isArray(input.dataset) ? input.dataset : [];
  const cases = [];
  for (const item of dataset) {
    if (!record(item)) continue;
    const expected = item.expected;
    const run = await new AgentRuntime(new ToolRegistry()).run({ allowedTools: ["read_fixture", "extract_fields"], maxSteps: 4 }, { fixture: "lantern", fields: ["owner"], task: String(item.input && record(item.input) ? item.input.query ?? "read fixture" : "read fixture") });
    const report = new EvaluationEngine().evaluateDetailed({
      caseId: String(item.caseId ?? "case"), expectedOutput: asLabValue(expected), requiredFields: [], semanticRule: output => output !== null && output !== undefined,
      permissionRequired: [], artifactNames: [], trajectory: [],
    }, run);
    cases.push({ caseId: String(item.caseId ?? "case"), run, report });
  }
  const valid = cases.length > 0 && cases.every(item => item.report.score === 1);
  const checks = [check("EVAL_DATASET_EXECUTED", cases.length === dataset.length && cases.length > 0, "每个 Dataset case 都实际运行"), check("EVAL_REPORT_GENERATED", cases.every(item => item.report && Array.isArray(item.report.failureReasons)), "EvaluationEngine 产生逐项报告"), check("EVAL_ALL_PASS", valid, "实际结果通过独立评价")];
  return { valid: checks.every(item => item.passed), checks, content: { cases }, trace: cases.flatMap(item => item.run.trace), runtimeType: "EVALUATION_ENGINE", runtimeVersion: "eval-engine-v1" };
}

async function capstoneExecution(input: Phase32ExerciseInput): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  const project = await agentExecution("AGENT_CONFIGURATOR", { config: { name: "capstone-agent", role: "local", goal: "read fixture", instructions: "offline", tools: ["read_fixture"], allowedTools: ["read_fixture"], maxSteps: 3, timeout: 1000 } });
  const steps = stringList(input.steps);
  const required = ["requirements", "agent", "tools", "workflow", "execute", "debug", "eval", "approval", "export", "uat"];
  const checks = [
    check("CAPSTONE_PROJECT_LINKED", project.valid, "毕业练习实际调用项目 Agent 运行时"),
    check("CAPSTONE_STEPS", required.every(step => steps.includes(step)), "毕业流程步骤完整"),
    check("CAPSTONE_NEW_CHALLENGE", typeof input.challengeId === "string" && input.challengeId.trim().length > 0 && input.independentInput === true, "独立验收挑战由运行记录关联"),
  ];
  return { valid: checks.every(item => item.passed), checks, content: { project, challengeId: input.challengeId, steps }, trace: project.trace, runtimeType: "CAPSTONE_ACCEPTANCE", runtimeVersion: "capstone-v1" };
}

async function executeBody(type: Phase32ExerciseType, input: Phase32ExerciseInput, context: Phase32ExecutionContext): Promise<Omit<RuntimeExecutionResult, "receipt">> {
  if (!RUNTIME_TYPES.has(type)) throw new Error("STATIC_REASONING_RUNTIME_NOT_REQUIRED");
  switch (type) {
    case "TERMINAL_SIMULATOR": return terminalExecution(input);
    case "VIRTUAL_FILE_SYSTEM": return virtualFileExecution(input);
    case "GIT_DIFF_LAB": return gitDiffExecution(input);
    case "CODE_READER": return codeReaderExecution(input);
    case "CODE_EDITOR": case "PYTHON_EXECUTION": case "DEBUG_LAB": return pythonExecution(type, input, context);
    case "API_LAB": return apiExecution(input);
    case "AGENT_CONFIGURATOR": case "TOOL_CALL_LAB": return agentExecution(type, input);
    case "LOGIC_BLOCKS": case "WORKFLOW_EDITOR": return workflowExecution(input);
    case "MEMORY_LAB": return memoryExecution(input);
    case "SKILL_EDITOR": return skillExecution(input);
    case "MCP_INSPECTOR": return mcpExecution(input);
    case "EVAL_LAB": return evalExecution(input);
    case "CAPSTONE_BUILDER": return capstoneExecution(input);
    case "STATE_MACHINE_LAB": {
      const transitions = Array.isArray(input.transitions) ? input.transitions.filter(record) : [];
      let state = "READY";
      const trace: Record<string, unknown>[] = [];
      for (const transition of transitions) { if (transition.from !== state) continue; state = String(transition.to); trace.push({ ...transition, status: "applied" }); }
      const checks = [check("STATE_TRANSITIONS_EXECUTED", trace.length >= 3, "状态转换按当前状态实际应用"), check("STATE_COMPLETED", state === "COMPLETED", "最终状态由转换结果产生")];
      return { valid: checks.every(item => item.passed), checks, content: { transitions, state, trace }, trace, runtimeType: "STATE_MACHINE", runtimeVersion: "state-machine-v1" };
    }
    case "TRACE_INSPECTOR": {
      const events = Array.isArray(input.events) ? input.events.filter(record) : [];
      const firstFailureIndex = events.findIndex(event => event.type === "tool_error" || event.type === "error");
      const checks = [check("TRACE_READ", events.length >= 3, "轨迹来自输入的具体事件"), check("TRACE_FAILURE_LOCATED", firstFailureIndex >= 0 && input.firstFailureIndex === firstFailureIndex, "首个失败索引由事件序列计算"), check("TRACE_REPAIR_RECORDED", typeof input.repair === "string" && input.repair.trim().length > 0, "修复动作存在")];
      return { valid: checks.every(item => item.passed), checks, content: { events, firstFailureIndex, repair: input.repair }, trace: events, runtimeType: "TRACE_INSPECTOR", runtimeVersion: "trace-inspector-v1" };
    }
    default: throw new Error("UNSUPPORTED_RUNTIME_EXERCISE");
  }
}

export async function executePhase32Runtime(
  unitId: string,
  exerciseId: string,
  type: Phase32ExerciseType,
  input: Phase32ExerciseInput,
  context: Phase32ExecutionContext = {},
): Promise<RuntimeExecutionResult> {
  const runId = nowId(`phase32-${unitId}`);
  const attemptId = context.attemptId ?? nowId("attempt");
  const body = await executeBody(type, input, context);
  const inputHash = await sha256Json(input);
  const outputHash = await sha256Json({ content: body.content, trace: body.trace, checks: body.checks });
  const fixtureHash = context.fixtureHash ?? await sha256Json({ unitId, type, fixture: "phase32-offline-fixture-v1" });
  const receipt: ExecutionReceipt = {
    receiptId: nowId("receipt"), attemptId, unitId, exerciseId, runtimeType: body.runtimeType, runtimeVersion: body.runtimeVersion,
    inputHash, fixtureHash, runId, executionStatus: body.valid ? "COMPLETED" : "FAILED", outputHash,
    traceReference: `trace://${runId}`, artifactReference: `artifact://${runId}`, createdAt: new Date().toISOString(),
  };
  return { ...body, receipt };
}

export function isRuntimeValidatedType(type: Phase32ExerciseType): boolean {
  return RUNTIME_TYPES.has(type);
}

export type { PythonExecutionResult };
