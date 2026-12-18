import { PHASE301_COURSE_UNITS, PHASE301_TEACHING_FLOW, type Phase301StageId } from "./phase301-curriculum";
import { PHASE32_LESSON_REGISTRY } from "./phase32-lessons";
import { PHASE302_CURRICULUM_VERSION, PHASE302_UNIT_QUALITY, type Phase302LearningMode } from "./phase302-teaching-quality";

export const PHASE303_CURRICULUM_VERSION = "agent-village-3.0.3-curriculum-v1" as const;
export const PHASE303_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.0.3" as const;

export type Phase303CoverageStatus = "QUALIFIED" | "DEEPENED" | "FOUNDATION_ADDED" | "ELECTIVE_ADVANCED";
export type Phase303Freshness = "STABLE" | "DYNAMIC_REVIEW_REQUIRED";

export interface Phase303AiCompetency {
  id: string;
  title: string;
  plainLanguage: string;
  status: Phase303CoverageStatus;
  freshness: Phase303Freshness;
  unitIds: string[];
  prerequisiteUnitIds: string[];
  practice: string;
  artifact: string;
  boundary: string;
  sourceReference: string;
}

export interface Phase303QualityDimensions {
  understandability: number;
  prerequisiteCompleteness: number;
  operationEffectiveness: number;
  errorRepair: number;
  independentCompletion: number;
  agentRelevance: number;
}

export interface Phase303UnitDepthContract {
  unitId: string;
  stageId: Phase301StageId;
  dimensions: Phase303QualityDimensions;
  qualityScore: number;
  coverageIds: string[];
  learnerModes: Phase302LearningMode[];
  improvement: string;
}

export interface Phase303FirstStageStep {
  id: string;
  title: string;
  plainLanguage: string;
  oneAction: string;
  expectedResult: string;
  nextStep: string;
  route?: "task" | "dictionary" | "labs-python" | "labs-agent" | "projects" | "settings";
  routeLabel?: string;
}

export const PHASE303_AI_COMPETENCIES: readonly Phase303AiCompetency[] = [
  { id: "model-basics-selection", title: "大模型原理与模型选择", plainLanguage: "模型是根据上下文预测下一段内容的程序；选择模型要看任务、质量、速度、成本和数据边界。", status: "FOUNDATION_ADDED", freshness: "DYNAMIC_REVIEW_REQUIRED", unitIds: ["m4_agent_model"], prerequisiteUnitIds: ["m0_prompt_context", "m3_http_api"], practice: "在 Agent Builder 比较本地确定性模型档案，记录任务、上下文预算和取舍。", artifact: "模型选择记录", boundary: "离线课程不调用付费模型；模型名称和价格属于动态资料。", sourceReference: "OpenAI Responses API / model documentation" },
  { id: "api-model-call", title: "API 与模型调用", plainLanguage: "API 是程序之间约定好的入口；调用要观察请求、响应、错误和超时。", status: "DEEPENED", freshness: "DYNAMIC_REVIEW_REQUIRED", unitIds: ["m3_http_api", "m4_agent_model"], prerequisiteUnitIds: ["m3_runtime", "m3_data_json"], practice: "用本地请求/响应实验改一个字段，观察状态码、响应 JSON 和错误恢复。", artifact: "请求响应运行收据", boundary: "本地模拟不会冒充真实外部服务调用。", sourceReference: "OpenAI API guides" },
  { id: "structured-json", title: "JSON 与结构化输出", plainLanguage: "结构化输出把答案约束成可检查的字段，但业务规则仍需要程序验证。", status: "DEEPENED", freshness: "STABLE", unitIds: ["m3_data_json", "m4_agent_model"], prerequisiteUnitIds: ["m2_function_io"], practice: "为输出写字段、类型和必填规则，再运行一个缺字段的失败案例。", artifact: "结构化输出 Schema 与验证报告", boundary: "Schema 合法不等于内容正确，也不等于模型没有拒答或错误。", sourceReference: "OpenAI Structured Outputs guide" },
  { id: "function-tool-calling", title: "Function Calling / Tool Calling", plainLanguage: "模型提出工具调用，应用程序验证参数、执行工具，再把结果交回模型。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m4_tool_call"], prerequisiteUnitIds: ["m3_data_json", "m3_http_api"], practice: "从工具清单选择工具，按 Schema 填参数，观察 call、result 和错误。", artifact: "工具调用 Trace", boundary: "模型只提出动作，真正执行和权限判断由应用程序负责。", sourceReference: "OpenAI Function Calling guide" },
  { id: "context-window", title: "Context Window 与上下文管理", plainLanguage: "上下文是本次请求带给模型的资料和限制；窗口有限，需要分层、裁剪和保留来源。", status: "FOUNDATION_ADDED", freshness: "STABLE", unitIds: ["m0_prompt_context", "m4_memory_rag"], prerequisiteUnitIds: ["m1_files", "m3_data_json"], practice: "为 system、user、memory、retrieval 标注来源，比较字符数、Token 估算和 Hash。", artifact: "上下文分层图", boundary: "Token 估算不是服务商计费或模型真实窗口的保证。", sourceReference: "OpenAI API context documentation" },
  { id: "embedding-vector", title: "Embedding 与向量检索", plainLanguage: "Embedding 把文本变成数字向量，用距离比较内容相似度。", status: "ELECTIVE_ADVANCED", freshness: "DYNAMIC_REVIEW_REQUIRED", unitIds: ["m4_memory_rag"], prerequisiteUnitIds: ["m3_data_json", "m0_prompt_context"], practice: "在本地教学索引中观察词向量、维度、相似度和命中文档。", artifact: "本地检索相似度报告", boundary: "课程使用可解释的本地教学算法，不代表生产 Embedding 服务。", sourceReference: "OpenAI Vector embeddings guide" },
  { id: "rag-retrieval", title: "RAG 检索增强生成", plainLanguage: "RAG 先检索资料，再把有来源的片段放进上下文，减少凭空回答。", status: "DEEPENED", freshness: "STABLE", unitIds: ["m4_memory_rag", "m0_verify"], prerequisiteUnitIds: ["m1_artifact", "m0_verify"], practice: "输入问题，查看命中文档、来源、确认状态和最终上下文。", artifact: "带来源的检索上下文", boundary: "检索到的片段仍需核验，相关不等于正确。", sourceReference: "Local retrieval contract" },
  { id: "agent-loop-planning", title: "Agent 执行循环与任务规划", plainLanguage: "Agent 在目标、观察、工具调用和停止条件之间循环；规划必须有边界。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m4_loop", "m0_agent_map"], prerequisiteUnitIds: ["m2_control_flow", "m4_tool_call"], practice: "运行成功和超限两条路径，比较每一步 Trace 与停止原因。", artifact: "有界 Agent 执行轨迹", boundary: "maxSteps 是护栏，不是完成证明。", sourceReference: "Local AgentRuntime contract" },
  { id: "multi-tool-planning", title: "多工具调用与任务规划", plainLanguage: "多个工具需要清晰顺序、参数和权限，不能只把工具全部开放给模型。", status: "DEEPENED", freshness: "STABLE", unitIds: ["m4_tool_call", "m4_loop", "m5_workflow"], prerequisiteUnitIds: ["m4_agent_map", "m4_tool_call"], practice: "比较单工具和多工具 Trace，找出第一个参数或权限错误。", artifact: "多工具计划与 Trace", boundary: "工具数量增加会增加上下文、选择和失败成本。", sourceReference: "OpenAI Function Calling best practices" },
  { id: "workflow-orchestration", title: "Workflow 与 Agent 编排", plainLanguage: "固定步骤适合图形流程，开放任务才需要 Agent 动态选择。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m5_workflow", "m5_executor_choice"], prerequisiteUnitIds: ["m2_control_flow", "m4_loop"], practice: "编辑节点、分支、审批和输出，执行后查看同一张图的 Trace。", artifact: "可执行 Workflow Bundle", boundary: "画布显示不等于图已验证，必须经过 validator 和运行时。", sourceReference: "Local WorkflowRuntime contract" },
  { id: "memory-long-term", title: "Memory 与长期记忆", plainLanguage: "记忆是保存的记录；长期记忆必须有来源、确认状态、范围和过期策略。", status: "DEEPENED", freshness: "STABLE", unitIds: ["m4_memory_rag"], prerequisiteUnitIds: ["m1_files", "m0_verify"], practice: "分别写入 session、task、project 记忆，标记 confirmed 并重新读取。", artifact: "带来源的记忆记录", boundary: "模型生成的总结不会自动成为用户确认的事实。", sourceReference: "Local ScopedMemoryStore contract" },
  { id: "mcp", title: "MCP 工具、资源与提示", plainLanguage: "MCP 规定客户端如何发现和调用 tools、resources、prompts；它不是远程服务本身。", status: "QUALIFIED", freshness: "DYNAMIC_REVIEW_REQUIRED", unitIds: ["m5_mcp"], prerequisiteUnitIds: ["m3_http_api", "m4_tool_call"], practice: "完成能力协商、工具发现、资源读取、提示获取和一次参数修复。", artifact: "MCP 协议 Trace", boundary: "本地内存传输只验证协议交互，不代表远程部署、认证和网络安全。", sourceReference: "MCP TypeScript SDK v1/v2 documentation" },
  { id: "skills", title: "Skills", plainLanguage: "Skill 是带触发条件、步骤、输入输出和安全规则的可复用工作说明。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m5_skill"], prerequisiteUnitIds: ["m2_function_io", "m4_tool_call"], practice: "编辑 SKILL.md，修复缺少的安全章节，再运行和导出。", artifact: "可验证 SKILL.md Bundle", boundary: "Skill 说明不自动授予工具权限。", sourceReference: "Local Skill parser/validator" },
  { id: "harness-engineering", title: "Harness Engineering", plainLanguage: "Harness 是围绕模型的运行、工具、状态、检查点和恢复骨架。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m6_runtime_ops", "m6_guardrail_approval"], prerequisiteUnitIds: ["m2_state", "m2_trace"], practice: "运行到 Checkpoint，刷新后读取状态并从原节点恢复。", artifact: "可恢复运行收据", boundary: "恢复必须来自序列化状态，不能重新伪造完成。", sourceReference: "Local HarnessRuntime contract" },
  { id: "evals", title: "Evals 与效果评估", plainLanguage: "Evals 用固定案例比较预期、实际、Schema、工具轨迹、权限和作品完整性。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m6_eval_trace"], prerequisiteUnitIds: ["m3_data_json", "m4_agent_trace"], practice: "创建 Case，运行单项和批量评估，修复一个失败项再回归。", artifact: "逐项 Evals 报告", boundary: "总分不能掩盖具体失败原因，也不能替代人工验收。", sourceReference: "Local EvaluationEngine contract" },
  { id: "agent-security-permissions", title: "Agent 安全与权限", plainLanguage: "权限限制能做什么，审批决定这一次是否允许副作用，护栏还要记录拒绝原因。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m0_privacy", "m6_guardrail_approval"], prerequisiteUnitIds: ["m1_files", "m4_tool_call"], practice: "让写入工具停在审批门，分别拒绝、改成只读和批准恢复。", artifact: "权限与审批决策记录", boundary: "安全边界来自运行时授权，不来自页面按钮是否灰掉。", sourceReference: "Local ToolRegistry/Harness contract" },
  { id: "observability-recovery", title: "日志、追踪与错误恢复", plainLanguage: "日志说明发生过什么，Trace 说明动作顺序，恢复状态说明还能从哪里继续。", status: "QUALIFIED", freshness: "STABLE", unitIds: ["m2_trace", "m4_agent_trace", "m6_runtime_ops"], prerequisiteUnitIds: ["m2_state", "m3_debug"], practice: "从第一条失败定位问题，修复后重跑并比较两条轨迹。", artifact: "可审阅错误恢复报告", boundary: "不补全隐藏推理，只使用公开事件和可重复输入。", sourceReference: "Local trace/checkpoint contract" },
  { id: "deployment-maintenance", title: "AI 应用部署与维护", plainLanguage: "发布不只是打包，还包括版本、存档迁移、依赖、日志、备份和回滚。", status: "FOUNDATION_ADDED", freshness: "DYNAMIC_REVIEW_REQUIRED", unitIds: ["m7_capstone_build", "m7_capstone_uat"], prerequisiteUnitIds: ["m6_eval_trace", "m6_runtime_ops"], practice: "导出作品 Bundle，重新导入，读取版本和 Hash，并记录升级后行为。", artifact: "可恢复应用发布包", boundary: "本地桌面交付不等于线上服务运维；外部模型连接仍是可选能力。", sourceReference: "Electron packaging + local SaveRepository contract" },
];

const lessonByUnit = new Map(PHASE32_LESSON_REGISTRY.map(lesson => [lesson.unitId, lesson]));
const flowByUnit = new Map(PHASE301_TEACHING_FLOW.map(flow => [flow.unitId, flow]));

function score(value: boolean): number { return value ? 5 : 2; }

export const PHASE303_UNIT_DEPTH: readonly Phase303UnitDepthContract[] = PHASE301_COURSE_UNITS.map(unit => {
  const lesson = lessonByUnit.get(unit.unitId);
  const flow = flowByUnit.get(unit.unitId);
  const quality = PHASE302_UNIT_QUALITY.find(item => item.unitId === unit.unitId);
  if (!lesson || !flow || !quality) throw new Error(`PHASE303_UNIT_CONTENT_MISSING:${unit.unitId}`);
  const dimensions: Phase303QualityDimensions = {
    understandability: score(Boolean(quality.firstTerm.plainLanguage && flow.everydayExample && lesson.explanation)),
    prerequisiteCompleteness: score(unit.prerequisites.every(prerequisite => PHASE301_COURSE_UNITS.some(candidate => candidate.unitId === prerequisite))),
    operationEffectiveness: score(Boolean(lesson.operation.exerciseId && flow.guidedOperation.length >= 2 && quality.runtimeEvidence.length >= 3)),
    errorRepair: score(flow.errorTeaching.retry.length > 1 && quality.repairPath.length >= 5),
    independentCompletion: score(Boolean(lesson.challenge && flow.independentChallenge && quality.independentRule)),
    agentRelevance: score(Boolean(lesson.agentUseCase && quality.application)),
  };
  const values = Object.values(dimensions);
  const qualityScore = Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
  return {
    unitId: unit.unitId,
    stageId: flow.stageId,
    dimensions,
    qualityScore,
    coverageIds: PHASE303_AI_COMPETENCIES.filter(item => item.unitIds.includes(unit.unitId)).map(item => item.id),
    learnerModes: ["GUIDED", "ASSISTED", "INDEPENDENT"],
    improvement: `保留${lesson.title}的主线实践；首次术语采用“${quality.firstTerm.term}”的日常解释，完成后用新的输入和 Runtime 证据迁移。`,
  } satisfies Phase303UnitDepthContract;
});

export const PHASE303_FIRST_STAGE_FLOW: readonly Phase303FirstStageStep[] = [
  { id: "meet-guides", title: "先认识两个伙伴", plainLanguage: "培培帮你拆目标，小黑帮你看真实证据。今天不用记技术名词。", oneAction: "观察培培和小黑的引导卡，然后点击下一步。", expectedResult: "你知道目标问题和结果问题分别找谁。", nextStep: "先了解 AI 能做什么、不能证明什么。" },
  { id: "ai-boundary", title: "认识 AI", plainLanguage: "AI 可以根据资料生成建议，但它不会自动证明资料是真的。", oneAction: "打开当前任务，找到‘为什么学’和‘日常例子’。", expectedResult: "你能说出 AI 输出为什么还要核验。", nextStep: "再看 Agent 比普通聊天多了什么。", route: "task", routeLabel: "打开当前任务" },
  { id: "agent-boundary", title: "认识 Agent", plainLanguage: "Agent 不只是聊天；它有目标、工具、状态、停止条件和运行记录。", oneAction: "打开知识库，查看 Agent、工具和 Trace 三个词。", expectedResult: "你能指出聊天内容和实际工具动作的区别。", nextStep: "把目标带进一次实际操作。", route: "dictionary", routeLabel: "查看词典" },
  { id: "first-operation", title: "完成第一次工作台操作", plainLanguage: "先把三句话分成事实、推断和未知，再让运行时检查你的判断。", oneAction: "填写三项分类和来源，然后点击运行并验证。", expectedResult: "控制台显示状态、输出、Trace 和作品预览。", nextStep: "接下来认识文件、程序和运行环境。", route: "task", routeLabel: "进入练习工作台" },
  { id: "file-program", title: "认识文件和程序", plainLanguage: "文件保存资料，程序按照步骤处理资料；运行环境是程序实际工作的地方。", oneAction: "打开 Python 实验，先点击创建 /workspace/input.txt。", expectedResult: "工作台显示一个受控的虚拟文件和文件路径。", nextStep: "写一个最小程序并观察输出。", route: "labs-python", routeLabel: "打开 Python 实验" },
  { id: "create-program", title: "写一个最小程序", plainLanguage: "程序可以先只做一件事：读取输入并打印结果。", oneAction: "把代码改成 print(input[\"value\"] + 1)，输入 {\"value\":4}。", expectedResult: "你看见程序输入和代码各自负责什么。", nextStep: "点击运行，观察 stdout。", route: "labs-python", routeLabel: "编辑 Python" },
  { id: "run-program", title: "运行并读结果", plainLanguage: "运行不是按钮动画；你要看状态、stdout、stderr 和 Trace。", oneAction: "点击运行，找到输出中的 stdout 和 status。", expectedResult: "控制台显示 5，并留下实际执行记录。", nextStep: "故意制造一次小错误。", route: "labs-python", routeLabel: "运行程序" },
  { id: "make-error", title: "故意遇到错误", plainLanguage: "错误是定位线索。先复现，再看发生在哪里，不要盲目重写全部代码。", oneAction: "把代码临时改成 print(input[\"value\"] + )，再运行。", expectedResult: "状态变成 error，stderr 或 Trace 指出语法问题。", nextStep: "让小黑把错误翻译成可操作的检查点。", route: "labs-python", routeLabel: "制造并观察错误" },
  { id: "diagnose-error", title: "定位错误", plainLanguage: "定位要回答三件事：发生在哪里、为什么发生、先检查哪一处。", oneAction: "展开错误输出，记录错误类型、代码位置和最小修改。", expectedResult: "你能说出这不是文件问题，而是表达式没有写完整。", nextStep: "只修改最小的一处，再次运行。", route: "labs-python", routeLabel: "查看错误输出" },
  { id: "repair-rerun", title: "修复并重新运行", plainLanguage: "修复后必须重新运行，只有新的输出才能证明问题真的解决。", oneAction: "把代码改回 print(input[\"value\"] + 2)，运行并比较结果。", expectedResult: "输出从错误变成 6，Trace 保留了前后两次运行。", nextStep: "把第一次成果保存成可继续修改的作品。", route: "labs-python", routeLabel: "修复并重跑" },
  { id: "first-artifact", title: "形成第一个作品", plainLanguage: "作品不只是最后一行文字，还要包含源文件、输入、运行结果和说明。", oneAction: "打开作品页，运行‘个人 AI 工作助手’草稿并导出 Bundle。", expectedResult: "作品页出现源文件、配置、运行报告和 Hash。", nextStep: "最后检查保存和重新打开。", route: "projects", routeLabel: "打开作品工作台" },
  { id: "save-restore", title: "保存并继续学习", plainLanguage: "自动备份让你关闭应用后继续；恢复时系统会校验 Hash，不会把按钮状态当作存档。", oneAction: "打开设置，查看自动备份状态和课程版本，再回到当前任务。", expectedResult: "你看到本地备份、课程版本和可恢复的学习状态。", nextStep: "下一阶段学习文件、程序和终端。", route: "settings", routeLabel: "检查存档与备份" },
];

export function phase303UnitDepth(unitId: string): Phase303UnitDepthContract {
  const contract = PHASE303_UNIT_DEPTH.find(item => item.unitId === unitId);
  if (!contract) throw new Error(`PHASE303_UNIT_DEPTH_NOT_FOUND:${unitId}`);
  return structuredClone(contract);
}

export function phase303AiCompetency(id: string): Phase303AiCompetency {
  const competency = PHASE303_AI_COMPETENCIES.find(item => item.id === id);
  if (!competency) throw new Error(`PHASE303_AI_COMPETENCY_NOT_FOUND:${id}`);
  return structuredClone(competency);
}

export function validatePhase303Curriculum(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const unitIds = new Set(PHASE301_COURSE_UNITS.map(unit => unit.unitId));
  if (PHASE303_UNIT_DEPTH.length !== 39) errors.push("UNIT_DEPTH_COUNT_MISMATCH");
  if (PHASE303_AI_COMPETENCIES.length !== 18) errors.push("AI_COMPETENCY_COUNT_MISMATCH");
  for (const contract of PHASE303_UNIT_DEPTH) {
    if (!unitIds.has(contract.unitId)) errors.push(`UNKNOWN_UNIT:${contract.unitId}`);
    if (contract.coverageIds.some(id => !PHASE303_AI_COMPETENCIES.some(item => item.id === id))) errors.push(`UNKNOWN_COVERAGE:${contract.unitId}`);
    if (Object.values(contract.dimensions).some(value => value < 1 || value > 5)) errors.push(`SCORE_OUT_OF_RANGE:${contract.unitId}`);
  }
  for (const competency of PHASE303_AI_COMPETENCIES) {
    if (!competency.unitIds.length || competency.unitIds.some(id => !unitIds.has(id))) errors.push(`COMPETENCY_UNIT_MISSING:${competency.id}`);
    if (!competency.practice || !competency.artifact || !competency.boundary) errors.push(`COMPETENCY_PRACTICE_MISSING:${competency.id}`);
  }
  if (PHASE303_FIRST_STAGE_FLOW.length !== 12) errors.push("FIRST_STAGE_COUNT_MISMATCH");
  if (PHASE303_FIRST_STAGE_FLOW.some(step => !step.title || !step.oneAction || !step.expectedResult || !step.nextStep)) errors.push("FIRST_STAGE_CONTENT_MISSING");
  if (PHASE303_CURRICULUM_VERSION <= PHASE302_CURRICULUM_VERSION) errors.push("VERSION_NOT_ADVANCED");
  return { valid: errors.length === 0, errors };
}

const validation = validatePhase303Curriculum();
if (!validation.valid) throw new Error(validation.errors.join("\n"));
