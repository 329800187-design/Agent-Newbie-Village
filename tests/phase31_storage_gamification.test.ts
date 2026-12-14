import { MemoryRepository } from "../packages/learning-runtime/src/indexeddb-storage";
import { createEmptySave, SaveRepository, type PrototypeSave } from "../packages/learning-runtime/src/save-system";
import { buildWorldMap, getAchievementAwards } from "../packages/learning-runtime/src/gamification";

describe("Phase 3.1 save system", () => {
  it("creates and persists an independent prototype save schema", async () => {
    const repository = new SaveRepository(new MemoryRepository());
    const save = createEmptySave("local-profile");
    expect(save.schemaVersion).toBe("phase3-prototype-save-v1");
    expect(save.migrationReceipts).toEqual([]);
    await repository.put(save);
    expect(await repository.get()).toEqual(save);
  });

  it("exports a hashed save and rejects corrupted import without replacing live data", async () => {
    const repository = new SaveRepository(new MemoryRepository());
    await repository.put(createEmptySave("original"));
    const backup = await repository.exportBackup();
    const corrupted = backup.replace("original", "tampered");
    expect(await repository.verifyBackup(corrupted)).toBe(false);
    await expect(repository.importBackup(corrupted)).rejects.toThrow("SAVE_HASH_MISMATCH");
    expect((await repository.get()).profile.profileId).toBe("original");
    expect(await repository.verifyBackup(backup)).toBe(true);
  });

  it("keeps migration receipts idempotent and preserves old history references", async () => {
    const repository = new SaveRepository(new MemoryRepository());
    const old = { schemaVersion: "phase2-prototype-v1", attemptId: "a1", runs: [{ runId: "r1" }], artifactRefs: [{ runId: "r1", path: "trace.json" }] };
    expect(await repository.migratePhase2(old)).toBe(true);
    expect(await repository.migratePhase2(old)).toBe(false);
    const save = await repository.get();
    expect(save.migrationReceipts[0]).toMatchObject({ source: "phase2-prototype-v1", attemptId: "a1" });
    expect(save.attempts).toEqual([{ runId: "r1" }]);
    expect(save.artifacts).toEqual([{ runId: "r1", path: "trace.json" }]);
  });
});

describe("Phase 3.1 dynamic gamification", () => {
  it("derives world nodes and rewards from progress, not clicks", () => {
    const map = buildWorldMap([
      { unitId: "m0_ai_boundary", module: "M0", prerequisites: [], elective: false, sourceStatus: "LEGACY_MAPPED", implementationStatus: "SPEC_ONLY" },
      { unitId: "m0_prompt_context", module: "M0", prerequisites: ["m0_ai_boundary"], elective: false, sourceStatus: "LEGACY_MAPPED", implementationStatus: "SPEC_ONLY" },
    ], { states: { m0_ai_boundary: "COMPLETED", m0_prompt_context: "AVAILABLE" } });
    expect(map[0].status).toBe("COMPLETED");
    expect(map[1].status).toBe("AVAILABLE");
    expect(getAchievementAwards({ eventId: "evt-1", unitId: "m0_ai_boundary", kind: "UNIT_COMPLETED" })).toEqual(["completed:m0_ai_boundary"]);
    expect(getAchievementAwards({ eventId: "evt-1", unitId: "m0_ai_boundary", kind: "UNIT_COMPLETED" })).toEqual(["completed:m0_ai_boundary"]);
  });
});
