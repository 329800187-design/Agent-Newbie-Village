import { PHASE32_LESSON_REGISTRY } from "./phase32-lessons";
import { getPhase301TeachingFlow, type Phase301ScaffoldStep, type Phase301StageId } from "./phase301-curriculum";
import { PHASE302_CURRICULUM_VERSION } from "./phase302-teaching-quality";

export type Phase30LearningMode = "GUIDED" | "ASSISTED" | "INDEPENDENT";

export interface Phase30TeachingContract {
  unitId: string;
  lessonId: string;
  title: string;
  learningGoal: string;
  prerequisites: string[];
  realWorldScenario: string;
  whyItMatters: string;
  plainLanguageExplanation: string;
  professionalConcept: string;
  peipeiDemo: string;
  guidedOperation: string[];
  independentPractice: string;
  commonErrors: string[];
  diagnosis: string[];
  hints: string[];
  challenge: string;
  runtimeContract: string;
  validation: string[];
  artifact: { type: string; description: string };
  summary: string;
  nextStep: string;
  modes: Record<Phase30LearningMode, string>;
  stageId: Phase301StageId;
  everydayExample: string;
  minimumRunnableExample: string;
  observableResult: string;
  scaffold: Phase301ScaffoldStep[];
  errorTeaching: { where: string; why: string; check: string; minimalFix: string; retry: string };
}

export interface Phase30WorldDefinition {
  worldId: string;
  title: string;
  theme: string;
  learningOutcome: string;
  beginnerQuestion: string;
  requiredSkills: string[];
}

export interface Phase30PrologueLesson {
  lessonId: string;
  title: string;
  goal: string;
  plainLanguageExplanation: string;
  guidedOperation: string[];
  validation: string;
  artifact: string;
  nextStep: string;
}

export const PHASE30_CURRICULUM_VERSION = PHASE302_CURRICULUM_VERSION;

export const PHASE30_PROLOGUE: readonly Phase30PrologueLesson[] = [
  {
    lessonId: "prologue-interface",
    title: "认识新手村的三块区域",
    goal: "知道地图、任务和实训工作台分别解决什么问题。",
    plainLanguageExplanation: "地图告诉你往哪里走，任务告诉你这一关要留下什么证据，工作台让你亲手运行和修复。",
    guidedOperation: ["点击世界地图查看一条开放路线", "打开当前任务并找到学习目标", "进入实训工作台，观察输入、运行、结果三个区域"],
    validation: "学习者亲自打开地图、任务和工作台，并能说出三者的区别。",
    artifact: "prologue-interface-note",
    nextStep: "认识文件和文件夹。",
  },
  {
    lessonId: "prologue-map",
    title: "读懂课程地图",
    goal: "理解开放、进行中、失败和完成四种节点状态。",
    plainLanguageExplanation: "地图不是装饰；它把真实学习进度投影出来，点击节点不会直接授予完成。",
    guidedOperation: ["找到入口节点和下一开放节点", "查看一个锁定节点的前置条件", "切换到任务页确认当前 Unit"],
    validation: "学习者能从状态和前置条件解释下一步，而不是只凭颜色猜测。",
    artifact: "prologue-route-observation",
    nextStep: "学习文件与文件夹。",
  },
  {
    lessonId: "prologue-files",
    title: "第一次认识文件和文件夹",
    goal: "区分资料、草稿、作品和备份。",
    plainLanguageExplanation: "文件夹像房间，文件像房间里的物品；把源资料和输出作品分开，才能安全修改和回滚。",
    guidedOperation: ["打开一个只读课程资料", "查看一个作品清单", "识别输入、输出和备份三个位置"],
    validation: "学习者能指出源资料、草稿、交付物和备份各自的用途。",
    artifact: "prologue-file-map",
    nextStep: "创建第一个个人项目。",
  },
  {
    lessonId: "prologue-projects",
    title: "项目和作品有什么不同",
    goal: "知道项目是持续编辑空间，作品是一次可导出的成果。",
    plainLanguageExplanation: "项目保存你正在做的事情，作品保存某次运行的可验证结果；两者都可以继续打开。",
    guidedOperation: ["打开一个综合项目草稿", "查看项目的输入和验收条件", "预览一份可导出的作品清单"],
    validation: "学习者能说明为什么一个结果需要配置、轨迹和文件清单才能称为作品。",
    artifact: "prologue-project-note",
    nextStep: "学习保存、导出和恢复。",
  },
  {
    lessonId: "prologue-save-export",
    title: "保存、导出和恢复",
    goal: "完成一次本地保存和备份校验。",
    plainLanguageExplanation: "保存让软件记住进度，导出让你带走作品，备份让你能在升级或换设备前恢复。",
    guidedOperation: ["查看当前本地保存状态", "导出一份学习存档", "验证存档 Hash，不直接覆盖当前数据"],
    validation: "学习者得到一份通过完整性校验的备份，并能解释恢复前为什么要预览。",
    artifact: "prologue-save-receipt",
    nextStep: "完成第一次真实操作。",
  },
  {
    lessonId: "prologue-first-operation",
    title: "留下第一条运行证据",
    goal: "用一个最小任务完成输入、运行、验证和保存闭环。",
    plainLanguageExplanation: "你不需要先学会所有名词；先亲手完成一次小任务，再从运行结果理解每个部分。",
    guidedOperation: ["填写一个工作目标", "运行本地确定性练习", "查看成功或失败证据", "保存并返回地图"],
    validation: "Runtime 生成 ExecutionReceipt，学习记录和 Artifact 均能从同一份本地存档读回。",
    artifact: "prologue-first-receipt",
    nextStep: "进入 W1 AI 启蒙营。",
  },
];

export const PHASE30_WORLDS: readonly Phase30WorldDefinition[] = [
  { worldId: "ai-camp", title: "AI 启蒙营", theme: "先认识 AI 的能力边界，再让工具帮忙。", learningOutcome: "能区分事实、推断、未知并保护资料。", beginnerQuestion: "AI 能帮我做什么，又不能替我证明什么？", requiredSkills: ["目标", "证据", "验证", "隐私"] },
  { worldId: "black-window-village", title: "数字工具村", theme: "认识文件、目录和可重复的工具动作。", learningOutcome: "能使用文件、目录和基本终端。", beginnerQuestion: "资料在哪里，结果要保存到哪里？", requiredSkills: ["路径", "文件", "作品", "版本"] },
  { worldId: "code-forest", title: "程序逻辑森林", theme: "用程序表达顺序、分支和数据。", learningOutcome: "能理解并编写基础 Python。", beginnerQuestion: "我怎样把重复动作写成规则？", requiredSkills: ["状态", "控制流", "函数", "JSON"] },
  { worldId: "c-language-mine", title: "C 语言边界矿", theme: "用独立选修理解底层边界，不阻塞主线。", learningOutcome: "能识别基础内存边界风险。", beginnerQuestion: "数据的边界和所有权在哪里？", requiredSkills: ["边界", "所有权", "安全访问"] },
  { worldId: "python-garden", title: "Python 实战花园", theme: "把真实表格变成可靠的数据处理工具。", learningOutcome: "能完成真实数据处理。", beginnerQuestion: "怎样让一批杂乱资料稳定变干净？", requiredSkills: ["类型", "空值", "重复", "统计"] },
  { worldId: "runtime-workshop", title: "应用连接站", theme: "理解运行环境、错误、JSON 和本地连接。", learningOutcome: "能解释程序执行、结构化数据和 API。", beginnerQuestion: "程序为什么能运行，又为什么会失败？", requiredSkills: ["Runtime", "JSON", "API", "错误", "恢复"] },
  { worldId: "agent-workshop", title: "智能体工坊", theme: "从 Prompt、上下文开始，把目标、工具、记忆和权限组成 Agent。", learningOutcome: "能构造可验证的模型请求并配置 Agent。", beginnerQuestion: "怎样让 AI 的回答稳定，并进一步完成有证据的任务？", requiredSkills: ["Prompt", "上下文", "配置", "工具", "Memory", "Trace"] },
  { worldId: "workflow-factory", title: "工作流工场", theme: "把可重复的任务编排成可验证作品。", learningOutcome: "能设计、运行、验证 Workflow。", beginnerQuestion: "怎样把一次成功变成可重复的流程？", requiredSkills: ["节点", "分支", "审批", "评估"] },
];

function modeText(title: string, lessonMode: string): Record<Phase30LearningMode, string> {
  return {
    GUIDED: `培培演示“${title}”：${lessonMode}，学习者按步骤完成第一次运行。`,
    ASSISTED: `减少一步提示，只在“${title}”出现失败证据时给出分级线索。`,
    INDEPENDENT: `使用新输入独立完成“${title}”，只提供验收条件，不代填答案。`,
  };
}

export const PHASE30_UNIT_CONTRACTS: readonly Phase30TeachingContract[] = PHASE32_LESSON_REGISTRY.map(lesson => {
  const flow = getPhase301TeachingFlow(lesson.unitId);
  return {
    unitId: lesson.unitId,
    lessonId: lesson.lessonId,
    title: lesson.title,
    learningGoal: lesson.learningGoals[0] ?? `完成 ${lesson.title} 的一次真实操作。`,
    prerequisites: [...flow.prerequisites],
    realWorldScenario: flow.agentUse,
    whyItMatters: flow.why,
    plainLanguageExplanation: lesson.explanation,
    professionalConcept: lesson.knowledgePoints[0] ?? "可观察的工程边界",
    peipeiDemo: flow.minimumRunnableExample,
    guidedOperation: [...flow.guidedOperation],
    independentPractice: flow.independentChallenge,
    commonErrors: [...lesson.commonErrors],
    diagnosis: [flow.errorTeaching.check],
    hints: [...lesson.hints],
    challenge: flow.independentChallenge,
    runtimeContract: lesson.operation.instructions,
    validation: [...lesson.validationRules, ...lesson.completionConditions],
    artifact: { ...lesson.artifact },
    summary: lesson.ahaMoment,
    nextStep: lesson.nextStep,
    modes: {
      GUIDED: flow.scaffold.find(step => step.mode === "GUIDED")?.instruction ?? modeText(lesson.title, lesson.operation.instructions).GUIDED,
      ASSISTED: flow.scaffold.find(step => step.mode === "ASSISTED")?.instruction ?? modeText(lesson.title, lesson.operation.instructions).ASSISTED,
      INDEPENDENT: flow.scaffold.find(step => step.mode === "INDEPENDENT")?.instruction ?? modeText(lesson.title, lesson.operation.instructions).INDEPENDENT,
    },
    stageId: flow.stageId,
    everydayExample: flow.everydayExample,
    minimumRunnableExample: flow.minimumRunnableExample,
    observableResult: flow.observableResult,
    scaffold: [...flow.scaffold],
    errorTeaching: { ...flow.errorTeaching },
  };
});

const unitIds = new Set(PHASE30_UNIT_CONTRACTS.map(contract => contract.unitId));
if (unitIds.size !== PHASE32_LESSON_REGISTRY.length) throw new Error("PHASE30_UNIT_CONTRACT_DUPLICATE");
