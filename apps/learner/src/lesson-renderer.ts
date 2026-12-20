import type { Phase32LessonContent } from "../../../packages/course-schema/src/phase32-lessons";
import { getPhase301TeachingFlow } from "../../../packages/course-schema/src/phase301-curriculum";
import { phase302UnitQuality } from "../../../packages/course-schema/src/phase302-teaching-quality";
import { phase303UnitDepth } from "../../../packages/course-schema/src/phase303-ai-curriculum";
import { phase322NoviceAction } from "../../../packages/course-schema/src/phase322-product";
import { phase323LessonBody, type Phase323FailureLevel } from "../../../packages/course-schema/src/phase323-product";

export interface LessonRenderState {
  failureCount: number;
  showTechnicalDetails: boolean;
  showAha: boolean;
  hintLevel?: number;
  teachingMode?: "GUIDED" | "ASSISTED" | "INDEPENDENT";
  exerciseStatus?: string;
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

export function renderLessonMarkup(lesson: Phase32LessonContent, state: LessonRenderState): string {
  const flow = getPhase301TeachingFlow(lesson.unitId);
  const quality = phase302UnitQuality(lesson.unitId);
  const depth = phase303UnitDepth(lesson.unitId);
  const actionCard = phase322NoviceAction(lesson.unitId);
  const body = phase323LessonBody(lesson.unitId);
  const hintCount = Math.min(lesson.hints.length, Math.max(state.failureCount, state.hintLevel ?? 0));
  const hints = hintCount === 0 ? "<p class=\"small\">第一次错误后显示方向提示，不会直接给答案。</p>" : lesson.hints.slice(0, hintCount).map((hint, index) => `<li data-hint-level=\"${index + 1}\">${esc(hint)}</li>`).join("");
  const mode = state.teachingMode ?? "GUIDED";
  const modeButtons = flow.scaffold.map(step => `<button type=\"button\" class=\"${step.mode === mode ? "active" : "ghost"}\" data-action=\"lesson-mode\" data-teaching-mode=\"${step.mode}\">${esc(step.label)}</button>`).join("");
  const activeStep = flow.scaffold.find(step => step.mode === mode) ?? flow.scaffold[0];
  const failureLevel: Phase323FailureLevel = state.exerciseStatus === "COMPLETED" || state.exerciseStatus === "MASTERED"
    ? "COMPLETED"
    : state.failureCount >= 3 || (state.hintLevel ?? 0) >= 3
      ? "STUCK"
      : state.failureCount >= 2 || (state.hintLevel ?? 0) >= 2
        ? "SECOND_FAILURE"
        : "FIRST_FAILURE";
  const supportText = body.failureLadder[failureLevel];
  const failureTeaching = state.failureCount > 0 || state.exerciseStatus === "FAILED" ? `<section class=\"lesson-error-teaching\" data-testid=\"lesson-error-teaching\"><span class=\"eyebrow\">失败也会教你</span><div class=\"error-teaching-grid\"><p><strong>发生在哪里</strong><br>${esc(flow.errorTeaching.where)}</p><p><strong>为什么发生</strong><br>${esc(flow.errorTeaching.why)}</p><p><strong>检查什么</strong><br>${esc(flow.errorTeaching.check)}</p><p><strong>最小修改</strong><br>${esc(flow.errorTeaching.minimalFix)}</p></div><p class=\"small\"><strong>重新尝试：</strong>${esc(flow.errorTeaching.retry)}</p></section>` : "";
  const independent = state.exerciseStatus === "COMPLETED" || state.exerciseStatus === "MASTERED" ? `<section class=\"lesson-independent\" data-testid=\"lesson-independent\"><span class=\"eyebrow\">独立挑战 · 不下发标准答案</span><p>${esc(flow.independentChallenge)}</p><p class=\"small\">换一份输入，保留新的 runId、Trace 和 Artifact，再解释你的选择。</p></section>` : `<section class=\"lesson-independent lesson-independent--locked\" data-testid=\"lesson-independent\"><span class=\"eyebrow\">独立挑战</span><p>先完成一次跟着做练习，观察真实结果后解锁新的输入。</p></section>`;
  return `<article class="lesson-renderer" data-testid="lesson-renderer" data-unit-id="${esc(lesson.unitId)}">
    <section class="lesson-goal-card" data-testid="lesson-goal-card"><span class="eyebrow">第一步 · 为什么学 · 目标卡</span><h3>${esc(lesson.title)}</h3><p data-testid="lesson-why">${esc(flow.why)}</p><p data-testid="lesson-goal">${esc(lesson.learningGoals.join("；"))}</p><p class="lesson-everyday-example"><strong>日常例子：</strong>${esc(flow.everydayExample)}</p><p class="small">学会后：${esc(lesson.outcome)}</p></section>
    <section class="phase322-action-card" data-testid="phase322-action-card" data-world-id="${esc(actionCard.worldId)}"><div class="phase322-action-card__header"><span class="eyebrow">3.2.2 小白行动卡 · 第 ${actionCard.order} 关</span><b>现在只做一件事</b></div><p data-testid="phase322-one-goal"><strong>这一小步：</strong>${esc(actionCard.oneGoal)}</p><p data-testid="phase322-first-action"><strong>现在做：</strong>${esc(actionCard.firstAction)}</p><p data-testid="phase322-observation"><strong>看见：</strong>${esc(actionCard.expectedObservation)}</p><div class="phase322-action-card__grid"><p><strong>容易踩坑</strong><br>${esc(actionCard.novicePitfall)}</p><p><strong>卡住时最小修复</strong><br>${esc(actionCard.minimalRepair)}</p><p><strong>换新材料独立试</strong><br>${esc(actionCard.independentTransfer)}</p><p><strong>带到下一关</strong><br>${esc(actionCard.nextBridge)}</p></div></section>
    <section class="phase323-lesson-body" data-testid="phase323-lesson-body" data-failure-level="${failureLevel}"><div class="phase323-lesson-body__header"><span class="eyebrow">3.2.3 实际学习闭环 · ${body.order}/39</span><b>输入 → 操作 → 观察 → 修复 → 迁移</b></div><div class="phase323-lesson-body__grid"><section><strong>这一关解决什么</strong><p data-testid="phase323-problem">${esc(body.problem)}</p></section><section><strong>为什么现在学</strong><p data-testid="phase323-why">${esc(body.whyNow)}</p></section><section><strong>先认识一个词</strong><p><b>${esc(body.firstTerm)}</b>：${esc(body.plainConcept)}</p></section><section><strong>生活中的对应物</strong><p>${esc(body.lifeExample)}</p></section></div><section class="phase323-lesson-body__activity"><strong>真实输入</strong><p data-testid="phase323-input">${esc(body.input)}</p><strong>现在按这几步做</strong><ol data-testid="phase323-action-steps">${body.actionSteps.map(step => `<li>${esc(step)}</li>`).join("")}</ol><strong>运行后观察</strong><p data-testid="phase323-result">${esc(body.expectedResult)}</p></section><section class="phase323-support-ladder" data-testid="phase323-support-ladder"><strong>${failureLevel === "COMPLETED" ? "完成后的迁移" : failureLevel === "FIRST_FAILURE" ? "第一次失败怎么继续" : failureLevel === "SECOND_FAILURE" ? "第二次失败怎么继续" : "多次失败怎么继续"}</strong><p data-testid="phase323-support-text">${esc(supportText)}</p></section><div class="phase323-lesson-body__grid"><section><strong>修复步骤</strong><ol data-testid="phase323-repair-steps">${body.repairSteps.map(step => `<li>${esc(step)}</li>`).join("")}</ol></section><section><strong>独立挑战</strong><p data-testid="phase323-independent">${esc(body.independentChallenge)}</p><strong>通过标准</strong><p data-testid="phase323-acceptance">${esc(body.acceptance)}</p></section></div><p class="small" data-testid="phase323-agent-use"><strong>在 Agent 开发中的用途：</strong>${esc(body.agentUse)} · <strong>下一关：</strong>${esc(body.nextBridge)}</p></section>
    <section class="lesson-minimum-example" data-testid="lesson-minimum-example"><span class="eyebrow">第二步 · 最小可运行示例</span><p>${esc(flow.minimumRunnableExample)}</p><p class="small">先运行一个足够小的例子，再增加复杂度；结果由本地 Runtime 生成。</p><div class="lesson-term" data-testid="lesson-term"><strong>${esc(quality.firstTerm.term)}</strong><span>${esc(quality.firstTerm.plainLanguage)}</span><small>第一次遇到它：${esc(quality.firstTerm.firstUse)} · 在 Agent 中：${esc(quality.firstTerm.practicalUse)}</small></div></section>
    <section class="unit-quality-card" data-testid="unit-quality-score"><div class="unit-quality-card__header"><strong>本关教学质量契约</strong><span class="quality-score">${depth.qualityScore}/5</span></div><p class="small">六个维度一起检查：不是读完文案，而是能理解、操作、修复并迁移。</p><div class="quality-dimension-grid"><span>理解 ${depth.dimensions.understandability}/5</span><span>前置 ${depth.dimensions.prerequisiteCompleteness}/5</span><span>操作 ${depth.dimensions.operationEffectiveness}/5</span><span>修复 ${depth.dimensions.errorRepair}/5</span><span>独立 ${depth.dimensions.independentCompletion}/5</span><span>Agent ${depth.dimensions.agentRelevance}/5</span></div><p class="small">改进重点：${esc(depth.improvement)}</p></section>
    <section class="lesson-scaffold" data-testid="lesson-scaffold"><div class="section-heading"><div><span class="eyebrow">第三步 · 逐级减少提示 · 动手任务</span><p class="small">当前模式：${esc(activeStep.label)}</p></div><div class="lesson-mode-buttons">${modeButtons}</div></div><p>${esc(activeStep.instruction)}</p><ol data-testid="lesson-operation">${flow.guidedOperation.map(step => `<li>${esc(step)}</li>`).join("")}</ol><p class="small">观察：${esc(flow.observableResult)}</p><p class="small">本关实际动作：${esc(quality.learnerAction)}</p></section>
    <section data-testid="lesson-hints"><span class="eyebrow">第四步 · 提示与分步骤解析 · 渐进提示</span><div class="lesson-help-actions"><button type="button" class="ghost" data-action="lesson-hint">提示一下</button><button type="button" class="ghost" data-action="lesson-breakdown">分步骤解析</button><button type="button" class="ghost" data-action="lesson-principle">查看原理</button><button type="button" class="ghost" data-action="lesson-retry">重新尝试</button></div><ol>${hints}</ol><p class="small">失败证据：${esc(lesson.failureEvidence.join("；"))}</p><p class="small">诊断：${esc(lesson.diagnostics.join("；"))}</p></section>
    ${failureTeaching}
    ${independent}
    <section data-testid="lesson-aha" ${state.showAha ? "" : "hidden"}><span class="eyebrow">第五步 · 啊哈时刻与真实用途</span><p>${esc(lesson.ahaMoment)}</p><p>${esc(lesson.principle)}</p><p>在 Agent 中的用途：${esc(flow.agentUse)}</p><p class="small">下一关：${esc(lesson.nextStep)}</p></section>
    <details ${state.showTechnicalDetails ? "open" : ""} data-testid="lesson-technical"><summary>查看原理与技术细节</summary><p>${esc(lesson.explanation)}</p><p>${esc(lesson.example)}</p><p>验证：${esc(lesson.validationRules.join("；"))}</p><p>修复任务：${esc(lesson.repairTask)}</p><p>作品：${esc(flow.artifact)}</p></details>
  </article>`;
}

export function renderLesson(container: HTMLElement, lesson: Phase32LessonContent, state: LessonRenderState): void {
  container.innerHTML = renderLessonMarkup(lesson, state);
}
