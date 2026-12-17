import { PHASE32_LESSON_REGISTRY } from "./phase32-lessons";

export interface Phase5ErrorTeaching {
  readonly unitId: string;
  readonly symptom: string;
  readonly cause: string;
  readonly observation: string;
  readonly debugging: string;
  readonly repair: string;
  readonly verification: string;
  readonly peipeiRole: string;
  readonly xiaoheiRole: string;
}

/**
 * The lesson registry already contains authored failure material. This view
 * gives the UI and machine checks an explicit symptom -> repair loop without
 * duplicating or replacing the lesson source.
 */
export const PHASE5_ERROR_TEACHING: readonly Phase5ErrorTeaching[] = PHASE32_LESSON_REGISTRY.map(lesson => ({
  unitId: lesson.unitId,
  symptom: lesson.commonErrors[0] ?? "输入或运行结果不符合契约。",
  cause: lesson.diagnostics[0] ?? "先观察输入、状态和输出之间的差异。",
  observation: lesson.failureEvidence[0] ?? "保留失败输出和运行 Trace。",
  debugging: lesson.diagnostics.join("；"),
  repair: lesson.repairTask,
  verification: lesson.validationRules.join("；"),
  peipeiRole: "解释现象、拆小问题、给出渐进提示",
  xiaoheiRole: "根据实际失败证据提醒边界并要求重新验证",
}));

export function phase5ErrorTeaching(unitId: string): Phase5ErrorTeaching {
  const item = PHASE5_ERROR_TEACHING.find(candidate => candidate.unitId === unitId);
  if (!item) throw new Error(`PHASE5_ERROR_TEACHING_MISSING:${unitId}`);
  return item;
}
