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

function worldState(worldId: string, progress: Phase32MapProgress): "LOCKED" | "OPEN" | "CLEARED" {
  const world = WORLD_REGISTRY.find(item => item.worldId === worldId);
  if (!world) return "LOCKED";
  const statuses = world.unitIds.map(unitId => progress.states[unitId] ?? "LOCKED");
  if (statuses.length > 0 && statuses.every(status => status === "COMPLETED" || status === "MASTERED")) return "CLEARED";
  return statuses.some(status => status !== "LOCKED") ? "OPEN" : "LOCKED";
}

function routeNode(
  unitId: string,
  index: number,
  lesson: Phase32LessonContent,
  progress: Phase32MapProgress,
  selectedLessonId: string,
  total: number,
): string {
  const status = progress.states[unitId] ?? "LOCKED";
  const selected = lesson.lessonId === selectedLessonId;
  const canSelect = status !== "LOCKED";
  const mastery = progress.achievements.includes(`mastered:${unitId}`) ? " · 已掌握" : "";
  const endpoint = index === total - 1;
  return `<button class="map-node ${selected ? "is-selected" : ""} ${endpoint ? "map-node--boss" : ""}" type="button" data-lesson-id="${esc(lesson.lessonId)}" data-status="${status}" data-unit-id="${esc(unitId)}" data-route-index="${index}" ${endpoint ? 'data-node-role="boss"' : 'data-node-role="lesson"'} ${canSelect ? "" : "disabled"} aria-label="${esc(`${index + 1}. ${lesson.title} · ${labels[status]}${mastery}`)}"><span class="map-node__orb"><span class="map-node__number">${endpoint ? "★" : index + 1}</span></span><span class="map-node__body"><strong>${esc(lesson.title)}</strong><small>${esc(unitId)} · ${labels[status]}${mastery}</small></span></button>`;
}

export function renderPhase32WorldMap(
  container: HTMLElement,
  lessons: readonly Phase32LessonContent[],
  progress: Phase32MapProgress,
  selectedLessonId: string,
  onSelect: (lessonId: string) => void,
): void {
  const byUnit = new Map(lessons.map(lesson => [lesson.unitId, lesson]));
  const overview = WORLD_REGISTRY.map((world, index) => {
    const state = worldState(world.worldId, progress);
    return `<div class="map-overview-stop map-overview-stop--${state.toLowerCase()}" data-overview-world="${esc(world.worldId)}"><span class="map-overview-stop__index">${index + 1}</span><strong>${esc(world.title)}</strong><small>${state === "CLEARED" ? "已通关" : state === "OPEN" ? "探索中" : "待解锁"}</small></div>`;
  }).join('<span class="map-overview-link" aria-hidden="true"></span>');

  const territories = WORLD_REGISTRY.map((world, index) => {
    const completed = world.unitIds.filter(unitId => ["COMPLETED", "MASTERED"].includes(progress.states[unitId])).length;
    const available = world.unitIds.filter(unitId => progress.states[unitId] && progress.states[unitId] !== "LOCKED").length;
    const percentage = Math.round((completed / world.unitIds.length) * 100);
    const state = worldState(world.worldId, progress);
    const previousState = index === 0 ? "CLEARED" : worldState(WORLD_REGISTRY[index - 1].worldId, progress);
    const routeNodes = world.unitIds.map((unitId, nodeIndex) => {
      const lesson = byUnit.get(unitId);
      return lesson ? routeNode(unitId, nodeIndex, lesson, progress, selectedLessonId, world.unitIds.length) : "";
    }).join("");
    return `<section class="world-card world-card--${esc(world.theme)} world-card--${state.toLowerCase()}" data-world-id="${esc(world.worldId)}" data-world-theme="${esc(world.theme)}" data-map-style="${esc(world.mapStyle)}" data-world-progress="${completed}/${world.unitIds.length}" data-world-unlock="${previousState !== "LOCKED" ? "OPEN" : "LOCKED"}">
      <div class="world-card__visual" data-visual-slot="${esc(world.backgroundVisualId)}">
        <div class="world-card__scene-label"><span>区域 ${index + 1}</span><strong>${state === "CLEARED" ? "已通关" : state === "OPEN" ? "探索中" : "未解锁"}</strong></div>
        <svg viewBox="0 0 320 180" role="img" aria-label="${esc(`${world.title}场景图`)}"><use href="${VECTOR_ASSET_URL}#${esc(world.backgroundVisualId)}"></use></svg>
      </div>
      <div class="world-card__content">
        <div class="world-card__header"><div><span class="eyebrow">${state === "CLEARED" ? "世界已通关" : state === "OPEN" ? "正在探索" : "沿路线解锁"}</span><h3>${esc(world.title)}</h3><p>${esc(world.objective)}</p></div><div class="world-card__guide" aria-hidden="true"><svg viewBox="0 0 220 220"><use href="${VECTOR_ASSET_URL}#${index % 2 === 0 ? "character-peipei-celebrate" : "character-xiaohei-observe"}"></use></svg></div><span class="small">${esc(world.characterFocus)}</span></div>
        <div class="world-progress" aria-label="${esc(`${world.title}完成度`)}"><div class="world-progress__meta"><span>领地探索度</span><strong>${completed}/${world.unitIds.length} · ${percentage}%</strong></div><div class="world-progress__track"><span style="width:${percentage}%"></span></div><small>${available ? `${available} 个节点已开放` : "完成前置任务后开放"}</small></div>
        <div class="world-route" data-route="${esc(world.worldId)}" data-route-count="${world.unitIds.length}"><div class="world-route__legend"><span>入口</span><span class="world-route__legend-line"></span><span>关卡路径</span><span class="world-route__legend-line world-route__legend-line--boss"></span><span>Boss 终点</span></div><div class="world-route__trail" aria-hidden="true"></div><div class="world-levels">${routeNodes}</div></div>
        <div class="world-boss"><span>终点挑战 · BOSS</span><strong>${esc(world.bossChallenge)}</strong><small>通关条件：${esc(world.completionCondition)}</small><small>探索奖励：${esc(world.reward)}</small></div>
      </div>
    </section>`;
  }).join("");

  container.innerHTML = `<section class="map-overview" data-testid="map-overview"><div class="map-overview__heading"><div><span class="eyebrow">WORLD ROUTE · 真实学习地图</span><h3>从入口营地走到毕业终点</h3><p>每个世界是一块领地；节点沿路径开放，最后一个节点是本世界 Boss。课程 Unit 仍保留完整标题和进度。</p></div><div class="map-compass" aria-hidden="true"><span>N</span><i></i><span>E</span></div></div><div class="map-overview__route">${overview}</div></section><div class="world-territories" data-testid="world-territories">${territories}</div>`;
  container.querySelectorAll<HTMLButtonElement>("[data-lesson-id]").forEach(button => button.addEventListener("click", () => onSelect(button.dataset.lessonId ?? selectedLessonId)));
}
