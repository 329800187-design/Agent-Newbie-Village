export interface GuideState {
  phase: "LOADING" | "READY" | "ERROR" | "SAVED" | "SUCCESS";
  message: string;
}

const VECTOR_ASSET_URL = "/visual/agent-village.svg";
const GUIDES = [
  {
    testId: "character-peipei",
    name: "培培",
    role: "目标向导",
    symbolId: "character-peipei",
    message: "先把目标、资料和输出结构说清楚。",
  },
  {
    testId: "character-xiaohei",
    name: "小黑",
    role: "证据搭档",
    symbolId: "character-xiaohei",
    message: "每次运行都留下证据；失败也能成为下一步线索。",
  },
] as const;

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

/** Render the authored local vector characters; legacy PNGs are not runtime fallbacks. */
export function renderCharacterGuide(container: HTMLElement, state: GuideState): void {
  container.innerHTML = GUIDES.map(guide => `
    <article class="guide-card" data-testid="${guide.testId}" data-visual-source="PHASE3_3_AUTHORED_SVG">
      <div class="guide-avatar" data-asset-reference="${VECTOR_ASSET_URL}#${guide.symbolId}" data-asset-status="VECTOR_READY" aria-hidden="true">
        <svg class="guide-avatar__art" viewBox="0 0 220 220" role="img" aria-label="${esc(guide.name)}"><use href="${VECTOR_ASSET_URL}#${guide.symbolId}"></use></svg>
        <span data-testid="${guide.testId}-fallback" class="fallback-symbol" hidden>${guide.testId === "character-peipei" ? "✦" : "●"}</span>
      </div>
      <div>
        <strong>${guide.name}</strong><span class="guide-role">${guide.role}</span>
        <p>${esc(guide.testId === "character-peipei" ? guide.message : state.phase === "ERROR" ? "先停下来检查证据，再决定下一步。" : state.message)}</p>
        <small data-testid="${guide.testId}-asset-label">素材：正式本地 SVG · 可离线加载</small>
      </div>
    </article>`).join("");
}
