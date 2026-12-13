import { sha256Json } from "./canonical";
import { PROTOTYPE_STORAGE_KEY } from "./runtime";
import type { LabValue } from "./agent-types";
import type { StorageLike } from "./types";

export const PROTOTYPE_SCHEMA_VERSION = "phase3-prototype-v1";
const maxBytes = 8 * 1024 * 1024;
type Rows = [string, LabValue][];
function checkSize(text: string) {
  if (text.length > maxBytes || new TextEncoder().encode(text).length > maxBytes) throw Error("SAVE_TOO_LARGE");
}

function jsonValue(value: unknown): value is LabValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return Object.keys(value).length === value.length && value.every(jsonValue);
  if (typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) return false;
  return Object.values(value).every(jsonValue);
}

function validateRows(rows: unknown): asserts rows is Rows {
  if (!Array.isArray(rows)) throw Error("INVALID_RECORDS");
  const keys = new Set<string>();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== "string" || !row[0] ||
        keys.has(row[0]) || !jsonValue(row[1])) throw Error("INVALID_RECORD");
    keys.add(row[0]);
  }
}

export interface PrototypeTransaction {
  get(key: string): LabValue | undefined;
  put(key: string, value: LabValue): void;
  delete(key: string): void;
  entries(prefix?: string): Rows;
}

// The callback is synchronous so the native transaction stays active through read/modify/write.
type Operation<T> = (tx: PrototypeTransaction) => T;
function edit<T>(rows: Rows, operation: Operation<T>) {
  validateRows(rows);
  const draft = new Map(rows);
  let dirty = false;
  const result = operation({
    get: key => structuredClone(draft.get(key)),
    put(key, value) {
      if (!key || !jsonValue(value)) throw Error("INVALID_RECORD");
      draft.set(key, structuredClone(value));
      dirty = true;
    },
    delete(key) { dirty = draft.delete(key) || dirty; },
    entries: (prefix = "") => structuredClone([...draft].filter(([key]) => key.startsWith(prefix))),
  });
  if (result && typeof result === "object" && "then" in result && typeof result.then === "function") {
    // An async callback may reject after this transaction has already rolled back.
    void Promise.resolve(result).catch(() => {});
    throw Error("SYNC_TRANSACTION_REQUIRED");
  }
  const updated = dirty ? [...draft] : rows;
  // Reserve space for the envelope so every committed snapshot is exportable.
  if (dirty) checkSize(JSON.stringify({ schemaVersion: PROTOTYPE_SCHEMA_VERSION, rows: updated, hash: "0".repeat(64) }));
  return { result, updated, dirty };
}

async function decodeBackup(raw: string): Promise<Rows> {
  checkSize(raw);
  const { schemaVersion, rows, hash } = JSON.parse(raw);
  if (schemaVersion !== PROTOTYPE_SCHEMA_VERSION) throw Error("UNKNOWN_SCHEMA");
  validateRows(rows);
  if (hash !== await sha256Json({ schemaVersion, rows })) throw Error("BACKUP_HASH_MISMATCH");
  return rows;
}

export abstract class PrototypeRepository {
  abstract open(): Promise<void>;
  abstract transaction<T>(operation: Operation<T>): Promise<T>;
  get(key: string) { return this.transaction(tx => tx.get(key)); }
  put(key: string, value: LabValue) { return this.transaction(tx => tx.put(key, value)); }
  delete(key: string) { return this.transaction(tx => tx.delete(key)); }
  async exportBackup() {
    const payload = { schemaVersion: PROTOTYPE_SCHEMA_VERSION, rows: await this.transaction(tx => tx.entries()) };
    return JSON.stringify({ ...payload, hash: await sha256Json(payload) });
  }
  async verifyIntegrity(raw: string) {
    try { await decodeBackup(raw); return true; } catch { return false; }
  }
  async importBackup(raw: string) {
    const rows = await decodeBackup(raw);
    await this.transaction(tx => {
      for (const [key] of tx.entries()) tx.delete(key);
      for (const [key, value] of rows) tx.put(key, value);
    });
  }
}

export class MemoryRepository extends PrototypeRepository {
  private rows: Rows = [];
  async open() {}
  async transaction<T>(operation: Operation<T>) {
    const { result, updated } = edit(this.rows, operation);
    this.rows = updated;
    return result;
  }
}

export class IndexedDbRepository extends PrototypeRepository {
  private connection?: Promise<IDBDatabase>;
  constructor(private readonly factory: IDBFactory = globalThis.indexedDB,
              private readonly name = "agent-village-phase3-prototype") { super(); }

  private connect() {
    if (!this.connection) {
      this.connection = new Promise<IDBDatabase>((resolve, reject) => {
        const request = this.factory.open(this.name, 1);
        request.onupgradeneeded = () => request.result.createObjectStore("prototype");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => { db.close(); this.connection = undefined; };
          db.onclose = () => { this.connection = undefined; };
          resolve(db);
        };
      }).catch(error => { this.connection = undefined; throw error; });
    }
    return this.connection;
  }
  async open() { await this.connect(); }
  async transaction<T>(operation: Operation<T>): Promise<T> {
    const db = await this.connect();
    return new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("prototype", "readwrite");
      const store = transaction.objectStore("prototype");
      let result: T;
      let failure: unknown;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(failure ?? transaction.error ?? Error("TRANSACTION_ABORTED"));
      const request = store.get(PROTOTYPE_SCHEMA_VERSION);
      request.onsuccess = () => {
        try {
          const change = edit(request.result === undefined ? [] : request.result, operation);
          result = change.result;
          if (change.dirty) store.put(change.updated, PROTOTYPE_SCHEMA_VERSION);
        } catch (error) { failure = error; transaction.abort(); }
      };
    });
  }
}

export async function migratePhase2LocalStorage(repository: PrototypeRepository, source: Pick<StorageLike, "getItem">) {
  return repository.transaction(tx => {
    if (tx.get("history/phase2") !== undefined) return false;
    const raw = source.getItem(PROTOTYPE_STORAGE_KEY);
    if (raw === null) return false;
    checkSize(raw);
    const state = JSON.parse(raw);
    if (state?.schemaVersion !== "phase2-prototype-v1" || state.scenarioId !== "work-brief-structured-summary" ||
        typeof state.attemptId !== "string" || !["IN_PROGRESS", "FAILED", "COMPLETED"].includes(state.status) ||
        !Array.isArray(state.runs) || !Array.isArray(state.repairs) || !Array.isArray(state.exposedPrerequisites) ||
        !state.exposedPrerequisites.every((id: unknown) => typeof id === "string") ||
        typeof state.completion?.prototypeCompleted !== "boolean" || !Array.isArray(state.prototypeProgress?.completedUnitIds))
      throw Error("INVALID_PHASE2_HISTORY");
    tx.put("history/phase2", state);
    return true;
  });
}
