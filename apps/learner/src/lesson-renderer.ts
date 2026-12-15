import type { Phase32LessonContent } from "../../../packages/course-schema/src/phase32-lessons";

export interface LessonRenderState {
  failureCount: number;
  showTechnicalDetails: boolean;
  showAha: boolean;
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

export function renderLessonMarkup(lesson: Phase32LessonContent, state: LessonRenderState): string {
  const hintCount = Math.min(lesson.hints.length, Math.max(0, state.failureCount));
  const hints = hintCount === 0 ? "<p class=\"small\">第一次错误后显示方向提示，不会直接给答案。</p>" : lesson.hints.slice(0, hintCount).map((hint, index) => `<li data-hint-level=\"${index + 1}\">${esc(hint)}</li>`).join("");
  return `<article class="lesson-renderer" data-testid="lesson-renderer" data-unit-id="${esc(lesson.unitId)}">
    <section class="lesson-goal-card" data-testid="lesson-goal-card"><span class="eyebrow">第一步 · 目标卡</span><h3>${esc(lesson.title)}</h3><p data-testid="lesson-why">${esc(lesson.why)}</p><p data-testid="lesson-goal">${esc(lesson.learningGoals.join("；"))}</p><p class="small">学会后：${esc(lesson.outcome)}</p></section>
    <section data-testid="lesson-operation"><span class="eyebrow">第二步 · 动手任务</span><p>${esc(lesson.operation.instructions)}</p><ol>${lesson.steps.map(step => `<li>${esc(step)}</li>`).join("")}</ol><p class="small">Agent 场景：${esc(lesson.agentUseCase)}</p></section>
    <section data-testid="lesson-hints"><span class="eyebrow">第三步 · 渐进提示</span><ol>${hints}</ol><p class="small">失败证据：${esc(lesson.failureEvidence.join("；"))}</p><p class="small">诊断：${esc(lesson.diagnostics.join("；"))}</p></section>
    <section data-testid="lesson-aha" ${state.showAha ? "" : "hidden"}><span class="eyebrow">第四步 · 啊哈时刻</span><p>${esc(lesson.ahaMoment)}</p><p>${esc(lesson.principle)}</p><p class="small">下一关：${esc(lesson.nextStep)}</p></section>
    <details ${state.showTechnicalDetails ? "open" : ""} data-testid="lesson-technical"><summary>查看技术细节</summary><p>${esc(lesson.explanation)}</p><p>${esc(lesson.example)}</p><p>验证：${esc(lesson.validationRules.join("；"))}</p><p>修复任务：${esc(lesson.repairTask)}</p><p>独立挑战：${esc(lesson.challenge)}</p></details>
  </article>`;
}

export function renderLesson(container: HTMLElement, lesson: Phase32LessonContent, state: LessonRenderState): void {
  container.innerHTML = renderLessonMarkup(lesson, state);
}
