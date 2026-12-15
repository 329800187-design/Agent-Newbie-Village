import { describe, expect, it } from "vitest";
import {
  ArtifactStore,
  MemoryRepository,
  ProgressStore,
  SaveRepository,
  ScopedMemoryStore,
} from "../packages/learning-runtime/src";

describe("Phase 3.2 product persistence contract", () => {
  it("keeps progress, save, artifacts, and scoped memory on one repository", async () => {
    const repository = new MemoryRepository();
    const progress = new ProgressStore(repository, [{ unitId: "m7_capstone_uat", prerequisites: [] }]);
    await progress.recordEvent({
      id: "graduation-completion",
      unitId: "m7_capstone_uat",
      kind: "completion",
      evidence: { runId: "uat-1", taskId: "capstone-uat", valid: true, independent: false },
    });
    const snapshot = await progress.snapshot();
    expect(snapshot.states.m7_capstone_uat).toBe("COMPLETED");
    expect(snapshot.achievements).toContain("graduation:phase32");

    const artifacts = new ArtifactStore(repository);
    await artifacts.collect("uat-1", { name: "graduation-report", value: { status: "ok" } });
    await artifacts.collectFiles("uat-1", { "execution-trace.json": "{}" });
    const memory = new ScopedMemoryStore(repository);
    await memory.remember("project", "graduation", "capstone-uji", { source: "user", confirmed: true });

    const saves = new SaveRepository(repository);
    const save = await saves.get();
    save.unitProgress.m7_capstone_uat = { state: snapshot.states.m7_capstone_uat };
    save.achievements = snapshot.achievements;
    save.artifacts.push({ runId: "uat-1", name: "graduation-report" });
    await saves.put(save);
    const backup = await saves.exportBackup();
    expect(await saves.verifyBackup(backup)).toBe(true);
    expect((await new SaveRepository(repository).get()).achievements).toContain("graduation:phase32");
    expect(await memory.recall("project", "graduation")).toMatchObject({ confirmed: true });
    expect(await artifacts.getManifest("uat-1")).toMatchObject({ runId: "uat-1" });
  });
});
