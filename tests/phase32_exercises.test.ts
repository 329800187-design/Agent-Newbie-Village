import { describe, expect, it } from "vitest";
import {
  PHASE32_EXERCISE_REGISTRY,
  PHASE32_EXERCISE_TYPES,
  createPhase32ExerciseEngine,
} from "../packages/exercise-engine/src";

describe("Phase 3.2 typed Exercise Registry", () => {
  it("maps every Unit to a distinct learning-target exercise type", () => {
    expect(Object.keys(PHASE32_EXERCISE_REGISTRY)).toHaveLength(39);
    expect(new Set(Object.values(PHASE32_EXERCISE_REGISTRY).map(definition => definition.exerciseType)).size).toBeGreaterThan(15);
    for (const definition of Object.values(PHASE32_EXERCISE_REGISTRY)) {
      expect(PHASE32_EXERCISE_TYPES).toContain(definition.exerciseType);
      expect(definition.artifactType).toBeTruthy();
      expect(definition.exampleInput).toBeTruthy();
    }
  });

  it("requires a real failure, repair, validator result, and artifact for every Unit", async () => {
    for (const definition of Object.values(PHASE32_EXERCISE_REGISTRY)) {
      const engine = createPhase32ExerciseEngine();
      engine.start(definition.exerciseId);
      const failed = await engine.submit(definition.failureFixture);
      expect(failed.state.status, definition.unitId).toBe("FAILED");
      expect(failed.evidence.at(-1)?.valid, definition.unitId).toBe(false);
      engine.retry();
      const passed = await engine.submit(definition.exampleInput);
      expect(passed.state.status, definition.unitId).toBe("COMPLETED");
      expect(passed.evidence.at(-1)?.output?.artifact.name, definition.unitId).toBe(definition.artifactType);
    }
  });

  it("does actual JSON schema checks instead of non-empty checks", async () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m3_data_json;
    const engine = createPhase32ExerciseEngine();
    engine.start(definition.exerciseId);
    const failed = await engine.submit({ rawJson: JSON.stringify({ id: "o-1", amount: "12" }), schema: { required: ["id", "amount", "source"], types: { id: "string", amount: "number", source: "string" } } });
    expect(failed.evidence.at(-1)?.errorCode).toBe("SCHEMA_REQUIRED");
  });

  it("does not leak the required answer in progressive hints", () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m0_privacy;
    const engine = createPhase32ExerciseEngine();
    engine.start(definition.exerciseId);
    expect(engine.hint().hint).not.toContain("id_number");
  });
});
