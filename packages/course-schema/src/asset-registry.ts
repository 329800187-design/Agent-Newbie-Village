import assetManifest from "../../../assets/asset_manifest.json";

export type ManagedAssetStatus = "final" | "placeholder" | "candidate" | "deprecated";

export interface ManagedAsset {
  readonly assetId: string;
  readonly path: string;
  readonly category: string;
  readonly character: string | null;
  readonly world: string | null;
  readonly level: string | null;
  readonly purpose: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly format: "png";
  readonly alpha: boolean | null;
  readonly sha256: string | null;
  readonly source: "LEGACY_ASSET_MANIFEST";
  readonly license: "UNVERIFIED";
  readonly status: ManagedAssetStatus;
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

export const MANAGED_ASSET_REGISTRY: readonly ManagedAsset[] = assetManifest.assets.map(entry => ({
  assetId: entry.path.replace(/^assets\//u, "").replace(/\.png$/u, ""),
  path: entry.path,
  category: entry.role,
  character: characterFor(entry.path, entry.role),
  world: entry.world || null,
  level: entry.levelId || null,
  purpose: entry.role,
  width: null,
  height: null,
  format: "png",
  alpha: null,
  sha256: null,
  source: "LEGACY_ASSET_MANIFEST",
  license: "UNVERIFIED",
  status: entry.status as ManagedAssetStatus,
  version: `manifest-v${assetManifest.manifestVersion}`,
  notes: entry.notes,
}));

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
    sha256Verified: MANAGED_ASSET_REGISTRY.filter(asset => asset.sha256 !== null).length,
  };
}
