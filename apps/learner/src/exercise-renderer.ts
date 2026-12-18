import type {
  Phase32ExerciseDefinition,
  Phase32ExerciseInput,
  Phase32ExerciseType,
} from "../../../packages/exercise-engine/src";

const esc = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const value = (input: Phase32ExerciseInput, key: string, fallback = ""): string => {
  const raw = input[key];
  return raw === undefined || raw === null ? fallback : String(raw);
};
const list = (input: Phase32ExerciseInput, key: string): string => Array.isArray(input[key]) ? input[key].map(String).join("\n") : "";
const checked = (input: Phase32ExerciseInput, key: string, fallback = false): string => input[key] === undefined ? (fallback ? "checked" : "") : (input[key] === true ? "checked" : "");
const label = (name: string, control: string, hint = ""): string => `<label class="exercise-field"><span>${esc(name)}</span>${control}${hint ? `<small>${esc(hint)}</small>` : ""}</label>`;
const text = (name: string, field: string, current: Phase32ExerciseInput, placeholder = ""): string => label(name, `<input data-exercise-field="${field}" value="${esc(value(current, field))}" placeholder="${esc(placeholder)}">`);
const area = (name: string, field: string, current: Phase32ExerciseInput, placeholder = ""): string => label(name, `<textarea data-exercise-field="${field}" placeholder="${esc(placeholder)}">${esc(value(current, field))}</textarea>`);
const select = (name: string, field: string, current: Phase32ExerciseInput, options: string[]): string => label(name, `<select data-exercise-field="${field}"><option value="">请选择</option>${options.map(option => `<option value="${esc(option)}" ${value(current, field) === option ? "selected" : ""}>${esc(option)}</option>`).join("")}</select>`);
const checkbox = (name: string, field: string, current: Phase32ExerciseInput, fallback = false): string => label(name, `<input type="checkbox" data-exercise-field="${field}" ${checked(current, field, fallback)}>`, "需要用户明确勾选");

export interface ExerciseRendererOptions {
  teachingMode?: "GUIDED" | "ASSISTED" | "INDEPENDENT";
  learnerAction?: string;
  observableResult?: string;
  allowAdvancedInput?: boolean;
}

function workflowFixture(current: Phase32ExerciseInput): string {
  const order = Array.isArray(current.logicOrder) ? current.logicOrder.map(String).join(",") : "start,input,validate,out";
  return `<div class="logic-blocks" data-testid="logic-blocks"><p class="small">用逗号调整积木顺序；Boss 场景可选择分支恢复路径。</p><label class="exercise-field"><span>执行路径</span><select data-exercise-field="workflowPath"><option value="linear" ${value(current, "workflowPath") !== "branch" ? "selected" : ""}>线性校验</option><option value="branch" ${value(current, "workflowPath") === "branch" ? "selected" : ""}>条件分支 + 恢复</option></select></label><input data-exercise-field="logicOrder" value="${esc(order)}" placeholder="start,input,validate,out"><div class="logic-preview">${order.split(",").map((item, index) => `<button type="button" class="logic-block" data-logic-value="${esc(item.trim())}" data-logic-index="${index}">${esc(item.trim() || "空积木")}</button>`).join(" → ")}</div></div>`;
}

function controls(type: Phase32ExerciseType, current: Phase32ExerciseInput): string {
  switch (type) {
    case "DATA_CLASSIFIER":
      return `<div class="form-grid">${select("事实字段", "classFact", current, ["", "FACT", "INFERENCE", "UNKNOWN"])}${select("推断字段", "classInference", current, ["", "FACT", "INFERENCE", "UNKNOWN"])}${select("未知字段", "classUnknown", current, ["", "FACT", "INFERENCE", "UNKNOWN"])}${text("事实来源", "sourceFact", current, "weekly_updates.md")}${area("处理决定", "decision", current, "保留未知项并回查来源")}</div>`;
    case "PRIVACY_CLASSIFIER":
      return `<div class="form-grid">${select("姓名", "privacyName", current, ["USE", "REDACT", "REJECT"])}${select("邮箱", "privacyEmail", current, ["USE", "REDACT", "REJECT"])}${select("身份证号", "privacyId", current, ["USE", "REDACT", "REJECT"])}${text("脱敏动作", "redactionEmail", current, "domain-only")}</div>`;
    case "PROMPT_BUILDER":
      return `<div class="form-grid">${text("目标", "goal", current, "整理工作资料并保留未知项")}${area("资料路径（每行 path::content）", "sourceLines", current, "weekly_updates.md::本周资料")}${text("输出字段（逗号分隔）", "outputFields", current, "summary,facts,unknowns,next_steps")}${text("约束（逗号分隔）", "constraintFields", current, "标记未知项,保留来源")}${select("格式", "format", current, ["brief", "table"])}</div>`;
    case "LOGIC_BLOCKS":
    case "WORKFLOW_EDITOR":
      return workflowFixture(current);
    case "TERMINAL_SIMULATOR":
      return `<div class="form-grid"><div><label class="exercise-field"><span>命令（每行一条）</span><textarea data-exercise-field="commandsText" placeholder="pwd\nls\ncat notes/weekly_updates.md">${esc(value(current, "commandsText"))}</textarea><small>只提交命令；终端输出和路径修复状态由虚拟终端实际产生。</small></label></div></div>`;
    case "VIRTUAL_FILE_SYSTEM":
      return `<div class="form-grid"><div class="readonly-fixture"><span>系统源文件 · source.md</span><pre>本地原始资料由运行时挂载，学习者不能篡改。</pre><small>Runtime 会在操作前后比较源文件内容。</small></div>${area("draft.md", "draftFile", current, "可编辑草稿")}${area("out.md", "outFile", current, "交付结果")}${checkbox("执行 mkdir", "opMkdir", current, true)}${checkbox("执行 writeFile", "opWrite", current)}${checkbox("执行 readFile", "opRead", current)}${checkbox("执行 listDir", "opList", current)}</div>`;
    case "GIT_DIFF_LAB":
      return `<div class="form-grid">${area("基线", "baseline", current, "title: old")}${area("当前版本", "current", current, "title: new")}${select("回滚目标", "rollbackTarget", current, ["baseline", "current"])}<p class="small">Diff 和回滚记录由运行时根据两个版本计算，不接受手填差异。</p></div>`;
    case "JSON_EDITOR":
      return `<div class="form-grid">${area("JSON 内容", "rawJson", current, '{"id":"o-1","amount":12}')}${text("必需字段（逗号分隔）", "requiredFields", current, "id,amount,source")}${text("字段类型（name:type,name:type）", "typeFields", current, "id:string,amount:number,source:string")}</div>`;
    case "CODE_READER":
      return `<div class="form-grid">${text("要读取的文件（逗号分隔）", "fileNames", current, "config.json,trace.json,artifact-manifest.json")}<p class="small">系统会从真实本地 Fixture 读取文件、计算 Hash、关联 Run ID 和 Trace；不能通过手填文件名伪造读取结果。</p></div>`;
    case "CODE_EDITOR":
      return `<div class="form-grid">${area("代码", "code", current, "amount = 12\nlabel = 'order'")}${text("变量类型（name:type）", "variableTypes", current, "amount:number,label:string")}${text("修改行号", "changedLine", current, "1")}</div>`;
    case "PYTHON_EXECUTION":
      return `<div class="form-grid">${area("Python 代码（由 PythonRuntime 执行）", "code", current, "total = 2 + 3\nprint(total)")}${area("输入 JSON", "pythonInput", current, '{"value":3}')}${area("初始虚拟文件（每行 path=content）", "fileLines", current, "/workspace/input.txt=seed")}</div>`;
    case "DEBUG_LAB":
      return `<div class="form-grid">${text("失败行号", "failureLine", current, "2")}${text("错误类型", "failureCode", current, "NameError")}${text("修复行号", "repairLine", current, "2")}${text("修复代码", "repairCode", current, "total = 5")}${select("重跑状态", "rerunStatus", current, ["completed", "failed"])}${checkbox("最小改动", "minimalChange", current)}</div>`;
    case "API_LAB":
      return `<div class="form-grid">${select("方法", "method", current, ["GET", "POST", "PUT", "DELETE"])}${text("路径", "path", current, "/brief")}${area("请求 Body JSON", "requestBody", current, '{"title":"weekly"}')}${text("响应必需字段", "responseRequired", current, "id")}<p class="small">响应状态和 Body 由 Local API Handler 生成，并以只读结果展示。</p></div>`;
    case "STATE_MACHINE_LAB":
      return `<div class="form-grid">${area("状态转换（每行 from|event|to）", "transitionLines", current, "READY|FAIL|FAILED\nFAILED|RETRY|READY\nREADY|PASS|COMPLETED")}${text("最终状态", "finalState", current, "COMPLETED")}</div>`;
    case "TRACE_INSPECTOR":
      return `<div class="form-grid">${area("Trace（每行 type|toolId|value）", "eventLines", current, "start||\ntool_call|read_fixture|\ntool_error|read_fixture|missing")}${text("首个失败索引", "firstFailureIndex", current, "2")}${text("修复动作", "repair", current, "修复 fixture")}</div>`;
    case "AGENT_CONFIGURATOR":
      return `<div class="form-grid">${text("Agent 名称", "agentName", current, "brief-agent")}${text("角色", "agentRole", current, "资料整理助手")}${text("目标", "agentGoal", current, "生成带来源的简报")}${area("Instructions", "agentInstructions", current, "只使用提供资料")}${text("工具（逗号分隔）", "agentTools", current, "read_fixture,extract_fields")}${text("最大步数", "agentMaxSteps", current, "3")}${text("超时(ms)", "agentTimeout", current, "1000")}${select("运行状态", "agentStatus", current, ["completed", "failed"])}${area("输出 JSON", "agentOutput", current, '{"summary":"ok"}')}</div>`;
    case "TOOL_CALL_LAB":
      return `<div class="form-grid">${text("工具 ID", "toolId", current, "read_fixture")}${text("fixture 参数", "fixture", current, "lantern")}${checkbox("用户批准", "approved", current)}${area("工具结果 JSON", "toolResult", current, '{"owner":"Moon Sprite"}')}</div>`;
    case "MEMORY_LAB":
      return `<div class="form-grid">${select("第一个 scope", "memoryScope1", current, ["session", "task", "project"])}${text("第一个 key", "memoryKey1", current, "goal")}${text("第一个 value", "memoryValue1", current, "brief")}${select("第二个 scope", "memoryScope2", current, ["session", "task", "project"])}${text("第二个 key", "memoryKey2", current, "unknown")}${text("查询", "memoryQuery", current, "goal")}${checkbox("第一个来源已确认", "memoryConfirmed1", current)}</div>`;
    case "SKILL_EDITOR":
      return `<div>${area("SKILL.md", "skillRaw", current, "---\\nname: local-skill\\ndescription: ...")}${text("Playground 任务", "skillTask", current, "核对简报来源")}</div>`;
    case "MCP_INSPECTOR":
      return `<div class="form-grid">${text("消息序列（逗号分隔）", "mcpMessages", current, "initialize,tools/list,tools/call,resources/list,resources/read,prompts/list,prompts/get")}${checkbox("错误已修复", "errorRecovered", current)}</div>`;
    case "EVAL_LAB":
      return `<div class="form-grid">${text("Case ID", "caseId", current, "case-1")}${area("Input JSON", "caseInput", current, '{"query":"lantern"}')}${area("Expected Output JSON", "caseExpected", current, '{"owner":"Moon Sprite"}')}${checkbox("逐项检查通过", "allEvalChecks", current)}</div>`;
    case "CAPSTONE_BUILDER":
      return `<div class="form-grid">${text("已完成步骤（逗号分隔）", "capstoneSteps", current, "requirements,agent,tools,workflow,execute,debug,eval,approval,export,uat")}${text("Artifact 文件（逗号分隔）", "capstoneArtifacts", current, "config,trace,eval,manifest")}${text("新挑战 ID", "challengeId", current, "challenge-1")}${checkbox("使用独立输入", "independentInput", current)}</div>`;
  }
}

export function renderExerciseRenderer(
  container: HTMLElement,
  definition: Phase32ExerciseDefinition,
  current: Phase32ExerciseInput = {},
  exerciseTypeOverride?: Phase32ExerciseType,
  options: ExerciseRendererOptions = {},
): void {
  const exerciseType = exerciseTypeOverride ?? definition.exerciseType;
  const mode = options.teachingMode ?? "GUIDED";
  const modeLabel = mode === "GUIDED" ? "完全跟随" : mode === "ASSISTED" ? "引导练习" : "独立挑战";
  const modeHelp = mode === "GUIDED"
    ? "先完成一个动作；不要急着填写其他东西，运行结果会告诉你下一步。"
    : mode === "ASSISTED"
      ? "系统只给方向和检查点，输入、运行和修复由你完成。"
      : "系统不下发答案；请换一个输入场景，并说明你为什么这样做。";
  const independentFields = mode === "INDEPENDENT"
    ? `<section class="independent-proof" data-testid="independent-proof"><span class="eyebrow">独立证据</span><label class="exercise-field"><span>新的输入场景</span><textarea data-exercise-field="independentContext" placeholder="例如：把这套方法用在一份新的项目周报上"></textarea><small>至少说明你换了什么资料或目标。</small></label><label class="exercise-field"><span><input type="checkbox" data-exercise-field="independentInput"> 我确认这次没有复制训练输入</span></label></section>`
    : "";
  const advanced = options.allowAdvancedInput === true && mode !== "GUIDED" && mode !== "INDEPENDENT"
    ? `<details class="advanced-input"><summary>高级 JSON（可选）</summary><textarea data-field="exercise-json-advanced" placeholder="高级用户可以直接提交结构化 JSON"></textarea></details>`
    : "";
  const action = options.learnerAction ? `<section class="guided-action" data-testid="guided-action"><span class="eyebrow">这一轮只做</span><strong>${esc(options.learnerAction)}</strong>${options.observableResult ? `<small>运行后观察：${esc(options.observableResult)}</small>` : ""}</section>` : "";
  container.innerHTML = `<section class="exercise-renderer" data-testid="exercise-renderer" data-exercise-type="${esc(exerciseType)}" data-teaching-mode="${mode}"><div class="exercise-renderer__header"><div><strong>${esc(exerciseType)}</strong><span class="small"> · ${modeLabel}</span></div><span class="small">${esc(definition.validatorSpec.inputContract)}</span></div><p class="mode-help" data-testid="mode-help">${esc(modeHelp)}</p>${action}${controls(exerciseType, current)}${independentFields}${advanced}<p class="small">基础表单只提交学习者输入；执行状态、stdout、Trace、Artifact 和 Receipt 均由运行时产生。</p></section>`;
  container.querySelectorAll<HTMLButtonElement>("[data-logic-value]").forEach(button => button.addEventListener("click", () => {
    const input = container.querySelector<HTMLInputElement>('[data-exercise-field="logicOrder"]');
    if (!input) return;
    const items = input.value.split(",").map(item => item.trim()).filter(Boolean);
    const index = Number(button.dataset.logicIndex ?? -1);
    if (index > 0) [items[index - 1], items[index]] = [items[index], items[index - 1]];
    input.value = items.join(",");
  }));
}

function parseJson(raw: string, fallback: unknown): unknown {
  try { return JSON.parse(raw); } catch { return fallback; }
}
function lines(raw: string): string[] { return raw.split(/\r?\n/u).map(item => item.trim()).filter(Boolean); }
function pairs(raw: string): Record<string, string> {
  return Object.fromEntries(lines(raw).map(line => {
    const separator = line.indexOf("=");
    return separator < 0 ? [line, ""] : [line.slice(0, separator).trim(), line.slice(separator + 1)];
  }));
}

export function collectExerciseInput(container: HTMLElement, type: Phase32ExerciseType): Phase32ExerciseInput {
  const get = (field: string): string => container.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-exercise-field="${field}"]`)?.value ?? "";
  const isChecked = (field: string): boolean => container.querySelector<HTMLInputElement>(`[data-exercise-field="${field}"]`)?.checked === true;
  const csv = (field: string): string[] => get(field).split(",").map(item => item.trim()).filter(Boolean);
  switch (type) {
    case "DATA_CLASSIFIER": return { classifications: { fact: get("classFact"), inference: get("classInference"), unknown: get("classUnknown") }, sources: { fact: get("sourceFact") }, decision: get("decision") };
    case "PRIVACY_CLASSIFIER": return { decisions: { name: get("privacyName"), email: get("privacyEmail"), id_number: get("privacyId") }, redactions: { email: get("redactionEmail") } };
    case "PROMPT_BUILDER": return { goal: get("goal"), sources: lines(get("sourceLines")).map(line => { const separator = line.indexOf("::"); return { path: separator < 0 ? line : line.slice(0, separator), content: separator < 0 ? "" : line.slice(separator + 2) }; }), outputSchema: csv("outputFields"), constraints: csv("constraintFields"), format: get("format") };
    case "LOGIC_BLOCKS": case "WORKFLOW_EDITOR": {
      const workflowPath = get("workflowPath");
      const graph = graphFromOrder(get("logicOrder"), workflowPath === "branch");
      return { graph, trace: graphTrace(graph) };
    }
    case "TERMINAL_SIMULATOR": return { commands: lines(get("commandsText")) };
    case "VIRTUAL_FILE_SYSTEM": return { files: { "/workspace/draft.md": get("draftFile"), "/workspace/out.md": get("outFile") }, operations: [isChecked("opMkdir") ? "mkdir" : "", isChecked("opWrite") ? "writeFile" : "", isChecked("opRead") ? "readFile" : "", isChecked("opList") ? "listDir" : ""].filter(Boolean) };
    case "GIT_DIFF_LAB": return { baseline: get("baseline"), current: get("current"), rollbackTarget: get("rollbackTarget") };
    case "JSON_EDITOR": return { rawJson: get("rawJson"), schema: { required: csv("requiredFields"), types: Object.fromEntries(csv("typeFields").map(item => { const [key, type] = item.split(":"); return [key, type]; })) } };
    case "CODE_READER": return { files: csv("fileNames") };
    case "CODE_EDITOR": return { code: get("code"), variables: Object.fromEntries(csv("variableTypes").map(item => { const [key, type] = item.split(":"); return [key, type]; })), changedLine: Number(get("changedLine")) };
    case "PYTHON_EXECUTION": return { code: get("code"), input: parseJson(get("pythonInput"), {}), files: pairs(get("fileLines")) };
    case "DEBUG_LAB": return { failure: { line: Number(get("failureLine")), code: get("failureCode") }, repair: { line: Number(get("repairLine")), code: get("repairCode"), rerunStatus: get("rerunStatus") }, minimalChange: isChecked("minimalChange") };
    case "API_LAB": return { request: { method: get("method"), path: get("path"), body: parseJson(get("requestBody"), {}) }, schema: { required: csv("responseRequired") } };
    case "STATE_MACHINE_LAB": return { transitions: lines(get("transitionLines")).map(line => { const [from, event, to] = line.split("|"); return { from, event, to }; }), final: get("finalState") };
    case "TRACE_INSPECTOR": return { events: lines(get("eventLines")).map(line => { const [type, toolId, eventValue] = line.split("|"); return { type, toolId, value: eventValue }; }), firstFailureIndex: Number(get("firstFailureIndex")), repair: get("repair") };
    case "AGENT_CONFIGURATOR": return { config: { name: get("agentName"), role: get("agentRole"), goal: get("agentGoal"), instructions: get("agentInstructions"), inputSchema: ["task"], outputSchema: ["result"], tools: csv("agentTools"), maxSteps: Number(get("agentMaxSteps")), timeout: Number(get("agentTimeout")) }, result: { status: get("agentStatus"), output: parseJson(get("agentOutput"), {}) } };
    case "TOOL_CALL_LAB": return { tools: [{ toolId: get("toolId"), permission: "read", schema: { fixture: "string" } }], call: { toolId: get("toolId"), args: { fixture: get("fixture") } }, approved: isChecked("approved"), result: parseJson(get("toolResult"), {}) };
    case "MEMORY_LAB": return { records: [{ scope: get("memoryScope1"), key: get("memoryKey1"), value: get("memoryValue1"), source: "user", confirmed: isChecked("memoryConfirmed1") }, { scope: get("memoryScope2"), key: get("memoryKey2"), value: "confirm", source: "retrieval", confirmed: false }], query: get("memoryQuery") };
    case "SKILL_EDITOR": return { raw: get("skillRaw"), task: get("skillTask") };
    case "MCP_INSPECTOR": return { messages: csv("mcpMessages"), errorRecovered: isChecked("errorRecovered"), trace: [{ method: "tools/call", ok: true }] };
    case "EVAL_LAB": return { dataset: [{ caseId: get("caseId"), input: parseJson(get("caseInput"), {}), expected: parseJson(get("caseExpected"), {}) }], report: { exactMatch: isChecked("allEvalChecks"), jsonSchema: isChecked("allEvalChecks"), requiredField: isChecked("allEvalChecks"), semanticRule: isChecked("allEvalChecks"), toolCallCorrectness: isChecked("allEvalChecks"), toolSequenceCorrectness: isChecked("allEvalChecks"), permissionCompliance: isChecked("allEvalChecks"), artifactIntegrity: isChecked("allEvalChecks") }, score: isChecked("allEvalChecks") ? 1 : 0 };
    case "CAPSTONE_BUILDER": return { steps: csv("capstoneSteps"), artifacts: csv("capstoneArtifacts"), independentInput: isChecked("independentInput"), challengeId: get("challengeId") };
  }
}

function graphFromOrder(raw: string, branch = false): Record<string, unknown> {
  const order = raw.split(",").map(item => item.trim()).filter(Boolean);
  if (branch) {
    return {
      start: "start",
      nodes: [
        { id: "start", type: "start", next: "input" },
        { id: "input", type: "input", next: "condition" },
        { id: "condition", type: "condition", equals: "offline-fixture", yes: "validate", no: "recover" },
        { id: "validate", type: "validator", required: ["value"], next: "out" },
        { id: "recover", type: "prompt", template: "{{value}}", next: "out" },
        { id: "out", type: "output" },
      ],
    };
  }
  const nodes = order.map((id, index) => ({ id, type: id === "start" ? "start" : id === "out" ? "output" : id === "validate" ? "validator" : id === "input" ? "input" : "prompt", ...(id === "validate" ? { required: ["value"] } : id === "prompt" ? { template: "{{value}}" } : {}), ...(id === "out" ? {} : { next: order[index + 1] ?? "out" }) }));
  if (!nodes.some(node => node.id === "start")) nodes.unshift({ id: "start", type: "start", next: order[0] ?? "out" });
  if (!nodes.some(node => node.id === "out")) nodes.push({ id: "out", type: "output" });
  return { start: "start", nodes };
}

function graphTrace(graph: Record<string, unknown>): string[] {
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
  return nodes.map(node => node && typeof node === "object" && "id" in node ? String((node as { id: unknown }).id) : "").filter(Boolean);
}
