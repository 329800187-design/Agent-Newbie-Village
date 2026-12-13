import { DEFAULT_FIXTURES, IndexedDbRepository, LearningRuntime, MemoryRepository, MemoryStorage,
  migratePhase2LocalStorage, PROTOTYPE_STORAGE_KEY, ProgressStore, REQUIRED_OUTPUT_FIELDS, sha256Json } from "../packages/learning-runtime/src";

// Model one object store and the request-success -> transaction-complete/abort boundary.
function fakeFactory() {
  const records = new Map<IDBValidKey, unknown>();
  let created = false;
  const faults = { abortWrite: false };
  const db = {
    createObjectStore() { created = true; },
    close() {},
    transaction() {
      const staged = new Map(records);
      let aborted = false;
      let wrote = false;
      const tx = {
        error: null, onabort() {}, oncomplete() {},
        abort() { aborted = true; },
        objectStore: () => ({
          get(key: IDBValidKey) {
            const read = { result: structuredClone(records.get(key)), onsuccess() {} };
            queueMicrotask(() => {
              read.onsuccess();
              if (aborted || (wrote && faults.abortWrite)) tx.onabort();
              else {
                if (wrote) for (const [k, v] of staged) records.set(k, v);
                tx.oncomplete();
              }
            });
            return read;
          },
          put(value: unknown, key: IDBValidKey) { staged.set(key, structuredClone(value)); wrote = true; },
        }),
      };
      return tx;
    },
  };
  const factory = { open() {
    const req = { result: db, onupgradeneeded() {}, onsuccess() {} };
    queueMicrotask(() => { if (!created) req.onupgradeneeded(); req.onsuccess(); });
    return req;
  } } as unknown as IDBFactory;
  return { factory, faults };
}

describe.each(["memory", "indexeddb"])("%s repository", (kind) => {
  function repository() {
    return kind === "memory" ? new MemoryRepository() : new IndexedDbRepository(fakeFactory().factory);
  }
  it("rolls back all keys on error", async () => {
    const db = repository();
    await db.put("x", 1);
    await expect(db.transaction(tx => { tx.delete("x"); tx.put("y", 2); throw Error("stop"); })).rejects.toThrow("stop");
    expect(await db.get("x")).toBe(1);
    expect(await db.get("y")).toBeUndefined();
    await db.delete("x");
    expect(await db.get("x")).toBeUndefined();
  });
  it("restores a versioned backup atomically and rejects corruption, size and version errors", async () => {
    const db = repository();
    await db.put("m", { note: "hello" });
    const backup = await db.exportBackup();
    expect(JSON.parse(backup).schemaVersion).toBe("phase3-prototype-v1");
    await db.delete("m");
    await db.put("extra", true);
    for (const bad of [backup.replace("hello", "other"), backup.replace("phase3", "future"), " ".repeat(9*1024*1024)]) {
      expect(await db.verifyIntegrity(bad)).toBe(false);
      await expect(db.importBackup(bad)).rejects.toThrow();
      expect(await db.get("extra")).toBe(true);
    }
    await db.importBackup(backup);
    expect(await db.get("extra")).toBeUndefined();
    expect(await db.get("m")).toEqual({ note: "hello" });
  });
});

it("recovers the last committed revision on a new IndexedDB connection after a late abort", async () => {
  const { factory, faults } = fakeFactory();
  const db = new IndexedDbRepository(factory);
  await db.open();
  await db.put("attempt", "failed");
  faults.abortWrite = true;
  await expect(db.put("attempt", "complete")).rejects.toThrow();
  expect(await new IndexedDbRepository(factory).get("attempt")).toBe("failed");
});

it("migrates only prototype history once, retaining failures, artifact references and exposures", async () => {
  const storage = new MemoryStorage();
  const runtime = new LearningRuntime({ storage });
  runtime.exposePrerequisites(["m0_ai_boundary"]);
  const run = await runtime.run({ goal: "brief", format: "brief", sources: DEFAULT_FIXTURES,
    constraints: [], outputSchema: REQUIRED_OUTPUT_FIELDS.slice() }, { injectMissingSchema: true });
  const old = { ...runtime.getState(), artifactRefs: [{ runId: run.runId, path: "trace.json" }] };
  const source = JSON.stringify(old);
  const read = vi.fn((key: string) => { expect(key).toBe(PROTOTYPE_STORAGE_KEY); return source; });
  const db = new MemoryRepository();
  expect(await migratePhase2LocalStorage(db, { getItem: read })).toBe(true);
  expect(await db.get("history/phase2")).toEqual(JSON.parse(source));
  expect(await migratePhase2LocalStorage(db, { getItem: read })).toBe(false);
});

it("skips absent input and rejects malformed prototype history without leaving a migration marker", async () => {
  const db = new MemoryRepository();
  expect(await migratePhase2LocalStorage(db, { getItem: () => null })).toBe(false);
  for (const input of ["{", "{}", '{"schemaVersion":"phase2-prototype-v1"}']) {
    await expect(migratePhase2LocalStorage(db, { getItem: () => input })).rejects.toThrow();
  }
  expect(await db.get("history/phase2")).toBeUndefined();
});

it("rejects correctly hashed backup rows with duplicate keys before replacing live data", async () => {
  const db = new MemoryRepository();
  await db.put("existing", true);
  const payload = { schemaVersion: "phase3-prototype-v1", rows: [["a", 1], ["a", 2]] };
  const backup = JSON.stringify({ ...payload, hash: await sha256Json(payload) });
  expect(await db.verifyIntegrity(backup)).toBe(false);
  await expect(db.importBackup(backup)).rejects.toThrow("INVALID_RECORD");
  expect(await db.get("existing")).toBe(true);
});

it("publishes no XP, badge or unlock on a failed commit and permits the same event to retry", async () => {
  const { factory, faults } = fakeFactory();
  const store = new ProgressStore(new IndexedDbRepository(factory));
  const pass = { id: "pass", unitId: "m0_ai_boundary", kind: "completion" as const,
    evidence: { valid: true, runId: "r1", taskId: "exercise", independent: false } };
  faults.abortWrite = true;
  await expect(store.recordEvent(pass)).rejects.toThrow();
  expect(await store.snapshot()).toMatchObject({ xp: 0, achievements: [], states: { m0_prompt_context: "LOCKED" } });
  faults.abortWrite = false;
  expect(await store.recordEvent(pass)).toBe(true);
  expect((await store.snapshot()).xp).toBe(10);
});
