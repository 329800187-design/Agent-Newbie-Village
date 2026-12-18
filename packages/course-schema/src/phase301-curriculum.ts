import { COURSE_UNITS } from "./registry";
import type { CourseUnit } from "./types";
import { PHASE32_LESSON_REGISTRY, type Phase32LessonContent } from "./phase32-lessons";

/**
 * Agent 新手村 3.0.1 is a teaching-order release, not a visual reset.  The
 * old Unit ids remain stable so existing evidence and project bundles can be
 * read, while this file is the single source of truth for the beginner path.
 */
export const PHASE301_CURRICULUM_VERSION = "agent-village-3.0.1-curriculum-v1" as const;

export type Phase301StageId =
  | "ai-foundations"
  | "digital-tools"
  | "python-basics"
  | "program-execution"
  | "network-and-data"
  | "llm-and-structured-output"
  | "agent-core"
  | "workflow-ecosystem"
  | "reliability-and-safety"
  | "independent-capstone";

export interface Phase301StageDefinition {
  stageId: Phase301StageId;
  order: number;
  title: string;
  plainLanguageGoal: string;
  learnerCanDo: string;
  unlockQuestion: string;
  worldIds: string[];
}

export interface Phase301ErrorTeaching {
  where: string;
  why: string;
  check: string;
  minimalFix: string;
  retry: string;
}

export interface Phase301ScaffoldStep {
  mode: "GUIDED" | "ASSISTED" | "BREAKDOWN" | "PRINCIPLE" | "INDEPENDENT";
  label: string;
  instruction: string;
}

export interface Phase301TeachingFlow {
  unitId: string;
  order: number;
  stageId: Phase301StageId;
  stageTitle: string;
  prerequisites: string[];
  why: string;
  everydayExample: string;
  minimumRunnableExample: string;
  guidedOperation: string[];
  observableResult: string;
  scaffold: Phase301ScaffoldStep[];
  independentChallenge: string;
  errorTeaching: Phase301ErrorTeaching;
  agentUse: string;
  artifact: string;
  nextKnowledge: string;
}

export const PHASE301_STAGES: readonly Phase301StageDefinition[] = [
  {
    stageId: "ai-foundations",
    order: 1,
    title: "数字工具与 AI 基础认知",
    plainLanguageGoal: "先知道 AI 能做什么、不能证明什么，以及怎样保护资料。",
    learnerCanDo: "把目标、证据、隐私和未知项说清楚。",
    unlockQuestion: "我到底要让工具帮我完成什么？",
    worldIds: ["ai-camp"],
  },
  {
    stageId: "digital-tools",
    order: 2,
    title: "文件、程序与终端",
    plainLanguageGoal: "认识文件、文件夹、路径和可重复的工具动作。",
    learnerCanDo: "找到输入、创建副本、查看差异并保存作品。",
    unlockQuestion: "资料在哪里，结果应该保存到哪里？",
    worldIds: ["black-window-village"],
  },
  {
    stageId: "python-basics",
    order: 3,
    title: "Python 基础与代码阅读",
    plainLanguageGoal: "先读懂变量、流程和函数，再让代码处理真实资料。",
    learnerCanDo: "看懂小段 Python，修改一个变量或规则并观察结果。",
    unlockQuestion: "怎样把重复动作写成规则？",
    worldIds: ["code-forest", "python-garden"],
  },
  {
    stageId: "program-execution",
    order: 4,
    title: "程序执行、错误与调试",
    plainLanguageGoal: "知道程序如何运行、错误在哪里发生，以及如何做最小修复。",
    learnerCanDo: "从输出、错误和执行轨迹定位首个失败。",
    unlockQuestion: "程序为什么能运行，又为什么会停下来？",
    worldIds: ["runtime-workshop"],
  },
  {
    stageId: "network-and-data",
    order: 5,
    title: "网络、JSON 与 API",
    plainLanguageGoal: "把请求、响应和结构化数据当成可检查的契约。",
    learnerCanDo: "阅读 JSON，检查请求和响应，并解释接口错误。",
    unlockQuestion: "两个程序怎样用同一种格式交换信息？",
    worldIds: ["runtime-workshop"],
  },
  {
    stageId: "llm-and-structured-output",
    order: 6,
    title: "大模型、Prompt、上下文与结构化输出",
    plainLanguageGoal: "把任务、资料、约束和输出格式写成可验证请求。",
    learnerCanDo: "构造有来源、有边界、可复用的模型请求。",
    unlockQuestion: "我怎样让 AI 的回答更稳定、更容易检查？",
    worldIds: ["agent-workshop"],
  },
  {
    stageId: "agent-core",
    order: 7,
    title: "Agent、工具与记忆",
    plainLanguageGoal: "理解 Agent 如何选择工具、保留上下文并限制权限。",
    learnerCanDo: "配置一个有边界、可追踪、可恢复的本地 Agent。",
    unlockQuestion: "怎样让 AI 不只聊天，而是完成有证据的任务？",
    worldIds: ["agent-workshop"],
  },
  {
    stageId: "workflow-ecosystem",
    order: 8,
    title: "Workflow、Memory、Skill 与 MCP",
    plainLanguageGoal: "把一次成功拆成可以编辑、复用和交接的流程。",
    learnerCanDo: "选择 Prompt、Workflow 或 Agent，并理解 Skill 与 MCP 的边界。",
    unlockQuestion: "怎样把一次成功变成可重复的流程？",
    worldIds: ["workflow-factory"],
  },
  {
    stageId: "reliability-and-safety",
    order: 9,
    title: "Harness、Evals、可靠性与安全",
    plainLanguageGoal: "用测试、审批、恢复和证据保护真实运行。",
    learnerCanDo: "为 Agent 加回归测试、权限、审批和断点恢复。",
    unlockQuestion: "我怎么知道这次成功不会在下一次悄悄失败？",
    worldIds: ["workflow-factory"],
  },
  {
    stageId: "independent-capstone",
    order: 10,
    title: "独立开发完整 AI 应用",
    plainLanguageGoal: "从需求到作品、评估和独立验收完成一个真实项目。",
    learnerCanDo: "不依赖标准答案，在新输入上解释、调试和交付 Agent 应用。",
    unlockQuestion: "我能不能把方法迁移到一个没见过的问题？",
    worldIds: ["workflow-factory"],
  },
];

/** The beginner order deliberately postpones JSON-heavy Prompt configuration. */
export const PHASE301_UNIT_ORDER = [
  "m0_ai_boundary", "m0_verify", "m0_privacy",
  "m1_terminal", "m1_files", "m1_git", "m1_artifact",
  "m2_state", "m2_control_flow", "m2_function_io", "m2_trace", "m2_c_elective",
  "m3_python_basics", "m3_python_control_flow", "m3_tool_function", "m3_script",
  "m3_runtime", "m3_debug", "m3_data_json", "m3_http_api",
  "m0_prompt_context", "m0_agent_map",
  "m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact",
  "m5_skill", "m5_workflow", "m5_executor_choice", "m5_mcp", "m5_multi_agent_elective",
  "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops",
  "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat",
] as const;

const PREREQUISITES: Record<string, string[]> = {
  m0_ai_boundary: [],
  m0_verify: ["m0_ai_boundary"],
  m0_privacy: ["m0_verify"],
  m1_terminal: ["m0_privacy"],
  m1_files: ["m1_terminal"],
  m1_git: ["m1_files"],
  m1_artifact: ["m1_files", "m0_verify"],
  m2_state: ["m1_artifact"],
  m2_control_flow: ["m2_state"],
  m2_function_io: ["m2_control_flow"],
  m2_trace: ["m2_function_io"],
  m2_c_elective: ["m2_trace"],
  m3_python_basics: ["m2_trace"],
  m3_python_control_flow: ["m3_python_basics"],
  m3_tool_function: ["m3_python_control_flow"],
  m3_script: ["m3_tool_function", "m1_files"],
  m3_runtime: ["m3_script"],
  m3_debug: ["m3_runtime"],
  m3_data_json: ["m3_debug"],
  m3_http_api: ["m3_data_json"],
  m0_prompt_context: ["m3_http_api"],
  m0_agent_map: ["m0_prompt_context", "m0_privacy"],
  m4_agent_model: ["m0_agent_map", "m2_function_io"],
  m4_tool_call: ["m4_agent_model", "m3_tool_function"],
  m4_loop: ["m4_tool_call", "m2_trace"],
  m4_memory_rag: ["m4_agent_model", "m3_data_json"],
  m4_agent_trace: ["m4_loop", "m4_memory_rag"],
  m4_agent_artifact: ["m4_agent_trace", "m1_artifact"],
  m5_skill: ["m0_prompt_context", "m4_agent_artifact"],
  m5_workflow: ["m5_skill", "m4_tool_call"],
  m5_executor_choice: ["m5_workflow", "m4_agent_model"],
  m5_mcp: ["m5_skill", "m4_tool_call"],
  m5_multi_agent_elective: ["m4_agent_trace"],
  m6_eval_trace: ["m5_executor_choice", "m4_agent_artifact"],
  m6_guardrail_approval: ["m6_eval_trace"],
  m6_runtime_ops: ["m6_guardrail_approval"],
  m7_capstone_brief: ["m6_runtime_ops"],
  m7_capstone_build: ["m7_capstone_brief", "m4_agent_artifact"],
  m7_capstone_uat: ["m7_capstone_build", "m6_runtime_ops"],
};

const electiveIds = new Set(["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"]);
const lessonByUnit = new Map(PHASE32_LESSON_REGISTRY.map(lesson => [lesson.unitId, lesson]));
const stageByUnit = new Map<string, Phase301StageId>([
  ["m0_ai_boundary", "ai-foundations"], ["m0_verify", "ai-foundations"], ["m0_privacy", "ai-foundations"],
  ["m1_terminal", "digital-tools"], ["m1_files", "digital-tools"], ["m1_git", "digital-tools"], ["m1_artifact", "digital-tools"],
  ["m2_state", "python-basics"], ["m2_control_flow", "python-basics"], ["m2_function_io", "python-basics"], ["m2_trace", "python-basics"], ["m2_c_elective", "python-basics"],
  ["m3_python_basics", "python-basics"], ["m3_python_control_flow", "python-basics"], ["m3_tool_function", "python-basics"], ["m3_script", "python-basics"],
  ["m3_runtime", "program-execution"], ["m3_debug", "program-execution"],
  ["m3_data_json", "network-and-data"], ["m3_http_api", "network-and-data"],
  ["m0_prompt_context", "llm-and-structured-output"], ["m0_agent_map", "llm-and-structured-output"],
  ["m4_agent_model", "agent-core"], ["m4_tool_call", "agent-core"], ["m4_loop", "agent-core"], ["m4_memory_rag", "agent-core"], ["m4_agent_trace", "agent-core"], ["m4_agent_artifact", "agent-core"],
  ["m5_skill", "workflow-ecosystem"], ["m5_workflow", "workflow-ecosystem"], ["m5_executor_choice", "workflow-ecosystem"], ["m5_mcp", "workflow-ecosystem"], ["m5_multi_agent_elective", "workflow-ecosystem"],
  ["m6_eval_trace", "reliability-and-safety"], ["m6_guardrail_approval", "reliability-and-safety"], ["m6_runtime_ops", "reliability-and-safety"],
  ["m7_capstone_brief", "independent-capstone"], ["m7_capstone_build", "independent-capstone"], ["m7_capstone_uat", "independent-capstone"],
]);

const stageById = new Map(PHASE301_STAGES.map(stage => [stage.stageId, stage]));

export const PHASE301_COURSE_UNITS: readonly CourseUnit[] = PHASE301_UNIT_ORDER.map(unitId => {
  const existing = COURSE_UNITS.find(unit => unit.unitId === unitId);
  if (!existing) throw new Error(`PHASE301_UNKNOWN_UNIT:${unitId}`);
  return { ...existing, prerequisites: [...(PREREQUISITES[unitId] ?? [])], elective: electiveIds.has(unitId) };
});

function stageTitle(stageId: Phase301StageId): string {
  return stageById.get(stageId)?.title ?? stageId;
}

function everydayExample(lesson: Phase32LessonContent): string {
  return `生活里的${lesson.title}：先把“${lesson.why}”变成一个小动作，再看它留下的结果，而不是凭感觉判断成功。`;
}

function makeFlow(lesson: Phase32LessonContent, order: number): Phase301TeachingFlow {
  const stageId = stageByUnit.get(lesson.unitId);
  if (!stageId) throw new Error(`PHASE301_STAGE_MISSING:${lesson.unitId}`);
  const steps = lesson.steps.length ? lesson.steps : [lesson.operation.instructions];
  const firstHint = lesson.hints[0] ?? "先观察输入、运行结果和失败证据，再做一个最小修改。";
  const diagnosis = lesson.diagnostics[0] ?? "比较输入、运行结果和验证条件，找出第一个不一致的地方。";
  const repair = lesson.repairTask || "只修改导致失败的最小部分，然后重新运行。";
  return {
    unitId: lesson.unitId,
    order,
    stageId,
    stageTitle: stageTitle(stageId),
    prerequisites: [...(PREREQUISITES[lesson.unitId] ?? [])],
    why: lesson.why,
    everydayExample: everydayExample(lesson),
    minimumRunnableExample: lesson.example,
    guidedOperation: steps,
    observableResult: `观察 Runtime 生成的输入、输出、状态和 ${lesson.artifact.type}；通过条件是：${lesson.validationRules.join("；")}`,
    scaffold: [
      { mode: "GUIDED", label: "跟着做", instruction: `培培带你完成：${lesson.operation.instructions}` },
      { mode: "ASSISTED", label: "提示一下", instruction: firstHint },
      { mode: "BREAKDOWN", label: "分步骤解析", instruction: diagnosis },
      { mode: "PRINCIPLE", label: "查看原理", instruction: `${lesson.explanation} ${lesson.principle}` },
      { mode: "INDEPENDENT", label: "独立挑战", instruction: lesson.challenge },
    ],
    independentChallenge: lesson.challenge,
    errorTeaching: {
      where: lesson.failureEvidence[0] ?? `检查 ${lesson.title} 的运行结果`,
      why: lesson.commonErrors[0] ?? "输入没有满足本关的最小契约。",
      check: diagnosis,
      minimalFix: repair,
      retry: "完成最小修改后点击“重新尝试”，比较这次的失败证据、输出和验证结果。",
    },
    agentUse: lesson.agentUseCase,
    artifact: `${lesson.artifact.type} · ${lesson.artifact.description}`,
    nextKnowledge: lesson.nextStep,
  };
}

export const PHASE301_TEACHING_FLOW: readonly Phase301TeachingFlow[] = PHASE301_UNIT_ORDER.map((unitId, index) => {
  const lesson = lessonByUnit.get(unitId);
  if (!lesson) throw new Error(`PHASE301_LESSON_MISSING:${unitId}`);
  return makeFlow(lesson, index + 1);
});

const flowByUnit = new Map(PHASE301_TEACHING_FLOW.map(flow => [flow.unitId, flow]));

export function getPhase301TeachingFlow(unitId: string): Phase301TeachingFlow {
  const flow = flowByUnit.get(unitId);
  if (!flow) throw new Error(`PHASE301_FLOW_NOT_FOUND:${unitId}`);
  return structuredClone(flow);
}

export function validatePhase301Curriculum(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const ids = new Set<string>(PHASE301_UNIT_ORDER);
  if (ids.size !== COURSE_UNITS.length) errors.push("UNIT_ORDER_INCOMPLETE");
  if (PHASE301_UNIT_ORDER.length !== PHASE32_LESSON_REGISTRY.length) errors.push("LESSON_ORDER_INCOMPLETE");
  for (const unit of PHASE301_COURSE_UNITS) {
    for (const prerequisite of unit.prerequisites) if (!ids.has(prerequisite)) errors.push(`UNKNOWN_PREREQUISITE:${unit.unitId}:${prerequisite}`);
    if (unit.prerequisites.includes(unit.unitId)) errors.push(`SELF_PREREQUISITE:${unit.unitId}`);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (unitId: string): void => {
    if (visiting.has(unitId)) { errors.push(`PREREQUISITE_CYCLE:${unitId}`); return; }
    if (visited.has(unitId)) return;
    visiting.add(unitId);
    for (const prerequisite of PREREQUISITES[unitId] ?? []) visit(prerequisite);
    visiting.delete(unitId);
    visited.add(unitId);
  };
  for (const unitId of PHASE301_UNIT_ORDER) visit(unitId);
  for (const flow of PHASE301_TEACHING_FLOW) {
    if (flow.scaffold.length !== 5) errors.push(`SCAFFOLD_INCOMPLETE:${flow.unitId}`);
    if (!flow.minimumRunnableExample || !flow.independentChallenge) errors.push(`PRACTICE_CONTRACT_INCOMPLETE:${flow.unitId}`);
  }
  return { valid: errors.length === 0, errors };
}

const curriculumCheck = validatePhase301Curriculum();
if (!curriculumCheck.valid) throw new Error(curriculumCheck.errors.join("\n"));
