import { sha256Json } from "./canonical";
import type { LabValue } from "./agent-types";
import type { PrototypeRepository } from "./indexeddb-storage";

export const PROTOTYPE_SAVE_SCHEMA_VERSION = "phase3-prototype-save-v1" as const;

export interface PrototypeSave {
  schemaVersion: typeof PROTOTYPE_SAVE_SCHEMA_VERSION;
  profile: { profileId: string; displayName: string };
  courseProgress: Record<string, LabValue>;
  unitProgress: Record<string, LabValue>;
  lessonProgress: Record<string, LabValue>;
  attempts: LabValue[];
  evidence: LabValue[];
  artifacts: LabValue[];
  achievements: LabValue[];
  memory: LabValue[];
  settings: Record<string, LabValue>;
  migrationReceipts: Array<{ source: string; attemptId: string; migratedAt: string; historyKeys: string[] }>;
}

export function createEmptySave(profileId: string): PrototypeSave {
  if (!profileId.trim()) throw new Error("PROFILE_ID_REQUIRED");
  return {
    schemaVersion: PROTOTYPE_SAVE_SCHEMA_VERSION,
    profile: { profileId, displayName: "新手学习者" },
    courseProgress: {}, unitProgress: {}, lessonProgress: {}, attempts: [], evidence: [], artifacts: [], achievements: [], memory: [],
    settings: { language: "zh-CN", theme: "village-night" }, migrationReceipts: [],
  };
}

function validateSave(value: unknown): asserts value is PrototypeSave {
  if (!value || typeof value !== "object" || (value as PrototypeSave).schemaVersion !== PROTOTYPE_SAVE_SCHEMA_VERSION) throw new Error("SAVE_SCHEMA_INVALID");
  const save = value as PrototypeSave;
  if (!save.profile?.profileId || !Array.isArray(save.attempts) || !Array.isArray(save.evidence) || !Array.isArray(save.artifacts) || !Array.isArray(save.achievements) || !Array.isArray(save.memory) || !Array.isArray(save.migrationReceipts)) throw new Error("SAVE_SCHEMA_INVALID");
}

export class SaveRepository {
  constructor(private readonly repository: PrototypeRepository) {}

  async get(): Promise<PrototypeSave> {
    const value = await this.repository.get("save/current");
    if (value === undefined) return createEmptySave("local-profile");
    validateSave(value);
    return structuredClone(value);
  }

  async put(save: PrototypeSave): Promise<void> {
    validateSave(save);
    await this.repository.put("save/current", save as unknown as LabValue);
  }

  async exportBackup(): Promise<string> {
    const save = await this.get();
    const payload = { schemaVersion: PROTOTYPE_SAVE_SCHEMA_VERSION, save };
    return JSON.stringify({ ...payload, hash: await sha256Json(payload) });
  }

  async verifyBackup(raw: string): Promise<boolean> {
    try { await this.decode(raw); return true; } catch { return false; }
  }

  async importBackup(raw: string): Promise<void> {
    const save = await this.decode(raw);
    await this.put(save);
  }

  async migratePhase2(old: unknown): Promise<boolean> {
    const save = await this.get();
    const oldRecord = old as Record<string, unknown>;
    if (oldRecord?.schemaVersion !== "phase2-prototype-v1" || typeof oldRecord.attemptId !== "string" || !Array.isArray(oldRecord.runs)) throw new Error("INVALID_PHASE2_HISTORY");
    if (save.migrationReceipts.some(receipt => receipt.source === "phase2-prototype-v1" && receipt.attemptId === oldRecord.attemptId)) return false;
    const next = structuredClone(save);
    next.attempts.push(...(oldRecord.runs as LabValue[]));
    if (Array.isArray(oldRecord.artifactRefs)) next.artifacts.push(...(oldRecord.artifactRefs as LabValue[]));
    next.migrationReceipts.push({ source: "phase2-prototype-v1", attemptId: oldRecord.attemptId, migratedAt: new Date().toISOString(), historyKeys: ["runs", "artifactRefs"] });
    await this.put(next);
    return true;
  }

  private async decode(raw: string): Promise<PrototypeSave> {
    const payload = JSON.parse(raw) as { schemaVersion?: string; save?: unknown; hash?: string };
    if (payload.schemaVersion !== PROTOTYPE_SAVE_SCHEMA_VERSION || !payload.save || !payload.hash) throw new Error("SAVE_SCHEMA_INVALID");
    const expected = await sha256Json({ schemaVersion: payload.schemaVersion, save: payload.save });
    if (expected !== payload.hash) throw new Error("SAVE_HASH_MISMATCH");
    validateSave(payload.save);
    return structuredClone(payload.save);
  }
}
