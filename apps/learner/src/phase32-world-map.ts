import type { Phase32LessonContent } from "../../../packages/course-schema/src/phase32-lessons";
import {
  PHASE4_WORLD_ART_REGISTRY,
  PHASE4_WORLD_LAYOUT,
  phase4BossPath,
  phase4CharacterActionPath,
  phase4TerrainPath,
  phase4WorldMapPath,
} from "../../../packages/course-schema/src/phase4-visual-registry";
import { WORLD_REGISTRY } from "../../../packages/course-schema/src/world-registry";
import { phase302WorldContract } from "../../../packages/course-schema/src/phase302-teaching-quality";
import type { UnitProgress } from "../../../packages/learning-runtime/src/progress-store";

export interface Phase32MapProgress {
  states: Record<string, UnitProgress>;
  achievements: string[];
  bosses?: Record<string, boolean>;
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const labels: Record<UnitProgress, string> = {
  LOCKED: "未解锁", AVAILABLE: "可进入", IN_PROGRESS: "进行中", FAILED: "待修复", COMPLETED: "已完成", MASTERED: "已掌握",
};

function worldState(worldId: string, progress: Phase32MapProgress): "LOCKED" | "OPEN" | "CLEARED" {
  const world = WORLD_REGISTRY.find(item => item.worldId === worldId);
  if (!world) return "LOCKED";
  const statuses = world.requiredUnitIds.map(unitId => progress.states[unitId] ?? "LOCKED");
  if (statuses.length === 0 || statuses.every(status => status === "COMPLETED" || status === "MASTERED")) return "CLEARED";
  return statuses.some(status => status !== "LOCKED") ? "OPEN" : "LOCKED";
}

function completedCount(unitIds: readonly string[], progress: Phase32MapProgress): number {
  return unitIds.filter(unitId => ["COMPLETED", "MASTERED"].includes(progress.states[unitId])).length;
}

function routeNode(
  unitId: string,
  index: number,
  lesson: Phase32LessonContent,
  progress: Phase32MapProgress,
  selectedLessonId: string,
  total: number,
  optional: boolean,
): string {
  const status = progress.states[unitId] ?? "LOCKED";
  const selected = lesson.lessonId === selectedLessonId;
  const canSelect = status !== "LOCKED";
  const mastery = progress.achievements.includes(`mastered:${unitId}`) ? " · 已掌握" : "";
  const endpoint = index === total - 1;
  const track = optional ? "选修" : "主线";
  return `<button class="map-node ${selected ? "is-selected" : ""} ${endpoint ? "map-node--boss" : ""}" type="button" data-lesson-id="${esc(lesson.lessonId)}" data-status="${status}" data-unit-id="${esc(unitId)}" data-track="${track}" data-route-index="${index}" ${endpoint ? 'data-node-role="boss"' : 'data-node-role="lesson"'} ${canSelect ? "" : "disabled"} aria-label="${esc(`${index + 1}. ${lesson.title} · ${track} · ${labels[status]}${mastery}`)}"><span class="map-node__orb"><span class="map-node__number">${endpoint ? "★" : index + 1}</span></span><span class="map-node__body"><strong>${esc(lesson.title)}</strong><small>${track} · ${labels[status]}${mastery}</small></span></button>`;
}

function routePath(): string {
  return PHASE4_WORLD_LAYOUT.map((item, index) => `${index === 0 ? "M" : "L"} ${item.x} ${item.y}`).join(" ");
}

function actionForWorld(index: number, state: "LOCKED" | "OPEN" | "CLEARED"): string {
  if (state === "CLEARED") return index % 2 === 0 ? "peipei_celebrate" : "xiaohei_celebrate";
  return index % 2 === 0 ? "peipei_walk" : "xiaohei_observe";
}

function renderMapPin(
  world: (typeof WORLD_REGISTRY)[number],
  index: number,
  progress: Phase32MapProgress,
): string {
  const art = PHASE4_WORLD_ART_REGISTRY.find(item => item.worldId === world.worldId);
  const layout = PHASE4_WORLD_LAYOUT.find(item => item.worldId === world.worldId);
  if (!art || !layout) return "";
  const state = worldState(world.worldId, progress);
  const actionId = actionForWorld(index, state);
  const terrainId = art.terrainSet[index % art.terrainSet.length];
  const completed = completedCount(world.requiredUnitIds, progress);
  const percent = world.requiredUnitIds.length ? Math.round((completed / world.requiredUnitIds.length) * 100) : 100;
  return `<button type="button" class="world-map-pin world-map-pin--${state.toLowerCase()}" data-world-map-pin="${esc(world.worldId)}" data-world-id="${esc(world.worldId)}" data-world-state="${state}" data-map-motion="${state === "CLEARED" ? "COMPLETED" : state === "OPEN" ? "UNLOCKED" : "LOCKED"}" data-route-order="${layout.routeOrder}" style="--map-x:${layout.x};--map-y:${layout.y};--mobile-top:${layout.mobileTop}%" aria-label="${esc(`${layout.routeOrder}. ${world.title} · ${labels[state === "OPEN" ? "AVAILABLE" : state === "CLEARED" ? "COMPLETED" : "LOCKED"]}`)}"><span class="world-map-pin__scene"><img src="${phase4WorldMapPath(art)}" alt="" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" /><img class="world-map-pin__terrain" src="${phase4TerrainPath(art, terrainId)}" alt="" loading="lazy" decoding="async" /><img class="world-map-pin__character" src="${phase4CharacterActionPath(index % 2 === 0 ? "peipei" : "xiaohei", actionId)}" alt="" loading="lazy" decoding="async" /></span><span class="world-map-pin__orb">${layout.routeOrder === 8 ? "★" : layout.routeOrder}</span><span class="world-map-pin__label"><strong>${esc(art.shortTitle)}</strong><small>${esc(state === "CLEARED" ? "世界已通关" : state === "OPEN" ? "探索中" : "待解锁")} · ${percent}%</small></span><span class="world-map-pin__boss">${esc(art.bossName)}</span></button>`;
}

export function renderPhase32WorldMap(
  container: HTMLElement,
  lessons: readonly Phase32LessonContent[],
  progress: Phase32MapProgress,
  selectedLessonId: string,
  onSelect: (lessonId: string) => void,
  onBossChallenge?: (worldId: string) => void,
  options: { reducedMotion?: boolean } = {},
): void {
  const byUnit = new Map(lessons.map(lesson => [lesson.unitId, lesson]));
  const overview = WORLD_REGISTRY.map((world, index) => {
    const state = worldState(world.worldId, progress);
    return `<div class="map-overview-stop map-overview-stop--${state.toLowerCase()}" data-overview-world="${esc(world.worldId)}"><span class="map-overview-stop__index">${index + 1}</span><strong>${esc(world.title)}</strong><small>${state === "CLEARED" ? "已通关" : state === "OPEN" ? "探索中" : "待解锁"}</small></div>`;
  }).join('<span class="map-overview-link" aria-hidden="true"></span>');

  const pins = WORLD_REGISTRY.map((world, index) => renderMapPin(world, index, progress)).join("");
  const territories = WORLD_REGISTRY.map((world, index) => {
    const art = PHASE4_WORLD_ART_REGISTRY.find(item => item.worldId === world.worldId);
    const contract = phase302WorldContract(world.worldId);
    const completedRequired = completedCount(world.requiredUnitIds, progress);
    const completedOptional = completedCount(world.optionalUnitIds, progress);
    const available = world.unitIds.filter(unitId => progress.states[unitId] && progress.states[unitId] !== "LOCKED").length;
    const percentage = world.requiredUnitIds.length === 0 ? 100 : Math.round((completedRequired / world.requiredUnitIds.length) * 100);
    const optionalPercentage = world.optionalUnitIds.length === 0 ? 100 : Math.round((completedOptional / world.optionalUnitIds.length) * 100);
    const state = worldState(world.worldId, progress);
    const bossReady = world.requiredUnitIds.length > 0 ? state === "CLEARED" : world.optionalUnitIds.length > 0 && world.optionalUnitIds.every(unitId => ["COMPLETED", "MASTERED"].includes(progress.states[unitId] ?? "LOCKED"));
    const previousState = index === 0 ? "CLEARED" : worldState(WORLD_REGISTRY[index - 1].worldId, progress);
    const optionalSet = new Set(world.optionalUnitIds);
    const routeNodes = world.unitIds.map((unitId, nodeIndex) => {
      const lesson = byUnit.get(unitId);
      return lesson ? routeNode(unitId, nodeIndex, lesson, progress, selectedLessonId, world.unitIds.length, optionalSet.has(unitId)) : "";
    }).join("");
    const characterId = index % 2 === 0 ? "peipei" : "xiaohei";
    const characterAction = actionForWorld(index, state);
    const terrainGallery = art?.terrainSet.map(terrainId => `<figure class="world-card__terrain"><img src="${art ? phase4TerrainPath(art, terrainId) : ""}" alt="${esc(`${world.title} ${terrainId}场景组件`)}" loading="lazy" decoding="async" data-terrain-asset="${esc(`${world.worldId}-${terrainId}`)}" /><figcaption>${esc(terrainId)}</figcaption></figure>`).join("") ?? "";
    const mainlineLabel = world.requiredUnitIds.length === 0 ? "主线已通过" : state === "CLEARED" ? "主线已通关" : state === "OPEN" ? "主线探索中" : "主线待解锁";
    return `<section class="world-card world-card--${esc(world.theme)} world-card--${state.toLowerCase()}" data-world-id="${esc(world.worldId)}" data-world-card-id="${esc(world.worldId)}" data-world-theme="${esc(world.theme)}" data-map-style="${esc(world.mapStyle)}" data-world-progress="${completedRequired}/${world.requiredUnitIds.length}" data-world-required-progress="${completedRequired}/${world.requiredUnitIds.length}" data-world-optional-progress="${completedOptional}/${world.optionalUnitIds.length}" data-world-unlock="${previousState !== "LOCKED" ? "OPEN" : "LOCKED"}">
      <div class="world-card__visual" data-visual-slot="${esc(art?.mainVisualAssetId ?? world.backgroundVisualId)}">
        <div class="world-card__scene-label"><span>区域 ${index + 1}</span><strong>${esc(mainlineLabel)}</strong></div>
        <img class="world-card__scene-art" src="${art ? phase4WorldMapPath(art) : `/art/worlds/world-${String(index + 1).padStart(2, "0")}-${world.worldId}.webp`}" alt="${esc(`${world.title}地图背景`)}" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" />
        <img class="world-card__terrain-hero" src="${art ? phase4TerrainPath(art, art.terrainSet[0]) : ""}" alt="" loading="lazy" decoding="async" /><span class="world-card__scene-vignette" aria-hidden="true"></span><span class="world-card__terrain-stamp" aria-hidden="true">${esc(art?.terrainSet[0] ?? "route")}</span>
      </div>
      <div class="world-card__content">
        <div class="world-card__header"><div><span class="eyebrow">${esc(mainlineLabel)}</span><h3>${esc(world.title)}</h3><p>${esc(world.objective)}</p><p class="world-card__narrative">${esc(art?.narrative ?? "沿路线前进，保留每一步证据。")}</p></div><div class="world-card__guide" aria-hidden="true"><img src="${phase4CharacterActionPath(characterId, characterAction)}" alt="" loading="lazy" decoding="async" /></div><span class="small">${esc(world.characterFocus)}</span></div>
        <div class="world-progress" aria-label="${esc(`${world.title}主线完成度`)}"><div class="world-progress__meta"><span>主线进度</span><strong>${completedRequired}/${world.requiredUnitIds.length} · ${percentage}%</strong></div><div class="world-progress__track"><span style="width:${percentage}%"></span></div><small>${available ? `${available} 个节点已开放` : "完成前置任务后开放"}</small><div class="world-progress__meta"><span>选修探索</span><strong>${world.optionalUnitIds.length ? `${completedOptional}/${world.optionalUnitIds.length} · ${optionalPercentage}%` : "无选修"}</strong></div><small>${world.optionalUnitIds.length ? "选修挑战不阻塞主线" : "本世界全部为主线"}</small></div>
        <details class="world-learning-contract" data-testid="world-learning-contract" data-world-contract="${esc(world.worldId)}"><summary>本世界学习目标与 Boss 边界</summary><p><strong>学习目标：</strong>${esc(contract.learningGoal)}</p><p><strong>核心实践：</strong>${esc(contract.corePractice)}</p><p><strong>阶段作品：</strong>${esc(contract.artifact)}</p><p><strong>能力：</strong>${esc(contract.capabilities.join("、"))}</p><p><strong>Boss 只考察：</strong>${esc(contract.bossScope)}</p><p><strong>通关后：</strong>${esc(contract.completionSummary)} · 下一世界：${esc(contract.nextWorldBridge)}</p></details>
        <div class="world-route" data-route="${esc(world.worldId)}" data-route-count="${world.unitIds.length}"><div class="world-route__legend"><span>入口</span><span class="world-route__legend-line"></span><span>主线路径</span><span class="world-route__legend-line world-route__legend-line--boss"></span><span>终点 / 选修探索</span></div><div class="world-route__trail" aria-hidden="true"></div><div class="world-levels">${routeNodes}</div></div>
        <div class="world-card__terrain-gallery" data-testid="terrain-gallery-${esc(world.worldId)}">${terrainGallery}</div>
        <div class="world-boss" data-boss-state="${progress.bosses?.[world.worldId] ? "DEFEATED" : state}"><div class="world-boss__art"><img src="${art ? phase4BossPath(art) : ""}" alt="${esc(art?.bossName ?? `${world.title} Boss`)}" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" /><span class="world-boss__badge">${progress.bosses?.[world.worldId] ? "DEFEATED" : "BOSS"}</span></div><div><span>终点挑战 · BOSS</span><strong>${esc(art?.bossName ?? world.bossChallenge)}</strong><small>${esc(art?.bossRole ?? world.bossChallenge)}</small><small>通关条件：${esc(world.completionCondition)}</small><small>探索奖励：${esc(world.reward)}</small><button type="button" class="boss-launch" data-boss-challenge="${esc(world.worldId)}" ${bossReady || progress.bosses?.[world.worldId] ? "" : "disabled"}>${progress.bosses?.[world.worldId] ? "查看通关证据" : bossReady ? "挑战 Boss" : world.requiredUnitIds.length ? "完成主线后解锁" : "完成选修后解锁"}</button></div></div>
      </div>
    </section>`;
  }).join("");

  container.innerHTML = `<section class="map-overview" data-testid="map-overview"><div class="map-overview__heading"><div><span class="eyebrow">WORLD ROUTE · 真实学习地图</span><h3>从入口营地走到毕业终点</h3><p>八块领地在一张连续空间地图上展开；路线位置、节点状态和学习进度来自同一份运行时状态。</p></div><div class="map-compass" aria-hidden="true"><span>N</span><i></i><span>E</span></div></div><div class="map-overview__route">${overview}</div></section><section class="map-stage" data-testid="map-stage"><div class="map-stage__toolbar"><div><span class="eyebrow">ATLAS VIEW</span><strong>连续世界地图</strong><span class="map-stage__hint" data-testid="map-zoom-value">100%</span><span class="map-stage__hint" data-testid="map-motion-status" aria-live="polite">路线已载入</span></div><div class="map-stage__actions"><button type="button" class="map-control" data-map-action="zoom-out" aria-label="缩小地图">−</button><button type="button" class="map-control" data-map-action="reset" aria-label="重置地图">重置</button><button type="button" class="map-control" data-map-action="zoom-in" aria-label="放大地图">＋</button><label class="map-world-jump">跳转<select data-map-world-jump>${WORLD_REGISTRY.map(world => `<option value="${esc(world.worldId)}">${esc(world.title)}</option>`).join("")}</select></label></div></div><div class="map-stage__viewport" data-map-viewport><div class="map-stage__canvas" data-map-canvas><section class="continuous-map" data-testid="continuous-world-map" aria-label="八个世界连续空间地图"><div class="continuous-map__legend"><span>入口</span><i></i><span>开放状态由学习进度驱动</span></div><div class="continuous-map__canvas"><svg class="continuous-map__path continuous-map__path--desktop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${routePath()}" /></svg><svg class="continuous-map__path continuous-map__path--mobile" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M 50 5 L 50 93" /></svg>${pins}<span class="continuous-map__entry">START · 入口</span><span class="continuous-map__finish">GRADUATION · 毕业</span></div></section><div class="world-boss-gallery" data-testid="world-boss-gallery"><div><span class="eyebrow">WORLD GUARDIANS</span><h3>八位终点守卫</h3><p>每位 Boss 对应一个世界能力边界；击败它意味着完成可验证学习，而不是只点亮地图。</p></div><div class="world-boss-gallery__grid">${WORLD_REGISTRY.map(world => { const art = PHASE4_WORLD_ART_REGISTRY.find(item => item.worldId === world.worldId); return art ? `<figure class="boss-gallery-card" data-boss-world="${esc(world.worldId)}"><img src="${phase4BossPath(art)}" alt="${esc(art.bossName)}" loading="eager" decoding="async" /><figcaption><strong>${esc(art.shortTitle)}</strong><small>${esc(art.bossName)}</small></figcaption></figure>` : ""; }).join("")}</div></div><div class="world-territories" data-testid="world-territories">${territories}</div></div></div><p class="map-stage__instruction">拖动画布查看路线 · 滚轮缩放 · 点击世界或节点打开学习任务 · 移动端自动切换为纵向路线</p></section>`;

  const motionDisabled = options.reducedMotion === true;
  container.querySelectorAll<HTMLElement>(".world-map-pin, .world-card, .map-node").forEach((element, index) => {
    element.dataset.animationStatus = motionDisabled ? "SKIPPED_REDUCED_MOTION" : "QUEUED";
    if (motionDisabled || typeof element.animate !== "function") return;
    const animation = element.animate([{ opacity: .35, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 260 + Math.min(index, 8) * 45, delay: Math.min(index, 8) * 35, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    animation.onfinish = () => { element.dataset.animationStatus = "COMPLETED"; };
  });

  const territoriesElement = container.querySelector<HTMLElement>('[data-testid="world-territories"]');
  const mapStage = container.querySelector<HTMLElement>('[data-testid="map-stage"]');
  if (territoriesElement && mapStage) mapStage.after(territoriesElement);
  container.querySelectorAll<HTMLImageElement>(".world-card__scene-art, .world-card__terrain-hero, .world-card__guide img, .world-card__terrain img, .world-boss__art img, .boss-gallery-card img, .world-map-pin img").forEach(image => image.addEventListener("error", () => {
    image.hidden = true;
    image.closest<HTMLElement>(".world-card__visual, .world-card__guide, .world-card__terrain, .world-boss__art, .boss-gallery-card, .world-map-pin__scene")?.classList.add("has-asset-fallback");
  }));
  container.querySelectorAll<HTMLButtonElement>("[data-lesson-id]").forEach(button => button.addEventListener("click", () => onSelect(button.dataset.lessonId ?? selectedLessonId)));
  container.querySelectorAll<HTMLButtonElement>("[data-boss-challenge]").forEach(button => button.addEventListener("click", () => onBossChallenge?.(button.dataset.bossChallenge ?? "")));
  const scrollToWorld = (worldId: string): void => {
    const viewport = container.querySelector<HTMLElement>("[data-map-viewport]");
    const target = container.querySelector<HTMLElement>(`[data-world-card-id="${worldId}"]`);
    if (viewport && target && viewport.contains(target)) viewport.scrollTo({ top: Math.max(0, target.offsetTop - 18), behavior: "smooth" });
    else target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  container.querySelectorAll<HTMLButtonElement>("[data-world-map-pin]").forEach(button => button.addEventListener("click", () => {
    const worldId = button.dataset.worldMapPin ?? "";
    container.querySelector<HTMLElement>("[data-testid=map-motion-status]")!.textContent = `进入世界：${button.querySelector(".world-map-pin__label strong")?.textContent ?? worldId}`;
    scrollToWorld(worldId);
    const world = WORLD_REGISTRY.find(item => item.worldId === worldId);
    const next = world?.unitIds.map(unitId => byUnit.get(unitId)).find(lesson => lesson && (progress.states[lesson.unitId] ?? "LOCKED") !== "LOCKED");
    if (next) onSelect(next.lessonId);
  }));
  const viewport = container.querySelector<HTMLElement>("[data-map-viewport]");
  const canvas = container.querySelector<HTMLElement>("[data-map-canvas]");
  const zoomLabel = container.querySelector<HTMLElement>("[data-testid=map-zoom-value]");
  if (!viewport || !canvas || !zoomLabel) return;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  const applyTransform = () => {
    canvas.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
    zoomLabel.textContent = `${Math.round(scale * 100)}%`;
  };
  container.querySelectorAll<HTMLButtonElement>("[data-map-action]").forEach(button => button.addEventListener("click", () => {
    const action = button.dataset.mapAction;
    if (action === "zoom-in") scale = Math.min(1.35, Number((scale + 0.1).toFixed(2)));
    if (action === "zoom-out") scale = Math.max(0.85, Number((scale - 0.1).toFixed(2)));
    if (action === "reset") { scale = 1; offsetX = 0; offsetY = 0; }
    const motion = container.querySelector<HTMLElement>("[data-testid=map-motion-status]");
    if (motion) motion.textContent = action === "reset" ? "地图已重置" : action === "zoom-in" ? "地图放大" : "地图缩小";
    applyTransform();
  }));
  container.querySelector<HTMLSelectElement>("[data-map-world-jump]")?.addEventListener("change", event => scrollToWorld((event.target as HTMLSelectElement).value));
  viewport.addEventListener("pointerdown", event => { dragging = true; startX = event.clientX - offsetX; startY = event.clientY - offsetY; viewport.setPointerCapture(event.pointerId); viewport.classList.add("is-dragging"); });
  viewport.addEventListener("pointermove", event => { if (!dragging) return; offsetX = event.clientX - startX; offsetY = event.clientY - startY; applyTransform(); });
  const stopDragging = (event: PointerEvent) => { dragging = false; viewport.releasePointerCapture?.(event.pointerId); viewport.classList.remove("is-dragging"); };
  viewport.addEventListener("pointerup", stopDragging);
  viewport.addEventListener("pointercancel", stopDragging);
  viewport.addEventListener("wheel", event => { event.preventDefault(); scale = Math.max(0.85, Math.min(1.35, Number((scale + (event.deltaY < 0 ? 0.04 : -0.04)).toFixed(2)))); applyTransform(); }, { passive: false });
}
