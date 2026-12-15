import type { Phase32LessonContent } from "../../../packages/course-schema/src/phase32-lessons";
import { WORLD_REGISTRY } from "../../../packages/course-schema/src/world-registry";
import type { UnitProgress } from "../../../packages/learning-runtime/src/progress-store";

export interface Phase32MapProgress {
  states: Record<string, UnitProgress>;
  achievements: string[];
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const labels: Record<UnitProgress, string> = {
  LOCKED: "未解锁", AVAILABLE: "可进入", IN_PROGRESS: "进行中", FAILED: "待修复", COMPLETED: "已完成", MASTERED: "已掌握",
};

const VECTOR_ASSET_URL = "/visual/agent-village.svg";
export function renderPhase32WorldMap(
  container: HTMLElement,
  lessons: readonly Phase32LessonContent[],
  progress: Phase32MapProgress,
  selectedLessonId: string,
  onSelect: (lessonId: string) => void,
): void {
  const byUnit = new Map(lessons.map(lesson => [lesson.unitId, lesson]));
  container.innerHTML = WORLD_REGISTRY.map(world => {
    const completed = world.unitIds.filter(unitId => ["COMPLETED", "MASTERED"].includes(progress.states[unitId])).length;
    const available = world.unitIds.filter(unitId => progress.states[unitId] && progress.states[unitId] !== "LOCKED").length;
    const percentage = Math.round((completed / world.unitIds.length) * 100);
    const theme = world.theme;
    const nodes = world.unitIds.map((unitId, index) => {
      const lesson = byUnit.get(unitId);
      if (!lesson) return "";
      const status = progress.states[unitId] ?? "LOCKED";
      const selected = lesson.lessonId === selectedLessonId;
      const canSelect = status !== "LOCKED";
      const mastery = progress.achievements.includes(`mastered:${unitId}`) ? " · 已掌握" : "";
      return `<button class="map-node ${selected ? "is-selected" : ""}" type="button" data-lesson-id="${esc(lesson.lessonId)}" data-status="${status}" data-unit-id="${esc(unitId)}" ${canSelect ? "" : "disabled"} aria-label="${esc(`${index + 1}. ${lesson.title} · ${labels[status]}${mastery}`)}"><span class="map-node__number">${index + 1}</span><span class="map-node__body"><strong>${esc(lesson.title)}</strong><small>${esc(unitId)} · ${labels[status]}${mastery}</small></span></button>`;
    }).join("");
    return `<section class="world-card world-card--${esc(theme)}" data-world-id="${esc(world.worldId)}" data-world-theme="${esc(world.theme)}" data-map-style="${esc(world.mapStyle)}" data-world-progress="${completed}/${world.unitIds.length}">
      <div class="world-card__visual" data-visual-slot="${esc(world.backgroundVisualId)}">
        <svg viewBox="0 0 320 180" role="img" aria-label="${esc(`${world.title}场景图`)}"><use href="${VECTOR_ASSET_URL}#${esc(world.backgroundVisualId)}"></use></svg>
      </div>
      <div class="world-card__content">
        <div class="world-card__header"><div><span class="eyebrow">世界 ${completed === world.unitIds.length ? "· 已通关" : "· 探索中"}</span><h3>${esc(world.title)}</h3><p>${esc(world.objective)}</p></div><span class="small">${esc(world.characterFocus)}</span></div>
        <div class="world-progress" aria-label="${esc(`${world.title}完成度`)}"><div class="world-progress__meta"><span>探索进度</span><strong>${completed}/${world.unitIds.length} · ${percentage}%</strong></div><div class="world-progress__track"><span style="width:${percentage}%"></span></div><small>${available ? `${available} 个节点已开放` : "完成前置任务后开放"}</small></div>
        <div class="world-boss"><span>终点挑战</span><strong>${esc(world.bossChallenge)}</strong><small>通关条件：${esc(world.completionCondition)}</small><small>探索奖励：${esc(world.reward)}</small></div>
        <div class="world-levels" data-route="${esc(world.worldId)}">${nodes}</div>
      </div>
    </section>`;
  }).join("");
  container.querySelectorAll<HTMLButtonElement>("[data-lesson-id]").forEach(button => button.addEventListener("click", () => onSelect(button.dataset.lessonId ?? selectedLessonId)));
}
