import type { PrototypeRepository } from "./indexeddb-storage";
import type { LabValue } from "./agent-types";

export class MemoryStore {
  constructor(private readonly repository: PrototypeRepository) {}
  remember(key: string, value: LabValue) { return this.repository.put("memory/" + key, value); }
  recall(key: string) { return this.repository.get("memory/" + key); }
  forget(key: string) { return this.repository.delete("memory/" + key); }
}
