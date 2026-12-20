/**
 * Agent 新手村 3.2.3 learning-product contracts.
 *
 * 3.2.2 put a single next action on every historical Unit.  This layer makes
 * the body of that action executable for a true beginner: a concrete input,
 * observable result, a failure ladder, a repair, an acceptance check and a
 * bridge to the next concept.  It deliberately keeps the old Unit ids as the
 * persistence boundary instead of creating a second course.
 */
import { PHASE301_UNIT_ORDER, getPhase301TeachingFlow, type Phase301StageId } from "./phase301-curriculum";
import { PHASE321_UNIT_REVIEW } from "./phase321-course-quality";
import { PHASE322_NOVICE_ACTION_CARDS } from "./phase322-product";
import type { LessonContent } from "./content-types";

export const PHASE323_RELEASE_VERSION = "3.2.3" as const;
export const PHASE323_PRODUCT_VERSION = "agent-village-3.2.3-product-v1" as const;
export const PHASE323_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.2.3" as const;

export type Phase323FailureLevel = "FIRST_FAILURE" | "SECOND_FAILURE" | "STUCK" | "COMPLETED";

export interface Phase323LessonBody {
  unitId: string;
  order: number;
  stageId: Phase301StageId;
  problem: string;
  whyNow: string;
  plainConcept: string;
  lifeExample: string;
  firstTerm: string;
  input: string;
  actionSteps: readonly string[];
  expectedResult: string;
  failureLadder: Readonly<Record<Phase323FailureLevel, string>>;
  repairSteps: readonly string[];
  independentChallenge: string;
  acceptance: string;
  agentUse: string;
  nextBridge: string;
}

export interface Phase323AgentScenario {
  id: "file-organizer" | "data-processor" | "brief-researcher";
  title: string;
  beginnerGoal: string;
  input: Record<string, unknown>;
  config: {
    name: string;
    role: string;
    goal: string;
    task: string;
    instructions: string;
    tools: readonly string[];
    memory: "session" | "task" | "project";
    maxSteps: number;
    outputSchema: string;
  };
  expectedTrace: readonly string[];
  expectedOutput: string;
  commonFailure: string;
  minimalRepair: string;
  independentTransfer: string;
}

export interface Phase323WorkflowScenario {
  id: "file-intake" | "data-check" | "brief-search";
  title: string;
  templateId: "WF01" | "WF02" | "WF03";
  beginnerGoal: string;
  input: Record<string, unknown>;
  expectedTrace: readonly string[];
  expectedOutput: string;
  commonFailure: string;
  minimalRepair: string;
  independentTransfer: string;
}

export interface Phase323ProjectScenario {
  id: "work-brief" | "python-cleaning" | "local-agent";
  title: string;
  input: string;
  operation: string;
  output: string;
  acceptance: string;
  independent: string;
}

const reviewByUnit = new Map(PHASE321_UNIT_REVIEW.map(item => [item.unitId, item]));
const actionByUnit = new Map(PHASE322_NOVICE_ACTION_CARDS.map(item => [item.unitId, item]));

const EXPLICIT_BODY_OVERRIDES: Record<string, Partial<Phase323LessonBody>> = {
  m0_ai_boundary: {
    problem: "你需要把一段看起来很完整的 AI 文字，拆成可以相信、需要推断、还要核对的部分。",
    plainConcept: "AI 可以重组已有文字，但它不会因为语气肯定就自动拥有证据。",
    input: "三条带来源的待办资料和一张空白的“事实 / 推断 / 未知”表。",
    actionSteps: ["打开三条本地资料", "给第一条选择事实、推断或未知", "填写来源并保存，再检查未知项"],
    expectedResult: "每条断言都有分类和来源；没有来源的句子保持 UNKNOWN。",
    repairSteps: ["找到没有来源的断言", "改成 UNKNOWN 或补回原文位置", "重新验证，不把修复当成新事实"],
    acceptance: "三条记录都有分类、来源和处理理由，且没有无来源的 FACT。",
  },
  m0_prompt_context: {
    problem: "同一个任务每次说法不同，结果就难以复查和复用。",
    plainConcept: "Prompt 是给任务的输入说明；结构化上下文把目标、材料、输出和限制分开。",
    input: "一份会议记录、目标字段 summary/facts/unknowns 和一个输出格式选择。",
    actionSteps: ["填写任务目标", "选择资料和输出字段", "分别运行 brief 与 table 并比较请求记录"],
    expectedResult: "两次运行只改变格式字段；目标、资料和输出 schema 仍然可追踪。",
    repairSteps: ["检查 output schema 是否为空", "确认格式是唯一变化", "重新运行并比较 requestHash"],
    acceptance: "两次请求都有完整输入契约，差异能解释为格式变化。",
  },
  m0_verify: {
    problem: "格式看起来正确的简报，仍可能包含没有来源的事实。",
    plainConcept: "结构检查证明格式，来源核验才检查事实是否被材料支持。",
    input: "一份带字段和来源的本地简报，以及三条原始材料。",
    actionSteps: ["先看字段检查", "回到材料定位第一条事实", "记录通过、冲突或未知，再提交审阅"],
    expectedResult: "结构结果和事实审阅结果分开展示，冲突不会被 PASS 掩盖。",
    repairSteps: ["定位冲突句子的来源", "改写为有范围的表达或标记未知", "重新提交来源审阅"],
    acceptance: "审阅记录同时包含字段检查、来源位置和修订决定。",
  },
  m0_privacy: {
    problem: "资料还没开始处理，敏感字段已经可能进入上下文。",
    plainConcept: "最小披露是只提供完成任务所必需的信息；脱敏不能替代删除不必要字段。",
    input: "包含姓名、电话、订单状态和客户编号的样例记录。",
    actionSteps: ["把字段分为必要、可替换、禁止", "用客户A替换直接身份信息", "运行脱敏副本并查看请求内容"],
    expectedResult: "请求只包含必要字段和稳定代号，原始资料仍保持不变。",
    repairSteps: ["找出仍进入请求的禁止字段", "删除或替换该字段", "重新运行并核对输入快照"],
    acceptance: "禁止字段不出现在请求，工作副本和原始文件都能被区分。",
  },
  m1_terminal: {
    problem: "文件操作失败时，初学者通常不知道自己当前在哪个目录。",
    plainConcept: "路径是文件地址；相对路径从当前目录开始，绝对路径从根位置开始。",
    input: "虚拟工作目录、notes 子目录和一份 weekly_updates.md。",
    actionSteps: ["查看当前路径", "列出目录并创建 working-copy", "切换目录后用正确路径读取文件"],
    expectedResult: "终端显示 pwd、文件清单和读取内容，源文件没有被覆盖。",
    repairSteps: ["重新执行 pwd", "逐层列出目录", "只修正路径的一段后重试"],
    acceptance: "相对路径和绝对路径都能指向同一文件，并保留一次失败记录。",
  },
  m1_files: {
    problem: "如果直接修改原始资料，后面的结果无法比较和恢复。",
    plainConcept: "文件名是标识，路径是位置，内容是数据；source、working 和 output 应该分工。",
    input: "一份只读 source 文件、一个 working-copy 和空的 output 文件。",
    actionSteps: ["打开 source 但不编辑", "复制到 working-copy", "只改副本并写出 output"],
    expectedResult: "源文件保持原文，副本产生差异，输出文件带有来源位置。",
    repairSteps: ["比较源文件和当前文件", "把误改恢复到 source", "从副本重新生成 output"],
    acceptance: "source 未改变，working-copy 和 output 路径、内容、来源清晰。",
  },
  m1_artifact: {
    problem: "只保存最后一句答案，别人无法重开你的工作。",
    plainConcept: "Artifact 是一次运行的可重开作品，至少需要输入、配置、结果、Trace 和 Hash。",
    input: "一个本地小任务、运行结果和作品 manifest 模板。",
    actionSteps: ["运行一次小任务", "保存输入、结果和 Trace", "导出 manifest 后重新导入验证"],
    expectedResult: "作品清单显示 runId、文件名、Hash 和完整性状态。",
    repairSteps: ["查看 manifest 缺少的文件", "补齐文件并重新计算 Hash", "再次导入，不覆盖旧失败证据"],
    acceptance: "删除任意必要文件时导入会失败；完整 Bundle 可以重新打开。",
  },
  m2_state: {
    problem: "按钮变色不是掌握证据，真正需要知道的是每个事件如何改变状态。",
    plainConcept: "状态是事件重放后的结果；同一个完成事件重复到达不能重复授予奖励。",
    input: "READY 状态、一次失败事件和一次修复后的完成事件。",
    actionSteps: ["列出初始状态", "按顺序提交失败和修复事件", "重复完成事件并观察投影"],
    expectedResult: "失败证据保留，修复后才进入完成，重复事件不会重复增加 XP。",
    repairSteps: ["找到非法状态转换", "删除伪造完成事件", "按时间顺序重新播放记录"],
    acceptance: "状态、事件顺序和幂等结果都能在记录中解释。",
  },
  m2_control_flow: {
    problem: "流程没有分支说明时，坏输入会被误当成正常结果。",
    plainConcept: "条件选择路径，循环必须有次数或停止条件；所有路径都要到达验证或输出。",
    input: "下雨 / 不下雨两组输入和一个带 yes/no 分支的流程。",
    actionSteps: ["先预测两条路径", "运行第一组输入", "运行第二组输入并比较 Trace"],
    expectedResult: "Trace 只高亮实际经过的分支，未执行分支不会被伪造。",
    repairSteps: ["检查条件方向", "检查边界值和连接", "只修一条边后重跑另一组输入"],
    acceptance: "所有节点可达、所有路径有终点、两组输入结果符合预测。",
  },
  m2_function_io: {
    problem: "重复步骤没有输入输出边界时，错误会藏在打印文本里。",
    plainConcept: "函数接收参数并返回值；成功和失败都应该有结构化返回。",
    input: "一个加一函数、数字输入和故意传入的错误类型。",
    actionSteps: ["运行正常数字", "查看返回值", "传入错误类型并阅读结构化错误"],
    expectedResult: "工作台分别展示参数、步骤、返回值和错误位置。",
    repairSteps: ["核对参数名称", "检查调用位置和 return", "只修一个契约问题后再次运行"],
    acceptance: "成功和失败返回都具有可被验证的字段。",
  },
  m2_trace: {
    problem: "最后一条报错经常只是结果，不是第一个真正失败的位置。",
    plainConcept: "Trace 是按时间排列的公开事件；调试从首个可证实的偏离开始。",
    input: "包含输入、工具调用、工具结果、错误和重试的失败 Trace。",
    actionSteps: ["按顺序读事件", "标出首个偏离预期的步骤", "只修该步骤并比较新旧 Trace"],
    expectedResult: "系统显示首个失败的输入、输出、诊断和重试结果。",
    repairSteps: ["保留原 Trace", "修改首个异常输入或权限", "重新运行并确认后续错误是否消失"],
    acceptance: "首个失败、修复动作和新 Trace 可以通过 runId 关联。",
  },
};

function bodyFor(unitId: string, order: number): Phase323LessonBody {
  const review = reviewByUnit.get(unitId);
  const action = actionByUnit.get(unitId);
  const flow = getPhase301TeachingFlow(unitId);
  if (!review || !action) throw new Error(`PHASE323_LESSON_SOURCE_MISSING:${unitId}`);
  const override = EXPLICIT_BODY_OVERRIDES[unitId] ?? {};
  const steps = override.actionSteps ?? [
    `先读懂本关输入：${action.firstAction}`,
    ...(flow.guidedOperation.length ? flow.guidedOperation.slice(0, 2) : [action.firstAction]),
    "运行一次并把结果写入本地记录",
  ];
  return {
    unitId,
    order,
    stageId: flow.stageId,
    problem: override.problem ?? `${review.title} 解决一个真实工作中的小问题：${review.everydayExample}`,
    whyNow: override.whyNow ?? review.why,
    plainConcept: override.plainConcept ?? review.firstTerm,
    lifeExample: override.lifeExample ?? review.everydayExample,
    firstTerm: override.firstTerm ?? review.firstTerm,
    input: override.input ?? `使用本关提供的本地样例，先处理一份输入：${action.firstAction}`,
    actionSteps: steps,
    expectedResult: override.expectedResult ?? action.expectedObservation,
    failureLadder: {
      FIRST_FAILURE: `第一次失败：先指出发生位置，再检查 ${review.firstTerm} 相关输入，不直接给完整答案。`,
      SECOND_FAILURE: `第二次失败：按步骤检查“输入 → 动作 → 结果”，只修改最小的一处：${review.failureRepair}`,
      STUCK: `多次失败：展示最小可运行示例，先完成一个小变体，再回到原任务：${action.minimalRepair}`,
      COMPLETED: `完成后：更换一份没有见过的输入，保留新的 runId、Trace 和 Artifact，解释你为什么这样做。`,
    },
    repairSteps: override.repairSteps ?? [
      `定位错误发生的位置：${review.firstTerm}`,
      `做一个最小修改：${action.minimalRepair}`,
      "重新运行并比较失败记录与新结果",
    ],
    independentChallenge: override.independentChallenge ?? action.independentTransfer,
    acceptance: override.acceptance ?? `运行结果满足“${review.observableResult}”，并且能用新的输入再次验证。`,
    agentUse: flow.agentUse,
    nextBridge: action.nextBridge,
  };
}

export const PHASE323_LESSON_BODIES: readonly Phase323LessonBody[] = PHASE301_UNIT_ORDER.map((unitId, index) => bodyFor(unitId, index + 1));

export function phase323LessonBody(unitId: string): Phase323LessonBody {
  const body = PHASE323_LESSON_BODIES.find(item => item.unitId === unitId);
  if (!body) throw new Error(`PHASE323_UNIT_UNKNOWN:${unitId}`);
  return structuredClone(body);
}

export const PHASE323_AGENT_SCENARIOS: readonly Phase323AgentScenario[] = [
  {
    id: "file-organizer",
    title: "A · 文件整理 Agent",
    beginnerGoal: "读取一份本地资料，提取字段，生成可重开的文件结果。",
    input: { fixture: "lantern", fields: ["count"], task: "整理文件中的数量", artifactName: "file-organizer.json" },
    config: { name: "file-organizer", role: "本地文件整理助手", goal: "只读取本地资料并提取字段", task: "整理 lantern 资料", instructions: "只使用提供资料并保留证据", tools: ["read_fixture", "extract_fields", "write_artifact"], memory: "session", maxSteps: 5, outputSchema: "summary,sources" },
    expectedTrace: ["model_decision", "tool_call:read_fixture", "tool_result:read_fixture", "tool_call:extract_fields", "tool_result:extract_fields", "tool_call:write_artifact", "completed"],
    expectedOutput: "结果包含提取字段、来源和 file-organizer.json Artifact。",
    commonFailure: "把 write_artifact 放进允许工具，却没有为输入提供 fixture 或 fields。",
    minimalRepair: "先补 fixture 和 fields，再重新运行；不要同时修改工具权限和任务。",
    independentTransfer: "换一份本地资料，自己选择一个字段并说明来源。",
  },
  {
    id: "data-processor",
    title: "B · 数据处理 Agent",
    beginnerGoal: "让 Agent 调用计算工具，并把处理结果保存为证据。",
    input: { values: [3, 5, 7], task: "计算三笔数据的总和", artifactName: "data-processor.json" },
    config: { name: "data-processor", role: "数据处理助手", goal: "计算本地数据并保留运行证据", task: "计算三笔数据的总和", instructions: "先校验输入，再使用计算工具", tools: ["calculate", "write_artifact"], memory: "task", maxSteps: 4, outputSchema: "total,inputs,trace" },
    expectedTrace: ["model_decision", "tool_call:calculate", "tool_result:calculate", "tool_call:write_artifact", "completed"],
    expectedOutput: "结果包含数值总和、输入数组和 data-processor.json Artifact。",
    commonFailure: "把数字写成文字，或允许了 read_fixture 却没有提供 values。",
    minimalRepair: "只把输入改成数字数组，再运行并比较 Trace。",
    independentTransfer: "换一组不少于三项的新数字，预测结果后再运行。",
  },
  {
    id: "brief-researcher",
    title: "C · 信息收集与结构化简报 Agent",
    beginnerGoal: "检索本地资料，把结果保存成带来源的结构化简报。",
    input: { query: "lantern", task: "查找 lantern 资料并生成简报", artifactName: "brief-researcher.json" },
    config: { name: "brief-researcher", role: "信息收集与简报助手", goal: "检索本地资料并生成带来源的简报", task: "查找 lantern 资料并生成简报", instructions: "只引用检索结果；找不到时明确写未知", tools: ["search_fixture", "write_artifact"], memory: "project", maxSteps: 4, outputSchema: "summary,sources,unknowns" },
    expectedTrace: ["model_decision", "tool_call:search_fixture", "tool_result:search_fixture", "tool_call:write_artifact", "completed"],
    expectedOutput: "结果包含检索命中、来源和 brief-researcher.json Artifact。",
    commonFailure: "把没有命中的内容写成事实，或者把 query 留空。",
    minimalRepair: "先补一个明确 query，并把没有命中的结论标成 unknown。",
    independentTransfer: "换一个本地 query，比较命中、未命中和来源字段。",
  },
];

export const PHASE323_WORKFLOW_SCENARIOS: readonly Phase323WorkflowScenario[] = [
  { id: "file-intake", title: "A · 文件资料接收", templateId: "WF01", beginnerGoal: "按输入 → 读取 → 输出的顺序整理资料。", input: { fixture: "lantern" }, expectedTrace: ["node:start", "node:input", "tool_call:read_fixture", "tool_result:read_fixture", "completed"], expectedOutput: "输出本地资料内容，Trace 能解释读取发生在哪里。", commonFailure: "把 input 节点和 read 节点跳过，直接连接 output。", minimalRepair: "恢复 start → input → read → out 的连接，再运行。", independentTransfer: "换成另一份本地资料，并保留相同的输入输出契约。" },
  { id: "data-check", title: "B · 数据计算与校验", templateId: "WF02", beginnerGoal: "让计算节点接收数据并观察结果如何传递到输出。", input: { values: [2, 3] }, expectedTrace: ["node:start", "tool_call:calculate", "tool_result:calculate", "completed"], expectedOutput: "输出计算结果；修改 values 后结果随输入变化。", commonFailure: "修改了输入却没有保存到 calculate 节点参数。", minimalRepair: "只修改 calculate.args.values，再校验并重跑。", independentTransfer: "输入一组新的数字，先预测总和，再比较实际结果。" },
  { id: "brief-search", title: "C · 检索与结构化简报", templateId: "WF03", beginnerGoal: "让检索结果进入下一步，并保留来源证据。", input: { query: "lantern" }, expectedTrace: ["node:start", "tool_call:search_fixture", "tool_result:search_fixture", "completed"], expectedOutput: "输出检索结果；query 改变时命中内容和 Trace 发生相应变化。", commonFailure: "把搜索结果当成最终事实，没有保留 query 和来源。", minimalRepair: "补上 query 和 output 节点，再重新运行并查看 Trace。", independentTransfer: "换一个 query，记录命中或未命中的证据。" },
];

export const PHASE323_PROJECT_SCENARIOS: readonly Phase323ProjectScenario[] = [
  { id: "work-brief", title: "A · 个人工作资料助手", input: "会议记录、项目笔记和周报材料", operation: "读取资料 → 区分事实/未知 → 生成结构化简报", output: "brief、facts、unknowns、next_steps 与来源文件", acceptance: "新目标和新资料也能通过独立验收，结果带 Artifact Hash", independent: "换一份自己的会议记录，不复制训练输入" },
  { id: "python-cleaning", title: "B · Python 数据处理工具", input: "带有效、重复和 invalid 行的 CSV", operation: "读取 → 清洗 → 警告 → 汇总 → 输出 CSV/JSON", output: "cleaned.csv、summary.json、warnings 和 stdout", acceptance: "新 CSV 的清洗、警告、汇总与参考结果一致", independent: "换一组订单数据并说明重复与坏行如何处理" },
  { id: "local-agent", title: "C · 个人 AI Agent", input: "主题、任务、工具权限和本地资料", operation: "配置 Agent → 调用工具 → 记录 Trace → Workflow/Eval 验收", output: "配置、Trace、Workflow、评估报告和作品 Bundle", acceptance: "新主题、新任务通过独立运行，未批准动作不会伪造成功", independent: "换一个任务并自己解释工具选择与失败修复" },
];

export function phase323AgentScenario(id: string): Phase323AgentScenario {
  const scenario = PHASE323_AGENT_SCENARIOS.find(item => item.id === id) ?? PHASE323_AGENT_SCENARIOS[0];
  return structuredClone(scenario);
}

export function phase323WorkflowScenario(id: string): Phase323WorkflowScenario {
  const scenario = PHASE323_WORKFLOW_SCENARIOS.find(item => item.id === id) ?? PHASE323_WORKFLOW_SCENARIOS[0];
  return structuredClone(scenario);
}

export function phase323ProjectScenario(id: string): Phase323ProjectScenario {
  const scenario = PHASE323_PROJECT_SCENARIOS.find(item => item.id === id) ?? PHASE323_PROJECT_SCENARIOS[0];
  return structuredClone(scenario);
}

export function validatePhase323Product(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (PHASE323_LESSON_BODIES.length !== PHASE301_UNIT_ORDER.length) errors.push("LESSON_BODY_COUNT_MISMATCH");
  const ids = new Set(PHASE323_LESSON_BODIES.map(item => item.unitId));
  if (ids.size !== PHASE301_UNIT_ORDER.length) errors.push("LESSON_BODY_IDS_NOT_UNIQUE");
  for (const body of PHASE323_LESSON_BODIES) {
    for (const field of ["problem", "whyNow", "plainConcept", "lifeExample", "input", "expectedResult", "acceptance", "agentUse", "nextBridge"] as const) {
      if (body[field].trim().length < 8) errors.push(`LESSON_BODY_FIELD_SHORT:${body.unitId}:${field}`);
    }
    if (body.actionSteps.length < 3 || body.repairSteps.length < 2) errors.push(`LESSON_BODY_ACTIONS_SHORT:${body.unitId}`);
    if (Object.values(body.failureLadder).some(value => value.trim().length < 8)) errors.push(`LESSON_BODY_FAILURE_LADDER_SHORT:${body.unitId}`);
  }
  if (PHASE323_AGENT_SCENARIOS.length !== 3 || PHASE323_WORKFLOW_SCENARIOS.length !== 3 || PHASE323_PROJECT_SCENARIOS.length !== 3) errors.push("SCENARIO_SET_INCOMPLETE");
  if (PHASE323_AGENT_SCENARIOS.some(item => item.input === undefined || item.config.tools.length === 0)) errors.push("AGENT_SCENARIO_INPUT_MISSING");
  if (PHASE323_WORKFLOW_SCENARIOS.some(item => item.expectedTrace.length < 3)) errors.push("WORKFLOW_SCENARIO_TRACE_MISSING");
  return { valid: errors.length === 0, errors };
}

const phase323Check = validatePhase323Product();
if (!phase323Check.valid) throw new Error(phase323Check.errors.join("\n"));

// Keep the import type visible to consumers that validate old lesson payloads
// against the new body contract without introducing a runtime dependency.
export type Phase323LegacyLesson = LessonContent;
