export interface GuideState {
  phase: "LOADING" | "READY" | "ERROR" | "SAVED" | "SUCCESS";
  message: string;
}
const GUIDES = [
  {
    testId: "character-peipei",
    name: "培培",
    role: "契约向导",
    symbol: "✦",
    assetReference: "assets/peipei/A07.png",
    fallback: "MANIFEST_REFERENCE_FALLBACK",
  },
  {
    testId: "character-xiaohei",
    name: "小黑",
    role: "证据搭档",
    symbol: "●",
    assetReference: "assets/kuro/H01.png",
    fallback: "MANIFEST_REFERENCE_FALLBACK",
  },
] as const;

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

export function renderCharacterGuide(container: HTMLElement, state: GuideState): void {
  container.innerHTML = GUIDES.map(guide => `
    <article class="guide-card" data-testid="${guide.testId}" data-asset-reference="${guide.assetReference}" data-asset-status="${guide.fallback}">
      <div class="guide-avatar" aria-hidden="true">${guide.symbol}</div>
      <div>
        <strong>${guide.name}</strong><span class="guide-role">${guide.role}</span>
        <p>${esc(guide.testId === "character-peipei"
          ? "先把目标、资料和输出结构说清楚。"
          : state.message)}</p>
        <small>素材：${guide.fallback === "MANIFEST_REFERENCE_FALLBACK" ? "manifest 引用，当前使用占位回退" : "已加载"}</small>
      </div>
    </article>`).join("");
}
