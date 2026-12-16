import assetManifest from "../../../assets/asset_manifest.json";

export type ManagedAssetStatus = "final" | "placeholder" | "candidate" | "deprecated";
export type VisualState = "AVAILABLE" | "PLACEHOLDER" | "CANDIDATE" | "DEPRECATED" | "MISSING";
export type AssetRecoveryClass = "placeholder" | "invalid_or_corrupt" | "low_res_preview" | "recovered_original" | "historically_referenced_but_missing" | "recreate_after_approval";

export interface ManagedAsset {
  readonly assetId: string;
  readonly path: string;
  readonly category: string;
  readonly character: string | null;
  readonly world: string | null;
  readonly level: string | null;
  readonly purpose: string;
  readonly required: boolean;
  readonly expectedAspect: string | null;
  readonly slotId: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly format: "png";
  readonly alpha: boolean | null;
  readonly sha256: string | null;
  readonly source: "LEGACY_ASSET_MANIFEST";
  readonly license: "UNVERIFIED";
  readonly status: ManagedAssetStatus;
  /** Original manifest value; never treated as proof of shipped availability. */
  readonly legacyStatus: ManagedAssetStatus;
  /** Evidence-based recovery classification for the 172 historical PNG slots. */
  readonly recoveryClass: AssetRecoveryClass;
  readonly packagedState: "NOT_PACKAGED";
  readonly visualState: VisualState;
  readonly version: string;
  readonly notes?: string;
}

export const ASSET_RECOVERY_STATUS = "NOT_RUN" as const;
export const ASSET_RECOVERY_POLICY = {
  existingFiles: "PRESERVE",
  onlineReleaseDownload: "NOT_RUN",
  overwriteExistingAssets: false,
  unresolvedOriginals: "RECREATE_AFTER_APPROVAL",
} as const;

function characterFor(path: string, role: string): string | null {
  if (path.includes("/peipei/")) return "peipei";
  if (path.includes("/kuro/")) return "kuro";
  if (role.startsWith("mascot_")) return role.slice("mascot_".length);
  return null;
}

function recoveryClassFor(status: ManagedAssetStatus): AssetRecoveryClass {
  if (status === "placeholder") return "placeholder";
  if (status === "candidate") return "recreate_after_approval";
  if (status === "final") return "low_res_preview";
  return "historically_referenced_but_missing";
}

export const MANAGED_ASSET_REGISTRY: readonly ManagedAsset[] = assetManifest.assets.map(entry => ({
  assetId: entry.path.replace(/^assets\//u, "").replace(/\.png$/u, ""),
  path: entry.path,
  category: entry.role,
  character: characterFor(entry.path, entry.role),
  world: entry.world || null,
  level: entry.levelId || null,
  purpose: entry.role,
  required: entry.required === true,
  expectedAspect: entry.expectedAspect || null,
  slotId: `visual:${entry.role}:${entry.world || "global"}:${entry.levelId || "shared"}:${entry.path.replace(/^assets\//u, "").replace(/\.png$/u, "")}`,
  width: null,
  height: null,
  format: "png",
  alpha: null,
  sha256: null,
  source: "LEGACY_ASSET_MANIFEST",
  license: "UNVERIFIED",
  status: entry.status as ManagedAssetStatus,
  legacyStatus: entry.status as ManagedAssetStatus,
  recoveryClass: recoveryClassFor(entry.status as ManagedAssetStatus),
  packagedState: "NOT_PACKAGED",
  // The source tree contains only 8x8 historical evidence and the delivery
  // bundle deliberately contains none of these PNGs. A legacy `final` flag is
  // therefore not an availability claim.
  visualState: "MISSING",
  version: `manifest-v${assetManifest.manifestVersion}`,
  notes: entry.notes,
}));

/** Stable Phase 4 skinning interface; validation code only consumes assetId. */
export const VISUAL_SLOT_MANIFEST = MANAGED_ASSET_REGISTRY.map(asset => ({
  slotId: asset.slotId,
  assetId: asset.assetId,
  path: asset.path,
  category: asset.category,
  required: asset.required,
  expectedAspect: asset.expectedAspect,
  visualState: asset.visualState,
  page: asset.category.startsWith("mascot") ? "guide" : asset.category === "world_bg" ? "world-map" : asset.category.startsWith("node") ? "world-map" : asset.category.startsWith("boss") ? "lesson" : asset.category.startsWith("done") ? "completion" : "shared-ui",
}));

/** Historical PNG slots and authored vector slots are separate registries. */
export const ASSET_REGISTRY = MANAGED_ASSET_REGISTRY;

/**
 * Phase 3.3 formal visual layer. These vector slots are independent from the
 * legacy PNG recovery registry above: they are authored, local, and available
 * in the runnable product. The old 8x8 PNGs remain historical evidence only.
 */
export interface VectorVisualSlot {
  readonly visualId: string;
  readonly symbolId: string;
  readonly path: string;
  readonly page: "shared-ui" | "guide" | "world-map" | "feedback";
  readonly worldId?: string;
  readonly status: "VECTOR_PROTOTYPE";
  readonly source: "PHASE3_3_AUTHORED_SVG" | "PHASE3_4_AUTHORED_SVG";
}

const VECTOR_VISUAL_PATH = "/visual/agent-village.svg";

export const VECTOR_VISUAL_SLOTS: readonly VectorVisualSlot[] = [
  { visualId: "logo-mark", symbolId: "logo-mark", path: VECTOR_VISUAL_PATH, page: "shared-ui", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "character-peipei", symbolId: "character-peipei", path: VECTOR_VISUAL_PATH, page: "guide", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "character-xiaohei", symbolId: "character-xiaohei", path: VECTOR_VISUAL_PATH, page: "guide", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "feedback-success", symbolId: "feedback-success", path: VECTOR_VISUAL_PATH, page: "feedback", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "feedback-repair", symbolId: "feedback-repair", path: VECTOR_VISUAL_PATH, page: "feedback", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-ai-camp", symbolId: "world-ai-camp", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "ai-camp", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-black-window-village", symbolId: "world-black-window-village", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "black-window-village", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-code-forest", symbolId: "world-code-forest", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "code-forest", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-c-language-mine", symbolId: "world-c-language-mine", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "c-language-mine", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-python-garden", symbolId: "world-python-garden", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "python-garden", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-runtime-workshop", symbolId: "world-runtime-workshop", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "runtime-workshop", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-agent-workshop", symbolId: "world-agent-workshop", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "agent-workshop", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "world-workflow-factory", symbolId: "world-workflow-factory", path: VECTOR_VISUAL_PATH, page: "world-map", worldId: "workflow-factory", status: "VECTOR_PROTOTYPE", source: "PHASE3_3_AUTHORED_SVG" },
  { visualId: "character-peipei-celebrate", symbolId: "character-peipei-celebrate", path: VECTOR_VISUAL_PATH, page: "guide", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "character-xiaohei-observe", symbolId: "character-xiaohei-observe", path: VECTOR_VISUAL_PATH, page: "guide", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "map-node-open", symbolId: "map-node-open", path: VECTOR_VISUAL_PATH, page: "world-map", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "map-node-complete", symbolId: "map-node-complete", path: VECTOR_VISUAL_PATH, page: "world-map", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "boss-terminal", symbolId: "boss-terminal", path: VECTOR_VISUAL_PATH, page: "world-map", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "boss-graduation", symbolId: "boss-graduation", path: VECTOR_VISUAL_PATH, page: "world-map", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "feedback-aha", symbolId: "feedback-aha", path: VECTOR_VISUAL_PATH, page: "feedback", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "feedback-upgrade", symbolId: "feedback-upgrade", path: VECTOR_VISUAL_PATH, page: "feedback", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
  { visualId: "feedback-graduation", symbolId: "feedback-graduation", path: VECTOR_VISUAL_PATH, page: "feedback", status: "VECTOR_PROTOTYPE", source: "PHASE3_4_AUTHORED_SVG" },
];

export interface CharacterArtRegistryEntry {
  readonly characterId: "peipei" | "xiaohei";
  readonly poseId: string;
  readonly symbolId: string;
  readonly use: "guide" | "world-map" | "feedback";
  readonly status: "VECTOR_PROTOTYPE";
}

export const CHARACTER_ART_REGISTRY: readonly CharacterArtRegistryEntry[] = [
  { characterId: "peipei", poseId: "full-front", symbolId: "character-peipei", use: "guide", status: "VECTOR_PROTOTYPE" },
  { characterId: "peipei", poseId: "celebrate", symbolId: "character-peipei-celebrate", use: "world-map", status: "VECTOR_PROTOTYPE" },
  { characterId: "xiaohei", poseId: "full-front", symbolId: "character-xiaohei", use: "guide", status: "VECTOR_PROTOTYPE" },
  { characterId: "xiaohei", poseId: "observe", symbolId: "character-xiaohei-observe", use: "world-map", status: "VECTOR_PROTOTYPE" },
];

export interface WorldArtRegistryEntry {
  readonly worldId: string;
  readonly sceneSymbolId: string;
  readonly bossSymbolId: string;
  readonly nodeOpenSymbolId: "map-node-open";
  readonly nodeCompleteSymbolId: "map-node-complete";
  readonly status: "VECTOR_PROTOTYPE";
}

export const WORLD_ART_REGISTRY: readonly WorldArtRegistryEntry[] = [
  ...["ai-camp", "black-window-village", "code-forest", "c-language-mine", "python-garden", "runtime-workshop", "agent-workshop", "workflow-factory"].map((worldId, index) => ({
    worldId,
    sceneSymbolId: ["world-ai-camp", "world-black-window-village", "world-code-forest", "world-c-language-mine", "world-python-garden", "world-runtime-workshop", "world-agent-workshop", "world-workflow-factory"][index],
    bossSymbolId: index === 7 ? "boss-graduation" : "boss-terminal",
    nodeOpenSymbolId: "map-node-open" as const,
    nodeCompleteSymbolId: "map-node-complete" as const,
    status: "VECTOR_PROTOTYPE" as const,
  })),
];

/** Phase 3.4 authored slots used by the map, guide and feedback surfaces. */
export const PHASE34_VISUAL_SLOT_MANIFEST = [
  ...CHARACTER_ART_REGISTRY.map(entry => ({ slotId: `character:${entry.characterId}:${entry.poseId}`, symbolId: entry.symbolId, page: entry.use, status: entry.status })),
  ...WORLD_ART_REGISTRY.map(entry => ({ slotId: `world:${entry.worldId}:scene`, symbolId: entry.sceneSymbolId, page: "world-map" as const, status: entry.status })),
  ...["feedback-aha", "feedback-upgrade", "feedback-graduation"].map(symbolId => ({ slotId: `feedback:${symbolId}`, symbolId, page: "feedback" as const, status: "VECTOR_PROTOTYPE" as const })),
] as const;

/** All currently authored symbols are local prototypes, never final artwork. */
export const VECTOR_VISUAL_SLOT_MANIFEST = VECTOR_VISUAL_SLOTS.map(slot => ({
  slotId: `vector:${slot.visualId}`,
  visualId: slot.visualId,
  symbolId: slot.symbolId,
  path: slot.path,
  page: slot.page,
  worldId: slot.worldId,
  status: slot.status,
  source: slot.source,
}));

export function findVectorVisual(visualId: string): VectorVisualSlot | undefined {
  return VECTOR_VISUAL_SLOTS.find(slot => slot.visualId === visualId);
}

export function findManagedAsset(assetId: string): ManagedAsset | undefined {
  return MANAGED_ASSET_REGISTRY.find(asset => asset.assetId === assetId || asset.path === assetId);
}

export function assetRecoverySummary() {
  return {
    status: ASSET_RECOVERY_STATUS,
    total: MANAGED_ASSET_REGISTRY.length,
    byStatus: Object.fromEntries([...new Set(MANAGED_ASSET_REGISTRY.map(asset => asset.status))].map(status => [
      status,
      MANAGED_ASSET_REGISTRY.filter(asset => asset.status === status).length,
    ])),
    byRecoveryClass: Object.fromEntries([...new Set(MANAGED_ASSET_REGISTRY.map(asset => asset.recoveryClass))].map(status => [
      status,
      MANAGED_ASSET_REGISTRY.filter(asset => asset.recoveryClass === status).length,
    ])),
    availableLegacyAssets: MANAGED_ASSET_REGISTRY.filter(asset => asset.visualState === "AVAILABLE").length,
    sha256Verified: MANAGED_ASSET_REGISTRY.filter(asset => asset.sha256 !== null).length,
  };
}
