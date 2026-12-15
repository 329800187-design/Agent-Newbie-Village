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

export function renderPhase32WorldMap(
  container: HTMLElement,
  lessons: readonly Phase32LessonContent[],
  progress: Phase32MapProgress,
  selectedLessonId: string,
  onSelect: (lessonId: string) => void,
): void {
  const byUnit = new Map(lessons.map(lesson => [lesson.unitId, lesson]));
  container.innerHTML = WORLD_REGISTRY.map(world => {
    const nodes = world.unitIds.map((unitId, index) => {
      const lesson = byUnit.get(unitId);
      if (!lesson) return "";
      const status = progress.states[unitId] ?? "LOCKED";
      const selected = lesson.lessonId === selectedLessonId;
      const canSelect = status !== "LOCKED";
      const mastery = progress.achievements.includes(`mastered:${unitId}`) ? " · 已掌握" : "";
      return `<button class="map-node ${selected ? "is-selected" : ""}" type="button" data-lesson-id="${esc(lesson.lessonId)}" data-status="${status}" data-unit-id="${esc(unitId)}" ${canSelect ? "" : "disabled"} aria-label="${esc(`${index + 1}. ${lesson.title} · ${labels[status]}${mastery}`)}"><span class="map-node__number">${index + 1}</span><span class="map-node__body"><strong>${esc(lesson.title)}</strong><small>${esc(unitId)} · ${labels[status]}${mastery}</small></span></button>`;
    }).join("");
    return `<section class="world-card" data-world-id="${esc(world.worldId)}"><div class="world-card__header"><div><span class="eyebrow">世界</span><h3>${esc(world.title)}</h3><p>${esc(world.objective)}</p></div><span class="small">Boss：${esc(world.bossChallenge)}</span></div><div class="world-levels">${nodes}</div></section>`;
  }).join("");
  container.querySelectorAll<HTMLButtonElement>("[data-lesson-id]").forEach(button => button.addEventListener("click", () => onSelect(button.dataset.lessonId ?? selectedLessonId)));
}
