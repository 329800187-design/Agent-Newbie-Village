/**
 * Product contracts for 3.2.0.  The curriculum ids and the save schema remain
 * stable; these contracts describe the experience layer that can evolve around
 * them without invalidating a learner's history.
 */
export const PHASE320_RELEASE_VERSION = "3.2.0" as const;
export const PHASE320_PRODUCT_VERSION = "agent-village-3.2.0-product-v1" as const;
export const PHASE320_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.2.0" as const;

export type Phase320CharacterState =
  | "IDLE" | "WALK" | "TALK" | "THINK" | "EXPLAIN" | "HINT"
  | "SUCCESS" | "FAILURE" | "CELEBRATE" | "SLEEP";

export type Phase320AudioChannel = "masterVolume" | "bgmVolume" | "uiVolume" | "runVolume" | "successVolume" | "failureVolume" | "voiceVolume";

export interface Phase320AudioSettings {
  masterVolume: number;
  bgmVolume: number;
  uiVolume: number;
  runVolume: number;
  successVolume: number;
  failureVolume: number;
  voiceVolume: number;
  muted: boolean;
  autoSave: boolean;
}

export const PHASE320_DEFAULT_AUDIO_SETTINGS: Readonly<Phase320AudioSettings> = {
  masterVolume: 0.72,
  bgmVolume: 0.18,
  uiVolume: 0.34,
  runVolume: 0.42,
  successVolume: 0.55,
  failureVolume: 0.5,
  voiceVolume: 0.38,
  muted: false,
  autoSave: true,
};

export function normalizePhase320AudioSettings(value: unknown): Phase320AudioSettings {
  const record = value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const volume = (key: Phase320AudioChannel): number => {
    const candidate = Number(record[key]);
    return Number.isFinite(candidate) ? Math.min(1, Math.max(0, candidate)) : PHASE320_DEFAULT_AUDIO_SETTINGS[key];
  };
  return {
    masterVolume: volume("masterVolume"),
    bgmVolume: volume("bgmVolume"),
    uiVolume: volume("uiVolume"),
    runVolume: volume("runVolume"),
    successVolume: volume("successVolume"),
    failureVolume: volume("failureVolume"),
    voiceVolume: volume("voiceVolume"),
    muted: record.muted === true,
    autoSave: record.autoSave !== false,
  };
}

export interface Phase320ViewportContract {
  width: number;
  height: number;
  label: "desktop-wide" | "desktop" | "desktop-compact" | "tablet-portrait" | "phone" | "phone-compact";
}

export const PHASE320_VIEWPORT_CONTRACTS: readonly Phase320ViewportContract[] = [
  { width: 1440, height: 900, label: "desktop-wide" },
  { width: 1280, height: 800, label: "desktop" },
  { width: 1024, height: 768, label: "desktop-compact" },
  { width: 768, height: 1024, label: "tablet-portrait" },
  { width: 390, height: 844, label: "phone" },
  { width: 360, height: 800, label: "phone-compact" },
] as const;

export const PHASE320_EXPERIENCE_SURFACES = [
  "course-path", "character-state", "world-map", "workbench", "audio-settings", "artifact-manager", "backup-restore", "responsive-layout",
] as const;
