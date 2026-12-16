export interface GuideState {
  phase: "LOADING" | "READY" | "ERROR" | "SAVED" | "SUCCESS";
  message: string;
}

import { PHASE4_CHARACTER_REGISTRY } from "../../../packages/course-schema/src/phase4-visual-registry";

const GUIDES = [
  {
    testId: "character-peipei",
    name: "培培",
    role: "目标向导",
    characterId: "peipei" as const,
    actionId: "peipei_pointing",
    message: "先把目标、资料和输出结构说清楚。",
  },
  {
    testId: "character-xiaohei",
    name: "小黑",
    role: "证据搭档",
    characterId: "xiaohei" as const,
    actionId: "xiaohei_observe",
    message: "每次运行都留下证据；失败也能成为下一步线索。",
  },
] as const;

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

/** Render the Phase 4 full-body character masters; legacy PNGs are not runtime fallbacks. */
export function renderCharacterGuide(container: HTMLElement, state: GuideState): void {
  container.innerHTML = GUIDES.map(guide => `
    <article class="guide-card character-card character-card--${guide.characterId}" data-testid="${guide.testId}" data-visual-source="PHASE4_IMAGEGEN_MASTER" data-character-id="${guide.characterId}" data-action-id="${guide.actionId}">
      <div class="guide-avatar character-stage" data-asset-reference="${PHASE4_CHARACTER_REGISTRY.find(item => item.characterId === guide.characterId)?.masterAssetId ?? guide.characterId}" data-asset-status="MASTER" aria-hidden="true">
        <span class="character-glow"></span><img class="guide-avatar__art character-art is-encourage" src="/art/characters/${guide.characterId}-master.png" alt="${esc(guide.name)}" loading="eager" decoding="async" />
        <span data-testid="${guide.testId}-fallback" class="fallback-symbol" hidden>${guide.testId === "character-peipei" ? "✦" : "●"}</span>
      </div>
      <div>
        <strong>${guide.name}</strong><span class="guide-role">${guide.role}</span>
        <p>${esc(guide.testId === "character-peipei" ? guide.message : state.phase === "ERROR" ? "先停下来检查证据，再决定下一步。" : state.message)}</p>
        <small data-testid="${guide.testId}-asset-label">Phase 4 母版 · ${guide.actionId.replace(`${guide.characterId}_`, "")} · 本地离线</small>
      </div>
    </article>`).join("");
  container.querySelectorAll<HTMLImageElement>(".character-art").forEach(image => image.addEventListener("error", () => {
    image.hidden = true;
    image.closest(".character-stage")?.classList.add("has-asset-fallback");
    image.closest(".character-stage")?.querySelector<HTMLElement>("[data-testid$='-fallback']")?.removeAttribute("hidden");
  }));
}
