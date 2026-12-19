import type { Phase301StageId } from "./phase301-curriculum";

/**
 * Product-level contracts for the 3.1 transformation.
 *
 * The course manifest and legacy Unit ids remain the compatibility boundary.
 * These records describe the learner-facing product flow that sits on top of
 * that stable curriculum: a daily task, a practical workshop and evidence-led
 * growth. Keeping this contract separate lets the shell evolve without
 * rewriting the 39-unit registry or invalidating old saves.
 */
export const PHASE310_RELEASE_VERSION = "3.1.0" as const;
export const PHASE310_PRODUCT_VERSION = "agent-village-3.1.0-product-v1" as const;
export const PHASE310_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.1.0" as const;

export type Phase310WorkshopTaskId =
  | "meeting-brief"
  | "weekly-report"
  | "csv-cleaning"
  | "file-organizer"
  | "knowledge-retrieval"
  | "customer-routing";

export interface Phase310WorkshopTask {
  id: Phase310WorkshopTaskId;
  title: string;
  everydayGoal: string;
  why: string;
  sampleFiles: string[];
  runtime: "WORK_BRIEF" | "PYTHON" | "RETRIEVAL" | "AGENT";
  route: "task" | "labs";
  lab?: "python" | "retrieval" | "agent";
  stageId: Phase301StageId;
  beginnerSteps: string[];
  artifact: string;
}

export const PHASE310_WORKSHOP_TASKS: readonly Phase310WorkshopTask[] = [
  {
    id: "meeting-brief",
    title: "整理会议记录，生成工作简报",
    everydayGoal: "把会议记录、项目进展和周更资料整理成一份可核对的简报和待办清单。",
    why: "这是一个真实工作中常见、又能清楚看到输入、规则、结果和来源的第一任务。",
    sampleFiles: ["会议记录", "项目进展", "每周更新"],
    runtime: "WORK_BRIEF",
    route: "task",
    stageId: "ai-foundations",
    beginnerSteps: ["先读三份资料", "选择整理目标和输出格式", "运行后检查来源和未知项", "改一项要求并比较第二次结果"],
    artifact: "brief.md、brief.json、待办清单、运行 Trace、可复用配置",
  },
  {
    id: "weekly-report",
    title: "生成工作周报",
    everydayGoal: "用同一套资料处理方式生成一份本周进展、风险和下一步周报。",
    why: "你会发现 Agent 的价值不是替你聊天，而是把重复的整理步骤变成可验证流程。",
    sampleFiles: ["项目进展", "每周更新", "会议记录"],
    runtime: "WORK_BRIEF",
    route: "task",
    stageId: "ai-foundations",
    beginnerSteps: ["把目标改成周报", "保留来源字段", "运行并核对风险", "导出可复用配置"],
    artifact: "周报简报、来源映射和运行记录",
  },
  {
    id: "csv-cleaning",
    title: "清洗一份简单 CSV",
    everydayGoal: "找出重复订单、无效金额和汇总结果。",
    why: "数据清洗能让你看到程序如何逐行处理文件，并学会把警告和结果分开。",
    sampleFiles: ["input.csv"],
    runtime: "PYTHON",
    route: "labs",
    lab: "python",
    stageId: "python-basics",
    beginnerSteps: ["创建虚拟文件", "运行最小 Python 程序", "观察 stdout 和 warning", "换一组数据再次验证"],
    artifact: "cleaned.csv、summary.json、Python 运行收据",
  },
  {
    id: "file-organizer",
    title: "整理多文件资料",
    everydayGoal: "按资料类型和来源把一组文件分成可检查的类别。",
    why: "文件路径是程序与资料的连接点，先在受控样例中理解它，才不会误读任意磁盘目录。",
    sampleFiles: ["notes.md", "report.csv", "todo.txt"],
    runtime: "AGENT",
    route: "labs",
    lab: "agent",
    stageId: "digital-tools",
    beginnerSteps: ["查看文件清单", "只授权读取工具", "运行分类规则", "检查每个文件的理由"],
    artifact: "文件分类清单和工具 Trace",
  },
  {
    id: "knowledge-retrieval",
    title: "建立本地知识库并检索",
    everydayGoal: "从本地样例资料找出与问题相关的段落，并保留来源。",
    why: "检索不是把相似文字当成真相，而是先找到候选资料，再交给人核验。",
    sampleFiles: ["课程笔记", "项目说明", "错误记录"],
    runtime: "RETRIEVAL",
    route: "labs",
    lab: "retrieval",
    stageId: "agent-core",
    beginnerSteps: ["输入一个问题", "查看命中文档和相似度", "核对来源状态", "修改问题后比较结果"],
    artifact: "带来源的上下文和检索报告",
  },
  {
    id: "customer-routing",
    title: "分类客户问题并分配任务",
    everydayGoal: "把客户问题按主题和优先级分类，再决定交给哪个工具或人工处理。",
    why: "这是从固定规则走向 Agent 的一步：先明确目标、工具、权限和停止条件。",
    sampleFiles: ["customer-questions.md"],
    runtime: "AGENT",
    route: "labs",
    lab: "agent",
    stageId: "agent-core",
    beginnerSteps: ["写清分类目标", "只打开需要的工具", "观察决策和参数", "拒绝一次有副作用的操作"],
    artifact: "分类结果、审批记录和 Agent Trace",
  },
] as const;

export interface Phase310FirstSuccessStep {
  id: string;
  title: string;
  action: string;
  evidence: string;
}

export const PHASE310_FIRST_SUCCESS_STEPS: readonly Phase310FirstSuccessStep[] = [
  { id: "open-sources", title: "打开三份本地资料", action: "查看会议记录、项目进展和每周更新。", evidence: "你知道 Agent 将处理哪些输入，而不是凭空生成内容。" },
  { id: "set-goal", title: "说清楚要得到什么", action: "把目标写成‘生成工作简报并列出待办’。", evidence: "目标会进入运行配置，并在 Trace 中留下记录。" },
  { id: "choose-output", title: "选择输出格式", action: "选择简报格式，保留摘要、事实、未知项和下一步。", evidence: "输出字段成为可验证的结构，而不是一段不可检查的文字。" },
  { id: "run", title: "运行一次并观察", action: "点击运行，依次查看 Input、Context、Tool、Output 和 Trace。", evidence: "本地 Runtime 生成真实输出文件和运行收据。" },
  { id: "inspect", title: "检查遗漏和冲突", action: "查看来源映射、未知项和验证结果。", evidence: "你能区分已知事实、需要确认的内容和系统规则。" },
  { id: "change", title: "修改一项要求", action: "修改目标或输出格式，不复制旧答案。", evidence: "第二次运行拥有新的配置 Hash 和输入结果。" },
  { id: "compare", title: "比较两次结果", action: "对照两次运行的配置、输出和 Trace。", evidence: "你能解释变化来自哪一个输入或规则。" },
  { id: "export", title: "导出第一个作品", action: "导出简报、待办、运行记录和可复用配置。", evidence: "作品文件保存在本地项目工作区，可继续修改。" },
] as const;

export const PHASE310_RUNTIME_ANATOMY_LABELS = [
  "Input", "Context", "Decision", "Tool", "Parameters", "Execution", "Output", "Memory", "Validation", "Artifact", "Trace",
] as const;

export function phase310WorkshopTask(id: string): Phase310WorkshopTask {
  return structuredClone(PHASE310_WORKSHOP_TASKS.find(task => task.id === id) ?? PHASE310_WORKSHOP_TASKS[0]);
}

export function phase310FirstSuccessProgress(completedStepIds: readonly string[]): number {
  const completed = new Set(completedStepIds);
  return PHASE310_FIRST_SUCCESS_STEPS.filter(step => completed.has(step.id)).length;
}
