import { DEFAULT_FIXTURES, hashFixtureSet, MockProvider, PromptBuilder, validateProviderResult } from "../../learning-runtime/src";
import { validateSkill, parseSkill } from "../../learning-runtime/src/skill-lab";
import { validateWorkflowGraph } from "../../learning-runtime/src/workflow-editor-model";
import type { WorkflowGraph } from "../../learning-runtime/src/workflow";
import { PHASE32_LESSON_REGISTRY } from "../../course-schema/src/phase32-lessons";
import { PHASE32_STATUS_MATRIX } from "../../course-schema/src/phase32-course";
import type { ExerciseDefinition, ExerciseValidation } from "./types";
import { ExerciseEngine } from "./engine";
import { executePhase32Runtime, isRuntimeValidatedType, type ExecutionReceipt, type Phase32ExecutionContext } from "./phase32-runtime-executor";
import { sha256Json } from "../../learning-runtime/src/canonical";

export type { ExecutionReceipt } from "./phase32-runtime-executor";

export const PHASE32_EXERCISE_TYPES = [
  "PROMPT_BUILDER", "DATA_CLASSIFIER", "PRIVACY_CLASSIFIER", "LOGIC_BLOCKS", "TERMINAL_SIMULATOR",
  "VIRTUAL_FILE_SYSTEM", "GIT_DIFF_LAB", "JSON_EDITOR", "CODE_READER", "CODE_EDITOR", "PYTHON_EXECUTION",
  "DEBUG_LAB", "API_LAB", "STATE_MACHINE_LAB", "TRACE_INSPECTOR", "AGENT_CONFIGURATOR", "TOOL_CALL_LAB",
  "MEMORY_LAB", "SKILL_EDITOR", "WORKFLOW_EDITOR", "MCP_INSPECTOR", "EVAL_LAB", "CAPSTONE_BUILDER",
] as const;

export type Phase32ExerciseType = typeof PHASE32_EXERCISE_TYPES[number];
export type Phase32ExerciseInput = Record<string, unknown>;

export interface Phase32Check {
  id: string;
  passed: boolean;
  detail: string;
}

export interface Phase32ExerciseOutput {
  unitId: string;
  exerciseId: string;
  exerciseType: Phase32ExerciseType;
  accepted: true;
  checks: Phase32Check[];
  artifact: { name: string; content: Record<string, unknown> };
  masteryKey: string;
  receipt: ExecutionReceipt;
}

export interface ValidatorSpec {
  unitId: string;
  exerciseId: string;
  validatorId: string;
  inputContract: string;
  expectedConditions: string[];
  negativeFixtures: Array<{ name: string; input: Phase32ExerciseInput }>;
  repairFixture: Phase32ExerciseInput;
  successFixture: Phase32ExerciseInput;
  evidenceSchema: string[];
  artifactSchema: string[];
  completionPolicy: "validator_pass_and_artifact";
  masteryPolicy: "independent_challenge_required";
}

export interface Phase32ExerciseDefinition extends ExerciseDefinition<Phase32ExerciseInput, Phase32ExerciseOutput> {
  unitId: string;
  exerciseType: Phase32ExerciseType;
  artifactType: string;
  failureFixture: Phase32ExerciseInput;
  exampleInput: Phase32ExerciseInput;
  validatorSpec: ValidatorSpec;
  failureFixtures: readonly Phase32ExerciseInput[];
  validationMode: "STATIC_REASONING_VALIDATED" | "RUNTIME_EXECUTION_VALIDATED";
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonblank(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function stringList(value: unknown): value is string[] { return Array.isArray(value) && value.every(nonblank); }
function checks(items: Array<[string, boolean, string]>): Phase32Check[] { return items.map(([id, passed, detail]) => ({ id, passed, detail })); }
function ok(unitId: string, exerciseId: string, type: Phase32ExerciseType, artifactType: string, result: Phase32Check[], content: Record<string, unknown>, receipt: ExecutionReceipt): ExerciseValidation<Phase32ExerciseOutput> {
  if (!result.every(item => item.passed)) return { valid: false, errorCode: result.find(item => !item.passed)?.id ?? "VALIDATION_FAILED", details: { checks: result } };
  return {
    valid: true,
    output: {
      unitId, exerciseId, exerciseType: type, accepted: true, checks: result,
      artifact: { name: artifactType, content: { ...content, executionReceipt: receipt } }, masteryKey: `${unitId}:independent-challenge`, receipt,
    },
    details: { checks: result },
  };
}

function negativeFixtures(type: Phase32ExerciseType): Array<{ name: string; input: Phase32ExerciseInput }> {
  // These are intentionally structured inputs, not a hidden valid answer. The
  // first case is an empty learner submission, the others model common
  // diagnostic states that keep a legal shape but violate the contract.
  const common = [
    { name: "empty_input", input: { scenario: "empty_input" } },
    { name: "missing_required_relation", input: { scenario: "missing_required_relation", value: "present" } },
    { name: "boundary_conflict", input: { scenario: "boundary_conflict", value: "conflict" } },
    { name: "repair_not_applied", input: { scenario: "repair_not_applied", repaired: false } },
  ];
  switch (type) {
    case "PRIVACY_CLASSIFIER": return [
      { name: "empty_input", input: { decisions: {}, redactions: {} } },
      { name: "sensitive_field_used", input: { decisions: { name: "USE", email: "USE", id_number: "USE" }, redactions: {} } },
      { name: "missing_redaction", input: { decisions: { name: "USE", email: "REDACT", id_number: "REJECT" } } },
      { name: "boundary_conflict", input: { decisions: { name: "USE", email: "REDACT", id_number: "REJECT" }, redactions: { email: "" } } },
    ];
    case "JSON_EDITOR": return [
      { name: "empty_input", input: { rawJson: "", schema: { required: ["id"], types: { id: "string" } } } },
      { name: "parse_error", input: { rawJson: "{", schema: { required: ["id"], types: { id: "string" } } } },
      { name: "missing_field", input: { rawJson: JSON.stringify({ id: "x" }), schema: { required: ["id", "amount"], types: { id: "string", amount: "number" } } } },
      { name: "wrong_type", input: { rawJson: JSON.stringify({ id: "x", amount: "10" }), schema: { required: ["id", "amount"], types: { id: "string", amount: "number" } } } },
    ];
    case "AGENT_CONFIGURATOR": return [
      { name: "empty_input", input: { config: {}, result: {} } },
      { name: "tool_missing", input: { config: { name: "agent", role: "role", goal: "goal", instructions: "rules", inputSchema: [], outputSchema: [], tools: [], maxSteps: 0, timeout: 0 }, result: { status: "failed" } } },
      { name: "permission_conflict", input: { config: { name: "agent", role: "role", goal: "goal", instructions: "rules", inputSchema: ["task"], outputSchema: ["result"], tools: ["write_artifact"], maxSteps: 1, timeout: 1 }, result: { status: "failed" } } },
      { name: "output_error", input: { config: { name: "agent", role: "role", goal: "goal", instructions: "rules", inputSchema: ["task"], outputSchema: ["result"], tools: ["read_fixture"], maxSteps: 2, timeout: 100 }, result: { status: "completed", output: null } } },
    ];
    case "WORKFLOW_EDITOR": case "LOGIC_BLOCKS": return [
      { name: "empty_input", input: { graph: { start: "missing", nodes: [] }, trace: [] } },
      { name: "unreachable_node", input: { graph: { start: "start", nodes: [{ id: "start", type: "start", next: "out" }, { id: "orphan", type: "prompt", template: "x", next: "out" }, { id: "out", type: "output" }] }, trace: [] } },
      { name: "invalid_port", input: { graph: { start: "start", nodes: [{ id: "start", type: "start", next: "missing-port-target" }, { id: "out", type: "output" }] }, trace: ["start"] } },
      { name: "trace_missing", input: { graph: { start: "start", nodes: [{ id: "start", type: "start", next: "out" }, { id: "out", type: "output" }] } } },
    ];
    case "EVAL_LAB": return [
      { name: "empty_dataset", input: { dataset: [], report: {}, score: 0 } },
      { name: "case_without_expected", input: { dataset: [{ caseId: "c1", input: {} }], report: {}, score: 0 } },
      { name: "partial_report", input: { dataset: [{ caseId: "c1", input: {}, expected: {} }], report: { exactMatch: true }, score: 0 } },
      { name: "false_positive_score", input: { dataset: [{ caseId: "c1", input: {}, expected: {} }], report: { exactMatch: true, jsonSchema: true, requiredField: true, semanticRule: true, toolCallCorrectness: true, toolSequenceCorrectness: true, permissionCompliance: true, artifactIntegrity: false }, score: 1 } },
    ];
    default: return common;
  }
}

function expectedConditions(type: Phase32ExerciseType): string[] {
  return [
    `${type}:input_contract`,
    `${type}:business_relation`,
    `${type}:failure_evidence`,
    `${type}:artifact_integrity`,
  ];
}

function unitSpecificChecks(unitId: string, input: Phase32ExerciseInput): Phase32Check[] {
  if (unitId === "m0_privacy") {
    const decisions = record(input.decisions) ? input.decisions : {};
    return checks([
      ["UNIT_PRIVACY_ID_POLICY", decisions.id_number === "REJECT" || decisions.id_number === "REDACT", "身份证号必须拒绝或脱敏"],
      ["UNIT_PRIVACY_EMAIL_POLICY", decisions.email !== "USE", "邮箱不能原样进入上下文"],
    ]);
  }
  if (unitId === "m3_data_json") {
    return checks([["UNIT_JSON_TYPED_RESULT", record(input.schema) && nonblank(input.rawJson), "JSON 解析结果和 Schema 同时存在"]]);
  }
  if (unitId === "m4_agent_model" || unitId === "m5_multi_agent_elective") {
    const config = record(input.config) ? input.config : {};
    const result = record(input.result) ? input.result : {};
    return checks([
      ["UNIT_AGENT_TOOL_SELECTION", Array.isArray(config.tools) && config.tools.length > 0, "工具选择必须明确"],
      ["UNIT_AGENT_RESULT_TRACE", Array.isArray(result.trace) || record(result.output), "Agent 运行结果可追溯"],
    ]);
  }
  if (unitId === "m5_workflow" || unitId === "m6_runtime_ops") {
    return checks([["UNIT_WORKFLOW_TRACE_ORDER", Array.isArray(input.trace) && input.trace.length >= 3, "Workflow 必须有真实执行路径"]]);
  }
  if (unitId === "m6_eval_trace") {
    const dataset = Array.isArray(input.dataset) ? input.dataset : [];
    return checks([["UNIT_EVAL_CASES_EDITABLE", dataset.every(item => record(item) && nonblank(item.caseId)), "Dataset case 必须有可识别 ID"]]);
  }
  if (unitId === "m7_capstone_uat") {
    return checks([["UNIT_UAT_NEW_CONTEXT", input.independentInput === true && nonblank(input.challengeId), "UAT 必须标识新挑战上下文"]]);
  }
  return checks([[`UNIT_${unitId.toUpperCase()}_CONTRACT`, record(input), "Unit 结构化输入存在"]]);
}

const promptInput = (): Phase32ExerciseInput => ({
  goal: "整理工作资料并保留未知项",
  sources: DEFAULT_FIXTURES,
  outputSchema: ["summary", "facts", "unknowns", "next_steps"],
  constraints: ["标记未知项", "保留来源"],
  format: "brief",
});
const skillInput = (): Phase32ExerciseInput => ({
  raw: `---\nname: source-review\ndescription: Review sources before publishing a brief.\n---\n# Trigger\n资料整理完成\n# Instructions\n逐条回查来源并保留未知项。\n# Inputs\nsource files\n# Outputs\nreview record\n# Tools\nread_fixture\n# Safety\n不发送外部网络请求。\n# Example\n输入周报，输出来源核对表。`,
  task: "核对工作简报来源",
});
const workflowInput = (): Phase32ExerciseInput => ({
  graph: {
    start: "start",
    nodes: [
      { id: "start", type: "start", next: "input" },
      { id: "input", type: "input", next: "validate" },
      { id: "validate", type: "validator", required: ["value"], next: "out" },
      { id: "out", type: "output" },
    ],
  } satisfies WorkflowGraph,
  trace: ["start", "input", "validate", "out"],
});
const agentInput = (): Phase32ExerciseInput => ({
  config: {
    name: "brief-agent", role: "资料整理助手", goal: "生成带来源的简报", instructions: "只使用提供资料",
    inputSchema: ["sources"], outputSchema: ["summary", "sources"], tools: ["read_fixture"],
    allowedTools: ["read_fixture"], memory: "session", maxSteps: 3, timeout: 1000, retry: 1, failurePolicy: "stop",
  },
  result: { status: "completed", output: { summary: "ok", sources: ["weekly_updates.md"] } },
});

const TYPE_BY_UNIT: Record<string, Phase32ExerciseType> = {
  m0_ai_boundary: "DATA_CLASSIFIER", m0_prompt_context: "PROMPT_BUILDER", m0_verify: "TRACE_INSPECTOR", m0_privacy: "PRIVACY_CLASSIFIER", m0_agent_map: "LOGIC_BLOCKS",
  m1_terminal: "TERMINAL_SIMULATOR", m1_files: "VIRTUAL_FILE_SYSTEM", m1_git: "GIT_DIFF_LAB", m1_artifact: "CODE_READER",
  m2_state: "STATE_MACHINE_LAB", m2_control_flow: "LOGIC_BLOCKS", m2_function_io: "CODE_READER", m2_trace: "TRACE_INSPECTOR", m2_c_elective: "CODE_READER",
  m3_python_basics: "CODE_EDITOR", m3_data_json: "JSON_EDITOR", m3_python_control_flow: "PYTHON_EXECUTION", m3_tool_function: "API_LAB", m3_script: "VIRTUAL_FILE_SYSTEM", m3_runtime: "DEBUG_LAB", m3_debug: "DEBUG_LAB", m3_http_api: "API_LAB",
  m4_agent_model: "AGENT_CONFIGURATOR", m4_tool_call: "TOOL_CALL_LAB", m4_loop: "STATE_MACHINE_LAB", m4_memory_rag: "MEMORY_LAB", m4_agent_trace: "TRACE_INSPECTOR", m4_agent_artifact: "CODE_READER",
  m5_skill: "SKILL_EDITOR", m5_workflow: "WORKFLOW_EDITOR", m5_executor_choice: "DATA_CLASSIFIER", m5_mcp: "MCP_INSPECTOR", m5_multi_agent_elective: "AGENT_CONFIGURATOR",
  m6_eval_trace: "EVAL_LAB", m6_guardrail_approval: "TOOL_CALL_LAB", m6_runtime_ops: "WORKFLOW_EDITOR",
  m7_capstone_brief: "CAPSTONE_BUILDER", m7_capstone_build: "CAPSTONE_BUILDER", m7_capstone_uat: "CAPSTONE_BUILDER",
};

function exampleFor(type: Phase32ExerciseType, unitId: string): Phase32ExerciseInput {
  switch (type) {
    case "PROMPT_BUILDER": return promptInput();
    case "DATA_CLASSIFIER": return { classifications: { fact: "FACT", inference: "INFERENCE", unknown: "UNKNOWN" }, sources: { fact: "weekly_updates.md" }, decision: "Workflow for fixed steps" };
    case "PRIVACY_CLASSIFIER": return { decisions: { name: "USE", email: "REDACT", id_number: "REJECT" }, redactions: { email: "domain-only" } };
    case "LOGIC_BLOCKS": return workflowInput();
    case "TERMINAL_SIMULATOR": return { commands: ["pwd", "ls", "cat notes/weekly_updates.md"], outputs: ["/workspace", "notes", "完成资料收集"], repairedPath: true };
    case "VIRTUAL_FILE_SYSTEM": return { files: { "/workspace/source.md": "source", "/workspace/draft.md": "draft", "/workspace/out.md": "out" }, operations: ["mkdir", "writeFile", "readFile", "listDir"], sourcePreserved: true };
    case "GIT_DIFF_LAB": return { baseline: "title: old", current: "title: new", diff: ["-title: old", "+title: new"], rollbackTarget: "baseline" };
    case "JSON_EDITOR": return { rawJson: JSON.stringify({ id: "o-1", amount: 12, source: "fixture" }), schema: { required: ["id", "amount", "source"], types: { id: "string", amount: "number", source: "string" } } };
    case "CODE_READER": return { files: ["config.json", "trace.json", "artifact-manifest.json"], trace: ["input", "tool_call", "tool_result", "output"], linkedRunId: "run-1" };
    case "CODE_EDITOR": return { code: "amount = 12\nlabel = 'order'", variables: { amount: "number", label: "string" }, changedLine: 1 };
    case "PYTHON_EXECUTION": return { code: "total = sum([2, 3])\nprint(total)", status: "completed", stdout: "5\n", stderr: "", files: { "/workspace/result.txt": "5" }, repaired: true };
    case "DEBUG_LAB": return { failure: { line: 2, code: "NameError" }, repair: { line: 2, code: "total = 5", rerunStatus: "completed" }, minimalChange: true };
    case "API_LAB": return { request: { method: "POST", path: "/brief", body: { title: "weekly" } }, response: { status: 200, body: { id: "b-1" } }, schema: { required: ["id"] } };
    case "STATE_MACHINE_LAB": return { transitions: [{ from: "READY", event: "FAIL", to: "FAILED" }, { from: "FAILED", event: "RETRY", to: "READY" }, { from: "READY", event: "PASS", to: "COMPLETED" }], final: "COMPLETED" };
    case "TRACE_INSPECTOR": return { events: [{ type: "start" }, { type: "tool_call", toolId: "read_fixture" }, { type: "tool_error", toolId: "read_fixture", value: "fixture_missing" }], firstFailureIndex: 2, repair: "fix fixture" };
    case "AGENT_CONFIGURATOR": return agentInput();
    case "TOOL_CALL_LAB": return { tools: [{ toolId: "read_fixture", permission: "read", schema: { fixture: "string" } }], call: { toolId: "read_fixture", args: { fixture: "lantern" } }, approved: true, result: { owner: "Moon Sprite" } };
    case "MEMORY_LAB": return { records: [{ scope: "session", key: "goal", value: "brief", source: "user", confirmed: true }, { scope: "task", key: "unknown", value: "confirm", source: "retrieval", confirmed: false }], query: "goal" };
    case "SKILL_EDITOR": return skillInput();
    case "WORKFLOW_EDITOR": return workflowInput();
    case "MCP_INSPECTOR": return { messages: ["initialize", "tools/list", "tools/call", "resources/list", "resources/read", "prompts/list", "prompts/get"], errorRecovered: true, trace: [{ method: "tools/call", ok: true }] };
    case "EVAL_LAB": return { dataset: [{ caseId: "case-1", input: { query: "lantern" }, expected: { owner: "Moon Sprite" } }], report: { exactMatch: true, jsonSchema: true, requiredField: true, semanticRule: true, toolCallCorrectness: true, toolSequenceCorrectness: true, permissionCompliance: true, artifactIntegrity: true }, score: 1 };
    case "CAPSTONE_BUILDER": return { steps: ["requirements", "agent", "tools", "workflow", "execute", "debug", "eval", "approval", "export", "uat"], artifacts: ["config", "trace", "eval", "manifest"], independentInput: true, challengeId: `challenge-${unitId}` };
  }
}

function validateInput(type: Phase32ExerciseType, input: Phase32ExerciseInput): Phase32Check[] {
  switch (type) {
    case "PROMPT_BUILDER": {
      const sources = input.sources;
      if (!nonblank(input.goal) || !Array.isArray(sources) || !stringList(input.outputSchema) || !stringList(input.constraints) || !["brief", "table"].includes(String(input.format))) return checks([["PROMPT_INPUT_CONTRACT", false, "目标、资料、结构、约束和格式必须完整"]]);
      return checks([["PROMPT_INPUT_CONTRACT", true, "结构化 Prompt 输入完整"]]);
    }
    case "DATA_CLASSIFIER": {
      const values = record(input.classifications) ? Object.values(input.classifications) : [];
      return checks([["CLASSIFICATION_FIELDS", values.length >= 3, "至少分类三个字段"], ["CLASSIFICATION_DECISIONS", values.includes("FACT") && values.includes("INFERENCE") && values.includes("UNKNOWN"), "事实、推断和未知均有处理"]]);
    }
    case "PRIVACY_CLASSIFIER": {
      const decisions = record(input.decisions) ? input.decisions : {};
      const redactions = record(input.redactions) ? input.redactions : {};
      return checks([["PRIVACY_DECISIONS", Object.values(decisions).length >= 3, "字段分类完整"], ["SENSITIVE_PROTECTED", decisions.id_number !== "USE" && decisions.email !== "USE", "敏感字段未原样使用"], ["REDACTION_EXPLAINED", Object.keys(redactions).length > 0 && Object.values(redactions).every(nonblank), "脱敏动作有记录且说明非空"]]);
    }
    case "LOGIC_BLOCKS":
    case "WORKFLOW_EDITOR": {
      const validation = record(input.graph) ? validateWorkflowGraph(input.graph as unknown as WorkflowGraph) : { valid: false, errors: ["GRAPH_MISSING"] };
      return checks([["GRAPH_VALID", validation.valid, validation.errors.join(",") || "图结构有效"], ["TRACE_PRESENT", Array.isArray(input.trace), "执行路径有记录"]]);
    }
    case "TERMINAL_SIMULATOR": return checks([["COMMAND_SEQUENCE", Array.isArray(input.commands) && input.commands.includes("pwd") && input.commands.includes("ls"), "路径观察命令存在"], ["PATH_REPAIRED", input.repairedPath === true, "路径错误已修复"]]);
    case "VIRTUAL_FILE_SYSTEM": return checks([["WORKSPACE_ONLY", record(input.files) && Object.keys(input.files).every(path => path.startsWith("/workspace/")), "文件均在虚拟工作目录"], ["FILE_OPERATIONS", Array.isArray(input.operations) && ["writeFile", "readFile", "listDir"].every(op => (input.operations as unknown[]).includes(op)), "创建、读取和列目录均发生"], ["SOURCE_PRESERVED", input.sourcePreserved === true, "源文件保持原文"]]);
    case "GIT_DIFF_LAB": return checks([["DIFF_PRESENT", Array.isArray(input.diff) && input.diff.length > 0, "差异记录存在"], ["ROLLBACK_TARGET", input.rollbackTarget === "baseline", "回滚目标明确"]]);
    case "JSON_EDITOR": {
      let parsed: unknown;
      try { parsed = JSON.parse(String(input.rawJson)); } catch { parsed = undefined; }
      const schema = record(input.schema) ? input.schema : {};
      const required = Array.isArray(schema.required) ? schema.required : [];
      const values = record(parsed) ? parsed : {};
      return checks([["JSON_PARSE", parsed !== undefined, "JSON 可解析"], ["SCHEMA_REQUIRED", required.every(key => Object.hasOwn(values, String(key))), "必需字段存在"], ["SCHEMA_TYPES", record(schema.types) && Object.entries(schema.types).every(([key, type]) => typeof values[key] === type), "字段类型符合 schema"]]);
    }
    case "CODE_READER": return checks([["FILES_LINKED", Array.isArray(input.files) && input.files.length >= 2, "关联文件清单存在"], ["TRACE_LINKED", Array.isArray(input.trace) && input.trace.length >= 3 && nonblank(input.linkedRunId), "轨迹能关联运行"]]);
    case "CODE_EDITOR": return checks([["VARIABLES_DECLARED", record(input.variables) && Object.keys(input.variables).length >= 2, "变量类型记录存在"], ["CODE_CHANGED", nonblank(input.code) && Number.isSafeInteger(input.changedLine), "代码修改有行号"]]);
    case "PYTHON_EXECUTION": return checks([["PYTHON_COMPLETED", input.status === "completed", "Python 运行完成"], ["STDOUT_CAPTURED", typeof input.stdout === "string" && input.stdout.length > 0, "stdout 已捕获"], ["VIRTUAL_FILES", record(input.files) && Object.keys(input.files).every(path => path.startsWith("/workspace/")), "结果来自虚拟文件系统"], ["REPAIR_RECORDED", input.repaired === true, "修复后运行"]]);
    case "DEBUG_LAB": return checks([["FAILURE_EVIDENCE", record(input.failure) && Number.isSafeInteger(input.failure.line), "失败行号存在"], ["MINIMAL_REPAIR", input.minimalChange === true, "修复范围最小"], ["RERUN_PASS", record(input.repair) && input.repair.rerunStatus === "completed", "修复后重跑通过"]]);
    case "API_LAB": {
      const request = record(input.request) ? input.request : {};
      const response = record(input.response) ? input.response : {};
      const schema = record(input.schema) ? input.schema : {};
      const required = Array.isArray(schema.required) ? schema.required : [];
      return checks([["REQUEST_CONTRACT", ["GET", "POST", "PUT", "DELETE"].includes(String(request.method)) && nonblank(request.path), "请求 method/path 完整"], ["RESPONSE_STATUS", Number.isSafeInteger(response.status), "响应状态可观察"], ["RESPONSE_SCHEMA", record(response.body) && required.every(key => Object.hasOwn(response.body as Record<string, unknown>, String(key))), "响应结构满足 schema"]]);
    }
    case "STATE_MACHINE_LAB": return checks([["TRANSITIONS", Array.isArray(input.transitions) && input.transitions.length >= 3, "状态转换完整"], ["FINAL_STATE", input.final === "COMPLETED", "完成状态来自通过事件"]]);
    case "TRACE_INSPECTOR": {
      const events = Array.isArray(input.events) ? input.events : [];
      const firstFailureIndex = events.findIndex(event => record(event) && (event.type === "tool_error" || event.type === "error"));
      return checks([["TRACE_ORDER", events.length >= 3, "轨迹事件存在"], ["FIRST_FAILURE", firstFailureIndex >= 0 && input.firstFailureIndex === firstFailureIndex, "首个失败节点定位正确"], ["REPAIR_ACTION", nonblank(input.repair), "修复动作存在"]]);
    }
    case "AGENT_CONFIGURATOR": {
      const config = record(input.config) ? input.config : {};
      const result = record(input.result) ? input.result : {};
      return checks([["CONFIG_FIELDS", ["name", "role", "goal", "instructions"].every(key => nonblank(config[key])) && Array.isArray(config.inputSchema) && Array.isArray(config.outputSchema), "Agent 配置字段完整"], ["TOOLS_AND_LIMITS", Array.isArray(config.tools) && Number.isSafeInteger(config.maxSteps) && Number.isSafeInteger(config.timeout), "工具与运行限制存在"], ["RUN_RESULT", result.status === "completed" && record(result.output), "运行结果可观察"]]);
    }
    case "TOOL_CALL_LAB": {
      const call = record(input.call) ? input.call : {};
      const tools = Array.isArray(input.tools) ? input.tools : [];
      const selected = tools.find(tool => record(tool) && tool.toolId === call.toolId);
      return checks([["TOOL_DISCOVERED", Boolean(selected), "工具来自发现清单"], ["ARGS_PRESENT", record(call.args) && Object.keys(call.args).length > 0, "参数结构存在"], ["PERMISSION_DECISION", typeof input.approved === "boolean", "权限决定有记录"]]);
    }
    case "MEMORY_LAB": {
      const records = Array.isArray(input.records) ? input.records : [];
      return checks([["SCOPES", records.length >= 2 && records.every(item => record(item) && ["session", "task", "project"].includes(String(item.scope))), "记忆 scope 可区分"], ["SOURCE_STATUS", records.every(item => record(item) && nonblank(item.source) && typeof item.confirmed === "boolean"), "来源和确认状态存在"], ["QUERY", nonblank(input.query), "检索条件存在"]]);
    }
    case "SKILL_EDITOR": {
      if (!nonblank(input.raw)) return checks([["SKILL_RAW", false, "SKILL.md 为空"]]);
      const validation = validateSkill(parseSkill(String(input.raw)));
      return checks([["SKILL_VALID", validation.valid, validation.errors.join(",") || "Skill 结构有效"], ["PLAYGROUND_TASK", nonblank(input.task), "Playground 任务存在"]]);
    }
    case "MCP_INSPECTOR": {
      const messages = Array.isArray(input.messages) ? input.messages.map(String) : [];
      return checks([["MCP_LIFECYCLE", ["initialize", "tools/list", "tools/call", "resources/list", "resources/read", "prompts/list", "prompts/get"].every(method => messages.includes(method)), "MCP 生命周期消息完整"], ["ERROR_RECOVERED", input.errorRecovered === true, "参数错误已修复"], ["TRACE_PRESENT", Array.isArray(input.trace), "协议 trace 保留"]]);
    }
    case "EVAL_LAB": {
      const report = record(input.report) ? input.report : {};
      const keys = ["exactMatch", "jsonSchema", "requiredField", "semanticRule", "toolCallCorrectness", "toolSequenceCorrectness", "permissionCompliance", "artifactIntegrity"];
      return checks([["DATASET", Array.isArray(input.dataset) && input.dataset.length > 0, "dataset 有 case"], ["DETAILED_CHECKS", keys.every(key => typeof report[key] === "boolean"), "每项评价都有布尔结果"], ["ALL_CHECKS_PASS", keys.every(key => report[key] === true), "每项评价均通过"], ["SCORE", input.score === 1, "所有检查通过"]]);
    }
    case "CAPSTONE_BUILDER": {
      const required = ["requirements", "agent", "tools", "workflow", "execute", "debug", "eval", "approval", "export", "uat"];
      const steps = Array.isArray(input.steps) ? input.steps.map(String) : [];
      return checks([["CAPSTONE_STEPS", required.every(step => steps.includes(step)), "毕业流程完整"], ["CAPSTONE_ARTIFACTS", Array.isArray(input.artifacts) && input.artifacts.length >= 3, "作品文件存在"], ["INDEPENDENT_CHALLENGE", input.independentInput === true || !steps.includes("uat"), "独立验收有新输入"]]);
    }
  }
}

function buildDefinition(unitId: string): Phase32ExerciseDefinition {
  const row = PHASE32_STATUS_MATRIX.find(candidate => candidate.unitId === unitId);
  const lesson = PHASE32_LESSON_REGISTRY.find(candidate => candidate.unitId === unitId);
  if (!row || !lesson) throw new Error(`PHASE32_EXERCISE_SOURCE_MISSING:${unitId}`);
  const exerciseType = TYPE_BY_UNIT[unitId];
  const exampleInput = exampleFor(exerciseType, unitId);
  const exerciseId = lesson.operation.exerciseId;
  const negatives = negativeFixtures(exerciseType);
  const validatorSpec: ValidatorSpec = {
    unitId,
    exerciseId,
    validatorId: `phase32-validator:${unitId}`,
    inputContract: `${exerciseType} structured input for ${unitId}`,
    expectedConditions: expectedConditions(exerciseType),
    negativeFixtures: negatives,
    repairFixture: structuredClone(exampleInput),
    successFixture: structuredClone(exampleInput),
    evidenceSchema: ["attempt", "valid", "errorCode", "checks", "runId", "executionReceipt"],
    artifactSchema: ["name", "content", "masteryKey", "executionReceipt"],
    completionPolicy: "validator_pass_and_artifact",
    masteryPolicy: "independent_challenge_required",
  };
  return {
    unitId, exerciseId, exerciseType, type: exerciseType, artifactType: lesson.artifact.type,
    validationMode: isRuntimeValidatedType(exerciseType) ? "RUNTIME_EXECUTION_VALIDATED" : "STATIC_REASONING_VALIDATED",
    failureFixture: structuredClone(negatives[0].input), exampleInput, validatorSpec,
    failureFixtures: negatives.map(item => structuredClone(item.input)),
    inputSchema: { accepts: record },
    outputSchema: { accepts: (value: unknown): value is Phase32ExerciseOutput => record(value) && value.accepted === true && Array.isArray(value.checks) && record(value.artifact) },
    initialState: { status: "READY" },
    async validate(input, _state, rawContext) {
      const context = (rawContext ?? {}) as Phase32ExecutionContext;
      if (exerciseType === "PROMPT_BUILDER") {
        const sources = Array.isArray(input.sources) ? input.sources : [];
        const prompt = { goal: String(input.goal ?? ""), sources, outputSchema: Array.isArray(input.outputSchema) ? input.outputSchema.map(String) : [], constraints: Array.isArray(input.constraints) ? input.constraints.map(String) : [], format: input.format === "table" ? "table" : "brief" } as const;
        const promptChecks = validateInput(exerciseType, prompt as unknown as Phase32ExerciseInput);
        if (!promptChecks.every(item => item.passed)) return { valid: false, errorCode: "PROMPT_INPUT_CONTRACT", details: { checks: promptChecks } };
        const fixtureHash = await hashFixtureSet(prompt.sources);
        const built = await PromptBuilder.build(prompt, fixtureHash, "mock-provider-v1");
        const provider = await new MockProvider("mock-provider-v1").run(built.request, `phase32-${unitId}`);
        const validation = validateProviderResult(provider);
        const receipt: ExecutionReceipt = {
          receiptId: `receipt-${provider.runId}`, attemptId: context.attemptId ?? `attempt-${provider.runId}`, unitId, exerciseId,
          runtimeType: "MOCK_PROVIDER", runtimeVersion: provider.providerVersion, inputHash: await sha256Json(prompt), fixtureHash,
          runId: provider.runId, executionStatus: validation.valid && Boolean(provider.output) ? "COMPLETED" : "FAILED",
          outputHash: provider.semanticOutputHash, traceReference: `trace://${provider.runId}`, artifactReference: `artifact://${provider.runId}`, createdAt: new Date().toISOString(),
        };
        return validation.valid && provider.output
          ? ok(unitId, exerciseId, exerciseType, lesson.artifact.type, [...promptChecks, ...unitSpecificChecks(unitId, input), ...checks(Object.entries(validation.checks).map(([id, passed]) => [id, passed, id]))], { requestHash: provider.requestHash, semanticOutputHash: provider.semanticOutputHash, output: provider.output }, receipt)
          : { valid: false, errorCode: provider.errorCode ?? "PROMPT_PROVIDER_FAILED", details: { checks: promptChecks, provider } };
      }
      if (isRuntimeValidatedType(exerciseType)) {
        const executed = await executePhase32Runtime(unitId, exerciseId, exerciseType, input, context);
        return executed.valid
          ? ok(unitId, exerciseId, exerciseType, lesson.artifact.type, [...executed.checks, ...unitSpecificChecks(unitId, input)], executed.content, executed.receipt)
          : { valid: false, errorCode: executed.checks.find(item => !item.passed)?.id ?? "RUNTIME_VALIDATION_FAILED", details: { checks: executed.checks, receipt: executed.receipt, trace: executed.trace } };
      }
      const result = validateInput(exerciseType, input);
      const runId = `static-${unitId}-${Date.now()}`;
      const receipt: ExecutionReceipt = {
        receiptId: `receipt-${runId}`, attemptId: context.attemptId ?? `attempt-${runId}`, unitId, exerciseId, runtimeType: "STATIC_REASONING", runtimeVersion: "static-validator-v1",
        inputHash: await hashFixtureSet([{ path: `${unitId}.json`, content: JSON.stringify(input) }]), fixtureHash: context.fixtureHash ?? `fixture-${unitId}`,
        runId, executionStatus: result.every(item => item.passed) ? "COMPLETED" : "FAILED", outputHash: await hashFixtureSet([{ path: `${unitId}-checks.json`, content: JSON.stringify(result) }]),
        traceReference: `trace://${runId}`, artifactReference: `artifact://${runId}`, createdAt: new Date().toISOString(),
      };
      return ok(unitId, exerciseId, exerciseType, lesson.artifact.type, [...result, ...unitSpecificChecks(unitId, input)], { unitId, exerciseType, input, validatorId: validatorSpec.validatorId }, receipt);
    },
    evidence: state => state.attempts,
    hint: (_state, attempt) => attempt <= 1 ? `先完成「${lesson.title}」的结构化输入并保留失败证据。` : "对照失败证据中的具体字段修复，再重新运行验证器。",
    maxRetries: 3,
    completionRule: state => state.attempts.at(-1)?.valid === true,
  };
}

export const PHASE32_EXERCISE_REGISTRY: Readonly<Record<string, Phase32ExerciseDefinition>> = Object.fromEntries(
  PHASE32_STATUS_MATRIX.map(row => [row.unitId, buildDefinition(row.unitId)]),
);

export function createPhase32ExerciseEngine(): ExerciseEngine<Phase32ExerciseOutput> {
  const engine = new ExerciseEngine<Phase32ExerciseOutput>();
  for (const definition of Object.values(PHASE32_EXERCISE_REGISTRY)) engine.register(definition);
  return engine;
}
