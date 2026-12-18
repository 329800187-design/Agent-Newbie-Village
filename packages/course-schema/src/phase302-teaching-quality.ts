import { PHASE301_COURSE_UNITS, PHASE301_TEACHING_FLOW, type Phase301StageId } from "./phase301-curriculum";
import { PHASE32_LESSON_REGISTRY, type Phase32LessonContent } from "./phase32-lessons";
import { WORLD_REGISTRY } from "./world-registry";

/**
 * 3.0.2 makes the teaching contract executable.  A lesson is not complete
 * because it has enough prose; it must expose a learner action, runtime
 * evidence, a repair route, and a transfer challenge.
 */
export const PHASE302_CURRICULUM_VERSION = "agent-village-3.0.2-curriculum-v1" as const;
export const PHASE302_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.0.2" as const;

export type Phase302LearningMode = "GUIDED" | "ASSISTED" | "INDEPENDENT";

export interface Phase302TermTeaching {
  term: string;
  plainLanguage: string;
  firstUse: string;
  practicalUse: string;
}

export interface Phase302ModeContract {
  mode: Phase302LearningMode;
  learnerMustDo: string;
  systemMayShow: string;
  systemMustNotDo: string;
  completionEvidence: string;
}

export interface Phase302UnitQualityContract {
  unitId: string;
  stageId: Phase301StageId;
  goal: string;
  firstTerm: Phase302TermTeaching;
  everydayExample: string;
  application: string;
  minimumRunnableExample: string;
  learnerAction: string;
  runtimeEvidence: string[];
  repairPath: string[];
  independentRule: string;
  nextKnowledge: string;
  modes: readonly Phase302ModeContract[];
}

export interface Phase302WorldLearningContract {
  worldId: string;
  learningGoal: string;
  capabilities: string[];
  corePractice: string;
  artifact: string;
  bossScope: string;
  bossRequiredUnitIds: string[];
  completionSummary: string;
  nextWorldBridge: string;
}

export interface Phase302FirstStageStep {
  id: string;
  title: string;
  plainLanguage: string;
  oneAction: string;
  expectedResult: string;
  nextStep: string;
}

export type Phase302VirtualLearnerProfileId = "NO_CODE" | "AI_USER_NO_CODE" | "PYTHON_BEGINNER";

export interface Phase302VirtualLearnerProfile {
  id: Phase302VirtualLearnerProfileId;
  title: string;
  startingPoint: string;
  expectedFriction: string[];
  allowedHelp: Phase302LearningMode[];
  successSignal: string;
}

const TERMS: Record<string, Phase302TermTeaching> = {
  m0_ai_boundary: { term: "事实、推断、未知", plainLanguage: "事实有原文支持，推断是根据资料作出的判断，未知是目前还不能证明的部分。", firstUse: "先给三句话找到来源，再分别贴上三种标签。", practicalUse: "防止 Agent 把猜测写成结论。" },
  m0_verify: { term: "核验", plainLanguage: "核验就是回到原始资料，检查一句话是否真的被资料支持。", firstUse: "先看字段是否齐全，再回查每个事实的来源。", practicalUse: "让 Agent 的输出可以被人审阅。" },
  m0_privacy: { term: "最小披露", plainLanguage: "只把完成任务必须用到的资料交给工具，其他资料先删除或遮住。", firstUse: "把字段分成可以使用、需要遮住、不能使用三类。", practicalUse: "在模型和工具之前建立数据边界。" },
  m1_terminal: { term: "路径", plainLanguage: "路径是文件在文件夹里的地址，就像房间号。", firstUse: "先查看当前位置，再逐层找到文件。", practicalUse: "让 Agent 在读写文件前确认位置。" },
  m1_files: { term: "源文件与草稿", plainLanguage: "源文件是原始资料，草稿是可以修改的副本，作品是准备交付的结果。", firstUse: "先复制源文件，再修改副本。", practicalUse: "防止自动化覆盖原始证据。" },
  m1_git: { term: "差异", plainLanguage: "差异是两个版本之间具体改了哪几行。", firstUse: "保存原版本后只改一处，再查看前后变化。", practicalUse: "让 Agent 的改动可以审阅和回滚。" },
  m1_artifact: { term: "作品清单", plainLanguage: "作品清单记录结果由哪些输入、配置和文件生成。", firstUse: "运行一次后查看文件、哈希和运行编号。", practicalUse: "让结果能被重新打开和验证。" },
  m2_state: { term: "状态", plainLanguage: "状态表示当前任务处在等待、运行、失败还是完成。", firstUse: "按事件顺序观察状态变化。", practicalUse: "防止按钮颜色冒充真实完成。" },
  m2_control_flow: { term: "控制流", plainLanguage: "控制流就是程序下一步要走哪条路。", firstUse: "用一个条件把正常输入和坏输入分开。", practicalUse: "把 Agent 的分支和停止条件画清楚。" },
  m2_function_io: { term: "输入输出契约", plainLanguage: "契约规定一个小程序接收什么、返回什么，失败时也返回什么。", firstUse: "分别运行正常输入和坏输入。", practicalUse: "让工具之间可以稳定协作。" },
  m2_trace: { term: "执行轨迹", plainLanguage: "轨迹是程序按时间留下的动作记录。", firstUse: "找第一条失败记录，而不是只看最后一句报错。", practicalUse: "让 Agent 调试有证据可重放。" },
  m2_c_elective: { term: "边界", plainLanguage: "边界是数据允许被访问的范围。", firstUse: "在图上标出合法和越界位置。", practicalUse: "读底层工具时识别安全风险。" },
  m3_python_basics: { term: "变量", plainLanguage: "变量是给一份值取的名字，程序可以再次使用它。", firstUse: "修改一个数字变量并重新运行。", practicalUse: "让 Agent 代码能读懂和修改。" },
  m3_python_control_flow: { term: "循环", plainLanguage: "循环让程序按同一规则处理一批资料。", firstUse: "让程序跳过一条坏记录并继续。", practicalUse: "批量处理资料时保持规则一致。" },
  m3_tool_function: { term: "函数", plainLanguage: "函数是可以重复调用的小动作，有输入也有输出。", firstUse: "给一个函数正常输入和错误输入。", practicalUse: "把工具封装成可验证的能力。" },
  m3_script: { term: "脚本", plainLanguage: "脚本是一串按顺序执行的程序步骤。", firstUse: "按读取、处理、写出的顺序运行。", practicalUse: "把一次手工处理变成可重复工具。" },
  m3_runtime: { term: "运行环境", plainLanguage: "运行环境是程序实际执行、产生输出和错误的地方。", firstUse: "同时观察状态、标准输出和错误输出。", practicalUse: "区分代码问题和运行条件问题。" },
  m3_debug: { term: "调试", plainLanguage: "调试是先复现问题，再定位最小原因，最后验证修复。", firstUse: "只改导致失败的那一行。", practicalUse: "让 Agent 失败后能自我诊断而不是乱改。" },
  m3_data_json: { term: "JSON", plainLanguage: "JSON 是程序之间交换结构化资料的一种文字格式。", firstUse: "先解析一份小 JSON，再检查字段和类型。", practicalUse: "让模型、工具和 API 交换明确数据。" },
  m3_http_api: { term: "API", plainLanguage: "API 是程序提供给另一个程序使用的入口和约定。", firstUse: "观察请求、状态码和响应内容。", practicalUse: "让 Agent 能调用外部或本地服务。" },
  m0_prompt_context: { term: "上下文", plainLanguage: "上下文是一次请求中给模型的目标、资料和限制。", firstUse: "只改一个字段，再比较请求和结果。", practicalUse: "让模型请求可重复、可检查。" },
  m0_agent_map: { term: "组件边界", plainLanguage: "边界说明谁负责决定、执行、检查和保存。", firstUse: "把模型、工具、资料、验证器和作品连成数据流。", practicalUse: "缩小 Agent 出错时的排查范围。" },
  m4_agent_model: { term: "Agent 配置", plainLanguage: "配置决定 Agent 的目标、输入、输出、工具和停止规则。", firstUse: "先填目标和输出，再选择最少工具。", practicalUse: "让 Agent 不是一段不可解释的 Prompt。" },
  m4_tool_call: { term: "工具调用", plainLanguage: "工具调用是 Agent 按约定向一个具体工具传入参数并读取结果。", firstUse: "先从清单发现工具，再按字段填写参数。", practicalUse: "让行动可授权、可记录。" },
  m4_loop: { term: "有界循环", plainLanguage: "有界循环有完成条件和最大次数，到了上限就停止。", firstUse: "分别运行成功和超限两条路径。", practicalUse: "避免 Agent 无限重试。" },
  m4_memory_rag: { term: "记忆与检索", plainLanguage: "记忆是保存下来的信息，检索是当前任务找回的资料片段。", firstUse: "给每条信息标记来源和是否确认。", practicalUse: "防止未确认内容污染后续上下文。" },
  m4_agent_trace: { term: "Agent Trace", plainLanguage: "Agent Trace 是模型决定、工具调用和结果的公开动作记录。", firstUse: "按顺序找第一条可证实的失败。", practicalUse: "用实际动作而不是猜测调试 Agent。" },
  m4_agent_artifact: { term: "Artifact", plainLanguage: "Artifact 是一次运行留下的配置、结果、轨迹和文件集合。", firstUse: "导出后再导入，检查文件和哈希。", practicalUse: "把一次 Agent 运行变成可交付作品。" },
  m5_skill: { term: "Skill", plainLanguage: "Skill 是可重复的工作说明，包含何时使用、如何执行和何时拒绝。", firstUse: "补齐标题、触发条件、工具和安全规则。", practicalUse: "把经验写成可复用能力。" },
  m5_workflow: { term: "Workflow", plainLanguage: "Workflow 是把固定步骤画成可运行的流程图。", firstUse: "从开始节点走到输出节点并观察每一步。", practicalUse: "让固定任务比自由 Agent 更容易审阅。" },
  m5_executor_choice: { term: "执行器选型", plainLanguage: "根据任务是否固定，选择 Prompt、Workflow 或 Agent。", firstUse: "先判断步骤是否固定，再选择工具。", practicalUse: "控制复杂度、权限和调试成本。" },
  m5_mcp: { term: "MCP", plainLanguage: "MCP 是让客户端发现并调用工具、资源和提示的一种协议。", firstUse: "先协商能力，再发现和调用。", practicalUse: "让工具能被不同客户端复用。" },
  m5_multi_agent_elective: { term: "交接", plainLanguage: "交接是一个角色把明确字段交给另一个角色。", firstUse: "只传递完成下一步所需的最少字段。", practicalUse: "减少多 Agent 协作中的歧义和越权。" },
  m6_eval_trace: { term: "Evals", plainLanguage: "Evals 是用一组固定案例比较预期、实际和执行轨迹。", firstUse: "运行一个 Case，再展开逐项检查。", practicalUse: "让修改后的 Agent 有回归保护。" },
  m6_guardrail_approval: { term: "护栏与审批", plainLanguage: "护栏限制能做什么，审批决定这一次是否允许副作用。", firstUse: "让写入动作暂停，分别体验拒绝和批准。", practicalUse: "保护真实文件和外部操作。" },
  m6_runtime_ops: { term: "Checkpoint", plainLanguage: "Checkpoint 是可以保存和恢复的运行中状态。", firstUse: "暂停后刷新，再从保存的节点继续。", practicalUse: "让长任务和审批流程不怕页面关闭。" },
  m7_capstone_brief: { term: "需求 Brief", plainLanguage: "Brief 把目标、输入、输出、限制和验收写成一页说明。", firstUse: "先写怎样才算成功，再选择工具。", practicalUse: "避免 Agent 项目不断改变目标。" },
  m7_capstone_build: { term: "综合构建", plainLanguage: "综合构建把需求、配置、执行、评估和导出串在一起。", firstUse: "先跑出一次失败，再按证据修复。", practicalUse: "训练完整 AI 应用的工程闭环。" },
  m7_capstone_uat: { term: "独立验收", plainLanguage: "独立验收使用没见过的新输入，检查方法是否真的掌握。", firstUse: "换一份资料，不复制训练答案。", practicalUse: "判断学习者能否迁移到真实工作。" },
};

const MODE_CONTRACTS: readonly Phase302ModeContract[] = [
  { mode: "GUIDED", learnerMustDo: "只完成当前卡片要求的一个动作，并点击运行。", systemMayShow: "可以展示点击位置、字段用途和正确结果样例。", systemMustNotDo: "不能替学习者提交完成，也不能隐藏真实运行。", completionEvidence: "运行时 receipt、输出和 artifact 同时存在。" },
  { mode: "ASSISTED", learnerMustDo: "根据任务和部分提示自己填写输入，再用结果判断。", systemMayShow: "失败后按层级给方向、检查点和最小修复。", systemMustNotDo: "不能在第一次尝试前显示完整答案。", completionEvidence: "真实输入通过 validator，保留失败与修复轨迹。" },
  { mode: "INDEPENDENT", learnerMustDo: "使用新的输入场景，解释选择并独立运行。", systemMayShow: "只显示验收条件和针对失败的复习入口。", systemMustNotDo: "不能预填答案、接受完成勾选或复用训练输入。", completionEvidence: "新的输入 hash、独立 context、receipt、trace 和 artifact。" },
];

const lessonByUnit = new Map(PHASE32_LESSON_REGISTRY.map(lesson => [lesson.unitId, lesson]));
const flowByUnit = new Map(PHASE301_TEACHING_FLOW.map(flow => [flow.unitId, flow]));

export const PHASE302_UNIT_QUALITY: readonly Phase302UnitQualityContract[] = PHASE301_COURSE_UNITS.map(unit => {
  const lesson = lessonByUnit.get(unit.unitId);
  const flow = flowByUnit.get(unit.unitId);
  if (!lesson || !flow) throw new Error(`PHASE302_UNIT_CONTENT_MISSING:${unit.unitId}`);
  const term = TERMS[unit.unitId] ?? { term: lesson.knowledgePoints[0] ?? "本关概念", plainLanguage: lesson.explanation, firstUse: flow.guidedOperation[0], practicalUse: lesson.agentUseCase };
  return {
    unitId: unit.unitId,
    stageId: flow.stageId,
    goal: lesson.learningGoals[0] ?? lesson.title,
    firstTerm: term,
    everydayExample: flow.everydayExample,
    application: lesson.agentUseCase ?? flow.agentUse,
    minimumRunnableExample: lesson.example || flow.minimumRunnableExample || lesson.operation.instructions || lesson.title,
    learnerAction: flow.guidedOperation[0] || lesson.operation.instructions || flow.why || lesson.title,
    runtimeEvidence: ["运行状态", "ExecutionReceipt", "公开 Trace", "Artifact 文件与 Hash"],
    repairPath: [flow.errorTeaching.where, flow.errorTeaching.why, flow.errorTeaching.check, flow.errorTeaching.minimalFix, flow.errorTeaching.retry],
    independentRule: "独立模式必须使用新的输入 context，系统只接受 Runtime validator 产生的证据。",
    nextKnowledge: flow.nextKnowledge,
    modes: MODE_CONTRACTS,
  } satisfies Phase302UnitQualityContract;
});

export const PHASE302_WORLD_LEARNING_CONTRACTS: readonly Phase302WorldLearningContract[] = [
  { worldId: "ai-camp", learningGoal: "知道 AI 能做什么、不能证明什么，并能保护输入资料。", capabilities: ["目标", "事实/推断/未知", "来源核验", "最小披露"], corePractice: "把一份工作周报分类、核验并标记隐私字段。", artifact: "来源审阅表与隐私决策记录", bossScope: "只考察目标、来源、事实边界和隐私，不要求 Prompt 或 API。", bossRequiredUnitIds: ["m0_ai_boundary", "m0_verify", "m0_privacy"], completionSummary: "能解释一条结论凭什么成立，以及还不知道什么。", nextWorldBridge: "下一世界只增加文件和路径，不增加模型配置。" },
  { worldId: "black-window-village", learningGoal: "用文件和终端保存、复制、比较和导出资料。", capabilities: ["路径", "源/草稿/交付", "差异", "作品清单"], corePractice: "从只读源资料生成可回滚的交付副本。", artifact: "终端记录、文件清单、差异和回滚目标", bossScope: "只考察路径、文件边界、差异和 Hash，不要求 Python。", bossRequiredUnitIds: ["m1_terminal", "m1_files", "m1_git", "m1_artifact"], completionSummary: "能找到资料、保护原文并交付可重开的作品。", nextWorldBridge: "下一世界用已经会找的文件喂给简单程序。" },
  { worldId: "code-forest", learningGoal: "用状态、分支、函数和轨迹读懂程序动作。", capabilities: ["状态", "控制流", "输入输出", "首个失败"], corePractice: "从一条失败事件重建并修复执行路径。", artifact: "状态表、逻辑路径和修复轨迹", bossScope: "只考察已练过的状态、分支、函数和 Trace，不引入网络。", bossRequiredUnitIds: ["m2_state", "m2_control_flow", "m2_function_io", "m2_trace"], completionSummary: "能说出程序停在哪里、为什么停、修复后如何验证。", nextWorldBridge: "下一世界把同样的规则写成 Python 脚本。" },
  { worldId: "c-language-mine", learningGoal: "用图示理解边界和所有权，识别底层风险。", capabilities: ["边界", "所有权", "安全访问"], corePractice: "在不执行本地 C 代码的前提下修复越界示意。", artifact: "安全访问标注图与说明", bossScope: "只考察图示边界和所有权；不要求编译器或本机代码。", bossRequiredUnitIds: ["m2_c_elective"], completionSummary: "能指出哪些访问超过了数据边界。", nextWorldBridge: "选修结束后回到主线 Python，不改变主线依赖。" },
  { worldId: "python-garden", learningGoal: "用 Python 处理一批真实但本地的结构化资料。", capabilities: ["变量", "类型", "循环", "函数", "脚本"], corePractice: "清洗 CSV，保留坏记录警告并生成统计结果。", artifact: "可重跑 Python 脚本与 stdout", bossScope: "只考察变量、循环、函数、文件输入输出和错误处理。", bossRequiredUnitIds: ["m3_python_basics", "m3_python_control_flow", "m3_tool_function", "m3_script"], completionSummary: "能修改一个变量或规则，并用输出证明修改生效。", nextWorldBridge: "下一世界解释同一程序在运行环境和 API 中的表现。" },
  { worldId: "runtime-workshop", learningGoal: "理解程序运行、错误、JSON 和请求/响应契约。", capabilities: ["运行状态", "stderr", "调试", "JSON", "API"], corePractice: "修复一次运行失败，并用请求响应证据验收。", artifact: "调试记录、JSON 契约和 API 运行收据", bossScope: "只考察运行、调试、JSON、API；不要求 Agent 自主决策。", bossRequiredUnitIds: ["m3_runtime", "m3_debug", "m3_data_json", "m3_http_api"], completionSummary: "能从输出和响应定位问题，而不是把所有错误归因给 AI。", nextWorldBridge: "下一世界才引入 Prompt、上下文和 Agent 配置。" },
  { worldId: "agent-workshop", learningGoal: "配置一个有目标、有工具边界、有轨迹和作品的 Agent。", capabilities: ["上下文", "配置", "工具", "循环", "记忆", "Trace", "Artifact"], corePractice: "运行本地 Agent，观察工具选择、权限、步数和导出物。", artifact: "Agent 配置、Trace 和可导入作品", bossScope: "只考察已教授的配置、工具、循环、记忆、Trace 和 Artifact。", bossRequiredUnitIds: ["m0_prompt_context", "m0_agent_map", "m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact"], completionSummary: "能解释 Agent 做了什么、用了哪个工具、留下了什么证据。", nextWorldBridge: "下一世界把一次 Agent 成功拆成可编辑 Workflow。" },
  { worldId: "workflow-factory", learningGoal: "把需求、流程、评估、审批、恢复和交付接成闭环。", capabilities: ["Skill", "Workflow", "选型", "Evals", "审批", "Checkpoint", "独立验收"], corePractice: "从 Brief 构建项目，跑失败、修复、评估、审批、导出并用新输入验收。", artifact: "项目 Bundle、回归报告、审批记录和毕业验收报告", bossScope: "Boss 只调用已完成的 Unit 和项目能力，不引入未教术语。", bossRequiredUnitIds: ["m5_skill", "m5_workflow", "m5_executor_choice", "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops", "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat"], completionSummary: "能在没见过的新输入上独立解释、修复和交付。", nextWorldBridge: "毕业后进入开放实验，不再扩大主线前置条件。" },
];

export const PHASE302_FIRST_STAGE_FLOW: readonly Phase302FirstStageStep[] = [
  { id: "meet-guides", title: "先认识两个伙伴", plainLanguage: "培培帮你把大问题拆小，小黑帮你看见真实结果。今天不用记技术名词。", oneAction: "观察培培和小黑的引导卡，然后点击“下一步”。", expectedResult: "你知道遇到目标问题找培培，遇到结果问题看小黑。", nextStep: "接着只选择一个你想做的小目标。" },
  { id: "choose-goal", title: "只选一个小目标", plainLanguage: "学习不是一次学完全部，而是先完成一个有用的小动作。", oneAction: "选择“整理一份工作资料”作为今天的目标。", expectedResult: "软件为你打开一条不会跳跃的起点路线。", nextStep: "打开第一课，先看为什么。" },
  { id: "see-task", title: "看懂一关要做什么", plainLanguage: "每一关都会先说为什么，再告诉你这一次只做哪一个动作。", oneAction: "点击当前任务，找到“为什么学”和“今天只做”。", expectedResult: "你能用自己的话复述当前动作，而不是背术语。", nextStep: "进入练习工作台。" },
  { id: "first-operation", title: "完成第一次小操作", plainLanguage: "把三句话分别放到正确、猜测和还不知道的盒子里。", oneAction: "填写三项分类和一条来源，然后点击运行。", expectedResult: "控制台显示验证结果，旁边出现运行记录。", nextStep: "故意留空一项，体验一次错误。" },
  { id: "repair-error", title: "把一次错误变成线索", plainLanguage: "错误不是考试扣分，它会告诉你发生在哪里、为什么和最小修复是什么。", oneAction: "查看小黑的失败解释，补上缺少的来源，再次运行。", expectedResult: "状态从 FAILED 变为 COMPLETED，并生成第一份作品。", nextStep: "打开作品预览，确认结果不是按钮假装出来的。" },
  { id: "save-evidence", title: "保存第一份学习成果", plainLanguage: "软件会保存进度、运行证据和作品，重新打开仍能继续。", oneAction: "查看作品清单和自动备份状态，再继续下一关。", expectedResult: "你看到了一个运行编号、结果文件和本地保存提示。", nextStep: "进入文件和程序的下一阶段。" },
];

export const PHASE302_VIRTUAL_LEARNERS: readonly Phase302VirtualLearnerProfile[] = [
  { id: "NO_CODE", title: "A · 完全没有编程基础", startingPoint: "不知道终端、文件路径和程序如何运行。", expectedFriction: ["术语过多", "不知道点击哪里", "把 FAILED 当作结束"], allowedHelp: ["GUIDED", "ASSISTED"], successSignal: "能完成首课、解释错误位置并读回保存的作品。" },
  { id: "AI_USER_NO_CODE", title: "B · 会使用 AI，但不会编程", startingPoint: "会聊天和复制答案，但不会判断代码或输出是否可靠。", expectedFriction: ["相信模型答案", "忽略来源", "想直接跳到 Agent"], allowedHelp: ["GUIDED", "ASSISTED", "INDEPENDENT"], successSignal: "能用来源、运行结果和 Trace 验证 AI 输出。" },
  { id: "PYTHON_BEGINNER", title: "C · 懂一点 Python，但不会搭 Agent", startingPoint: "能读简单代码，但不理解工具、权限、记忆和评估。", expectedFriction: ["跳过基础契约", "把 Prompt 当 Agent", "缺少回归测试"], allowedHelp: ["ASSISTED", "INDEPENDENT"], successSignal: "能把 Python 脚本接入有边界、可评估的 Agent。" },
];

const requiredText = (value: unknown): boolean => typeof value === "string" && value.trim().length >= 2;

export function validatePhase302TeachingQuality(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const unitIds = new Set(PHASE301_COURSE_UNITS.map(unit => unit.unitId));
  if (PHASE302_UNIT_QUALITY.length !== PHASE301_COURSE_UNITS.length) errors.push("UNIT_QUALITY_COUNT_MISMATCH");
  for (const quality of PHASE302_UNIT_QUALITY) {
    if (!unitIds.has(quality.unitId)) errors.push(`QUALITY_UNKNOWN_UNIT:${quality.unitId}`);
    if (!requiredText(quality.goal) || !requiredText(quality.firstTerm.plainLanguage) || !requiredText(quality.firstTerm.practicalUse)) errors.push(`TERM_OR_GOAL_MISSING:${quality.unitId}`);
    if (!requiredText(quality.minimumRunnableExample) || !requiredText(quality.learnerAction) || quality.runtimeEvidence.length < 3) errors.push(`PRACTICE_EVIDENCE_MISSING:${quality.unitId}`);
    if (quality.repairPath.length < 5 || !requiredText(quality.independentRule) || !requiredText(quality.nextKnowledge)) errors.push(`REPAIR_OR_TRANSFER_MISSING:${quality.unitId}`);
    if (quality.modes.length !== 3 || new Set(quality.modes.map(mode => mode.mode)).size !== 3) errors.push(`MODE_CONTRACT_MISSING:${quality.unitId}`);
  }
  const worldIds = new Set(WORLD_REGISTRY.map(world => world.worldId));
  if (PHASE302_WORLD_LEARNING_CONTRACTS.length !== WORLD_REGISTRY.length) errors.push("WORLD_CONTRACT_COUNT_MISMATCH");
  for (const world of PHASE302_WORLD_LEARNING_CONTRACTS) {
    if (!worldIds.has(world.worldId)) errors.push(`WORLD_CONTRACT_UNKNOWN:${world.worldId}`);
    const registry = WORLD_REGISTRY.find(item => item.worldId === world.worldId);
    if (!registry) continue;
    for (const unitId of world.bossRequiredUnitIds) {
      if (!registry.unitIds.includes(unitId)) errors.push(`BOSS_OUTSIDE_WORLD:${world.worldId}:${unitId}`);
    }
    if (world.bossRequiredUnitIds.some(unitId => !unitIds.has(unitId))) errors.push(`BOSS_UNKNOWN_UNIT:${world.worldId}`);
    if ([world.learningGoal, world.corePractice, world.artifact, world.bossScope, world.completionSummary, world.nextWorldBridge].some(value => !requiredText(value))) errors.push(`WORLD_CONTRACT_INCOMPLETE:${world.worldId}`);
  }
  if (PHASE302_FIRST_STAGE_FLOW.length !== 6 || PHASE302_FIRST_STAGE_FLOW.some(step => [step.title, step.plainLanguage, step.oneAction, step.expectedResult, step.nextStep].some(value => !requiredText(value)))) errors.push("FIRST_STAGE_FLOW_INCOMPLETE");
  return { valid: errors.length === 0, errors };
}

const qualityCheck = validatePhase302TeachingQuality();
if (!qualityCheck.valid) throw new Error(qualityCheck.errors.join("\n"));

export function phase302UnitQuality(unitId: string): Phase302UnitQualityContract {
  const quality = PHASE302_UNIT_QUALITY.find(item => item.unitId === unitId);
  if (!quality) throw new Error(`PHASE302_QUALITY_NOT_FOUND:${unitId}`);
  return structuredClone(quality);
}

export function phase302WorldContract(worldId: string): Phase302WorldLearningContract {
  const contract = PHASE302_WORLD_LEARNING_CONTRACTS.find(item => item.worldId === worldId);
  if (!contract) throw new Error(`PHASE302_WORLD_CONTRACT_NOT_FOUND:${worldId}`);
  return structuredClone(contract);
}
