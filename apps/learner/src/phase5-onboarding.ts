import type { LabValue } from "../../../packages/learning-runtime/src";

export type Phase5OnboardingStep = "FIRST_LAUNCH_GUIDE" | "LEARNER_GOAL" | "LEARNING_PATH_INTRODUCTION" | "FIRST_LESSON" | "FIRST_EXERCISE" | "FIRST_EXECUTION" | "FIRST_REWARD" | "FIRST_SAVE" | "DONE";

export interface Phase5OnboardingState {
  step: Phase5OnboardingStep;
  learnerGoal: string;
  startedAt: string;
  completedAt?: string;
  firstRunId?: string;
  rewardId?: string;
}

export const DEFAULT_LEARNER_GOAL = "work-brief";

export function createPhase5Onboarding(now = new Date().toISOString()): Phase5OnboardingState {
  return { step: "FIRST_LAUNCH_GUIDE", learnerGoal: DEFAULT_LEARNER_GOAL, startedAt: now };
}

function isRecord(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === "object" && !Array.isArray(value); }
function step(value: unknown): Phase5OnboardingStep {
  return ["FIRST_LAUNCH_GUIDE", "LEARNER_GOAL", "LEARNING_PATH_INTRODUCTION", "FIRST_LESSON", "FIRST_EXERCISE", "FIRST_EXECUTION", "FIRST_REWARD", "FIRST_SAVE", "DONE"].includes(String(value)) ? value as Phase5OnboardingStep : "FIRST_LAUNCH_GUIDE";
}

export function readPhase5Onboarding(settings: Record<string, LabValue>, now = new Date().toISOString()): Phase5OnboardingState {
  const saved = settings.phase5Onboarding;
  if (!isRecord(saved)) return createPhase5Onboarding(now);
  return {
    step: step(saved.step),
    learnerGoal: typeof saved.learnerGoal === "string" && saved.learnerGoal.trim() ? saved.learnerGoal : DEFAULT_LEARNER_GOAL,
    startedAt: typeof saved.startedAt === "string" ? saved.startedAt : now,
    ...(typeof saved.completedAt === "string" ? { completedAt: saved.completedAt } : {}),
    ...(typeof saved.firstRunId === "string" ? { firstRunId: saved.firstRunId } : {}),
    ...(typeof saved.rewardId === "string" ? { rewardId: saved.rewardId } : {}),
  };
}

export function onboardingNext(state: Phase5OnboardingState, action: "START" | "GOAL_SAVED" | "PATH_SEEN" | "LESSON_OPENED" | "EXERCISE_OPENED" | "EXECUTION_STARTED" | "REWARD_EARNED" | "SAVE_COMMITTED", data: Partial<Phase5OnboardingState> = {}, now = new Date().toISOString()): Phase5OnboardingState {
  const next: Record<Phase5OnboardingStep, Phase5OnboardingStep> = {
    FIRST_LAUNCH_GUIDE: "LEARNER_GOAL",
    LEARNER_GOAL: "LEARNING_PATH_INTRODUCTION",
    LEARNING_PATH_INTRODUCTION: "FIRST_LESSON",
    FIRST_LESSON: "FIRST_EXERCISE",
    FIRST_EXERCISE: "FIRST_EXECUTION",
    FIRST_EXECUTION: "FIRST_REWARD",
    FIRST_REWARD: "FIRST_SAVE",
    FIRST_SAVE: "DONE",
    DONE: "DONE",
  };
  const stepByAction: Record<string, Phase5OnboardingStep> = {
    START: "LEARNER_GOAL", GOAL_SAVED: "LEARNING_PATH_INTRODUCTION", PATH_SEEN: "FIRST_LESSON", LESSON_OPENED: "FIRST_EXERCISE", EXERCISE_OPENED: "FIRST_EXECUTION", EXECUTION_STARTED: "FIRST_EXECUTION", REWARD_EARNED: "FIRST_REWARD", SAVE_COMMITTED: state.step === "FIRST_REWARD" ? "FIRST_SAVE" : "DONE",
  };
  const target = stepByAction[action] ?? next[state.step];
  return {
    ...state,
    ...data,
    step: target,
    ...(target === "DONE" ? { completedAt: now } : {}),
  };
}

const steps: Array<{ id: Phase5OnboardingStep; title: string; body: string }> = [
  { id: "FIRST_LAUNCH_GUIDE", title: "先认识新手村", body: "这里不是只看名词的课程，而是一条从目标、资料到可验证作品的离线练习路线。" },
  { id: "LEARNER_GOAL", title: "选择你的第一个目标", body: "先从工作资料整理开始：它会把 Prompt、文件、Trace 和导出物连成一条线。" },
  { id: "LEARNING_PATH_INTRODUCTION", title: "培培带你看路线", body: "八个世界逐步增加复杂度；每一关都要留下证据，选修探索不会阻塞主线。" },
  { id: "FIRST_LESSON", title: "打开第一课", body: "第一课先练习把事实、推断和未知分开，这是所有 Agent 验证的起点。" },
  { id: "FIRST_EXERCISE", title: "开始第一次操作", body: "请进入当前任务，亲自填写分类并运行验证；系统不会用介绍弹窗替你完成。" },
  { id: "FIRST_EXECUTION", title: "观察一次真实运行", body: "提交后查看状态、失败证据或成功产物；失败也会成为下一步修复线索。" },
  { id: "FIRST_REWARD", title: "获得第一条成长记录", body: "只有 Unit validator 接受并生成 Artifact，才会点亮第一条成就。" },
  { id: "FIRST_SAVE", title: "保存并继续冒险", body: "学习状态写入同一份本地 IndexedDB 存档，关闭后可以继续。" },
];

export function renderPhase5Onboarding(state: Phase5OnboardingState): string {
  if (state.step === "DONE") return "";
  const index = Math.max(0, steps.findIndex(item => item.id === state.step));
  const current = steps[index] ?? steps[0];
  const progress = Math.round(((index + 1) / steps.length) * 100);
  const control = state.step === "LEARNER_GOAL"
    ? `<label class="onboarding-goal">第一个学习目标<select data-field="onboarding-goal"><option value="work-brief" ${state.learnerGoal === "work-brief" ? "selected" : ""}>整理工作资料并生成结构化简报</option><option value="python-cleaning" ${state.learnerGoal === "python-cleaning" ? "selected" : ""}>用 Python 清洗一份表格</option><option value="local-agent" ${state.learnerGoal === "local-agent" ? "selected" : ""}>配置一个本地 Agent</option></select></label><button type="button" data-action="onboarding-goal">保存目标</button>`
    : state.step === "FIRST_LESSON" ? `<button type="button" data-action="onboarding-open-task">打开第一课</button>`
      : state.step === "FIRST_EXERCISE" ? `<button type="button" data-action="onboarding-open-exercise">进入实际练习</button>`
        : `<button type="button" data-action="onboarding-next">${state.step === "FIRST_SAVE" ? "完成引导并继续" : "继续"}</button>`;
  return `<section class="phase5-onboarding" data-testid="onboarding-panel" data-onboarding-step="${current.id}"><div class="phase5-onboarding__meta"><span class="eyebrow">FIRST LAUNCH · ${current.id}</span><strong>${index + 1}/${steps.length}</strong></div><div class="phase5-onboarding__progress"><span style="width:${progress}%"></span></div><div class="phase5-onboarding__body"><div><h2>${current.title}</h2><p>${current.body}</p><small>培培负责目标，小黑会在真实状态异常时提醒你验证。</small></div><div class="phase5-onboarding__actions">${control}</div></div></section>`;
}
