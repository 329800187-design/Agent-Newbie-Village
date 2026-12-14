import type { PrototypeRepository } from "./indexeddb-storage";
import type { LabValue } from "./agent-types";

export type MemoryScope = "session" | "task" | "project";
export interface MemoryMetadata {
  source: "user" | "tool" | "retrieval";
  confirmed: boolean;
  expiresAt?: string;
}
export interface MemoryRecord {
  scope: MemoryScope;
  key: string;
  value: LabValue;
  source: MemoryMetadata;
  confirmed: boolean;
  updatedAt: string;
}

export class MemoryStore {
  constructor(private readonly repository: PrototypeRepository) {}
  remember(key: string, value: LabValue) { return this.repository.put("memory/" + key, value); }
  recall(key: string) { return this.repository.get("memory/" + key); }
  forget(key: string) { return this.repository.delete("memory/" + key); }
}

export class ScopedMemoryStore {
  constructor(private readonly repository: PrototypeRepository) {}

  remember(scope: MemoryScope, key: string, value: LabValue, source: MemoryMetadata) {
    if (!key.trim() || !source.source) throw new Error("MEMORY_METADATA_REQUIRED");
    const record: MemoryRecord = { scope, key, value: structuredClone(value), source: structuredClone(source), confirmed: source.confirmed, updatedAt: new Date().toISOString() };
    return this.repository.put(`memory-v2/${scope}/${key}`, record as unknown as LabValue);
  }

  async recall(scope: MemoryScope, key: string): Promise<MemoryRecord | undefined> {
    const record = await this.repository.get(`memory-v2/${scope}/${key}`);
    return record as MemoryRecord | undefined;
  }

  list(scope: MemoryScope): Promise<MemoryRecord[]> {
    return this.repository.transaction(tx => tx.entries(`memory-v2/${scope}/`).map(([, value]) => value as unknown as MemoryRecord));
  }

  forget(scope: MemoryScope, key: string) { return this.repository.delete(`memory-v2/${scope}/${key}`); }

  expire(now = Date.now()) {
    return this.repository.transaction(tx => {
      let count = 0;
      for (const [key, value] of tx.entries("memory-v2/")) {
        const record = value as unknown as MemoryRecord;
        if (record.source.expiresAt && Date.parse(record.source.expiresAt) <= now) { tx.delete(key); count++; }
      }
      return count;
    });
  }
}
