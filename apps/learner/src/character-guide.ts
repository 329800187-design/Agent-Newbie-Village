import assetManifest from "../../../assets/asset_manifest.json";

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

const ASSET_URLS: Record<string, string> = {
  "assets/peipei/A07.png": new URL("../../../assets/peipei/A07.png", import.meta.url).href,
  "assets/kuro/H01.png": new URL("../../../assets/kuro/H01.png", import.meta.url).href,
};

type AssetResolution = { reference: string; src?: string; status: "PENDING" | "FALLBACK_MANIFEST" | "FALLBACK_UNRESOLVED" };

function resolveAsset(reference: string): AssetResolution {
  const entry = assetManifest.assets.find((candidate) => candidate.path === reference);
  if (!entry || entry.status !== "final" || !entry.required) return { reference, status: "FALLBACK_MANIFEST" };
  const src = ASSET_URLS[reference];
  return src ? { reference, src, status: "PENDING" } : { reference, status: "FALLBACK_UNRESOLVED" };
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

export function renderCharacterGuide(container: HTMLElement, state: GuideState): void {
  container.innerHTML = GUIDES.map(guide => `
    <article class="guide-card" data-testid="${guide.testId}">
      <div class="guide-avatar" data-asset-reference="${guide.assetReference}" aria-hidden="true">
        <span data-testid="${guide.testId}-fallback" class="fallback-symbol">${guide.symbol}</span>
        ${(() => {
          const asset = resolveAsset(guide.assetReference);
          return asset.src
            ? `<img data-testid="${guide.testId}-image" src="${esc(asset.src)}" alt="${esc(guide.name)}" data-asset-status="${asset.status}">`
            : "";
        })()}
      </div>
      <div>
        <strong>${guide.name}</strong><span class="guide-role">${guide.role}</span>
        <p>${esc(guide.testId === "character-peipei"
          ? "先把目标、资料和输出结构说清楚。"
          : state.message)}</p>
        <small data-testid="${guide.testId}-asset-label">素材：manifest ${guide.fallback === "MANIFEST_REFERENCE_FALLBACK" ? "引用，等待加载" : "引用"}</small>
      </div>
    </article>`).join("");

  GUIDES.forEach((guide) => {
    const card = container.querySelector<HTMLElement>(`[data-testid="${guide.testId}"]`);
    const avatar = card?.querySelector<HTMLElement>(".guide-avatar");
    const image = card?.querySelector<HTMLImageElement>(`[data-testid="${guide.testId}-image"]`);
    const fallback = card?.querySelector<HTMLElement>(`[data-testid="${guide.testId}-fallback"]`);
    const label = card?.querySelector<HTMLElement>(`[data-testid="${guide.testId}-asset-label"]`);
    if (!card || !avatar || !fallback || !label) return;
    const markFallback = (status: "FALLBACK_MISSING" | "FALLBACK_MANIFEST" | "FALLBACK_UNRESOLVED") => {
      avatar.dataset.assetStatus = status;
      fallback.hidden = false;
      label.textContent = `素材：回退（${status}）`;
      image?.remove();
    };
    if (!image) {
      markFallback(avatar.dataset.assetStatus === "FALLBACK_MANIFEST" ? "FALLBACK_MANIFEST" : "FALLBACK_UNRESOLVED");
      return;
    }
    image.addEventListener("load", () => {
      avatar.dataset.assetStatus = "LOADED";
      image.dataset.assetStatus = "LOADED";
      fallback.hidden = true;
      label.textContent = "素材：已从 manifest 指向的本地文件加载";
    });
    image.addEventListener("error", () => markFallback("FALLBACK_MISSING"), { once: true });
    if (image.complete) {
      if (image.naturalWidth > 0) image.dispatchEvent(new Event("load"));
      else image.dispatchEvent(new Event("error"));
    }
  });
}
