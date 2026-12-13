import { ArtifactStore, MemoryRepository, MemoryStore, ProgressStore } from "../packages/learning-runtime/src";

const unitId = "m0_ai_boundary";
const next = "m0_prompt_context";
const evidence = { runId: "r1", taskId: "exercise", valid: true, independent: false };
const completion = { id: "pass", unitId, kind: "completion" as const, evidence };

it("derives availability from prerequisites and preserves failure across store recreation", async () => {
  const db = new MemoryRepository();
  const store = new ProgressStore(db);
  expect((await store.snapshot()).states).toMatchObject({ [unitId]: "AVAILABLE", [next]: "LOCKED" });
  await expect(store.recordEvent({ ...completion, unitId: next })).rejects.toThrow();
  await store.recordEvent({ id: "start", unitId, kind: "start" });
  expect((await store.snapshot()).states[unitId]).toBe("IN_PROGRESS");
  await store.recordEvent({ id: "fail", unitId, kind: "failure", evidence: { ...evidence, valid: false } });
  expect((await new ProgressStore(db).snapshot()).states[unitId]).toBe("FAILED");
  await expect(store.recordEvent({ ...completion, evidence: { ...evidence, valid: false } })).rejects.toThrow();
  expect((await store.snapshot()).xp).toBe(0);
});

it("deduplicates concurrent retries, rejects conflicting IDs and awards once per unit", async () => {
  const store = new ProgressStore(new MemoryRepository());
  await Promise.all([store.recordEvent(completion), store.recordEvent(completion)]);
  await store.recordEvent({ ...completion, id: "repeat" });
  await expect(store.recordEvent({ id: "pass", unitId, kind: "start" })).rejects.toThrow();
  const state = await store.snapshot();
  expect(state.xp).toBe(10);
  expect(state.achievements).toEqual(["completed:" + unitId]);
  expect(state.states).toMatchObject({ [unitId]: "COMPLETED", [next]: "AVAILABLE" });
});

it("requires separate verified independent work for mastery", async () => {
  const store = new ProgressStore(new MemoryRepository());
  const mastery = { ...completion, id: "master", kind: "mastery" as const,
    evidence: { runId: "r2", taskId: "transfer", independent: true, valid: true } };
  await expect(store.recordEvent(mastery)).rejects.toThrow();
  await store.recordEvent(completion);
  for (const change of [{ runId: "r1" }, { taskId: "exercise" }, { independent: false }, { valid: false }]) {
    await expect(store.recordEvent({ ...mastery, evidence: { ...mastery.evidence, ...change } })).rejects.toThrow();
  }
  await store.recordEvent(mastery);
  await store.recordEvent(mastery);
  expect(await store.snapshot()).toMatchObject({ states: { [unitId]: "MASTERED" }, xp: 10,
    achievements: ["completed:" + unitId, "mastered:" + unitId] });
});

it("recovers collected lab artifacts and editable memory without sharing references", async () => {
  const db = new MemoryRepository();
  const item = { name: "summary", value: { count: 2 } };
  await new ArtifactStore(db).collect("r1", item);
  await new ArtifactStore(db).collect("r1", item);
  item.value.count = 9;
  await new MemoryStore(db).remember("goal", "inspect trace");
  expect(await new ArtifactStore(db).list()).toEqual([{ runId: "r1", name: "summary", value: { count: 2 } }]);
  expect(await new MemoryStore(db).recall("goal")).toBe("inspect trace");
  await new MemoryStore(db).forget("goal");
  expect(await new MemoryStore(db).recall("goal")).toBeUndefined();
});
