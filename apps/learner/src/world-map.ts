import type { LessonContent } from "../../../packages/course-schema/src/content-types";
import type { UnitProgress } from "../../../packages/learning-runtime/src/progress-store";

export interface MapProgress {
  states: Record<string, UnitProgress>;
  xp: number;
  achievements: string[];
}
const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const STATUS_LABEL: Record<UnitProgress, string> = {
  LOCKED: "未解锁",
  AVAILABLE: "可进入",
  IN_PROGRESS: "进行中",
  FAILED: "待修复",
  COMPLETED: "已完成",
  MASTERED: "已掌握",
};

export function renderWorldMap(
  container: HTMLElement,
  lessons: readonly LessonContent[],
  progress: MapProgress,
  selectedLessonId: string,
  onSelect: (lessonId: string) => void,
): void {
  container.innerHTML = lessons.map((lesson, index) => {
    const status = progress.states[lesson.unitId] ?? "LOCKED";
    const selectable = status !== "LOCKED";
    const selected = lesson.lessonId === selectedLessonId;
    const statusLabel = STATUS_LABEL[status];
    return `
      <button class="map-node ${selected ? "is-selected" : ""}" type="button"
        data-lesson-id="${esc(lesson.lessonId)}" data-status="${status}" ${selectable ? "" : "disabled"}
        aria-current="${selected ? "step" : "false"}" aria-label="${esc(`${index + 1}. ${lesson.title} · ${statusLabel}`)}">
        <span class="map-node__number">${index + 1}</span>
        <span class="map-node__body"><strong>${esc(lesson.title)}</strong><small>${esc(lesson.unitId)} · ${statusLabel}</small></span>
      </button>`;
  }).join("");
  container.querySelectorAll<HTMLButtonElement>("[data-lesson-id]").forEach(button => {
    button.addEventListener("click", () => onSelect(button.dataset.lessonId ?? selectedLessonId));
  });
}
