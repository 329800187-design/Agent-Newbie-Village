import { describe, expect, it } from "vitest";
import {
  PHASE32_EXERCISE_REGISTRY,
  PHASE32_EXERCISE_TYPES,
  createMasteryChallengeRegistry,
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

  it("publishes four independent negative fixtures and a validator contract for every Unit", async () => {
    for (const definition of Object.values(PHASE32_EXERCISE_REGISTRY)) {
      expect(definition.validatorSpec.unitId).toBe(definition.unitId);
      expect(definition.validatorSpec.exerciseId).toBe(definition.exerciseId);
      expect(definition.validatorSpec.negativeFixtures).toHaveLength(4);
      expect(definition.validatorSpec.repairFixture).toEqual(definition.exampleInput);
      expect(definition.validatorSpec.successFixture).toEqual(definition.exampleInput);
      for (const fixture of definition.validatorSpec.negativeFixtures) {
        const result = await definition.validate(fixture.input, {
          exerciseId: definition.exerciseId,
          status: "READY",
          retriesUsed: 0,
          attempts: [],
        });
        expect(result.valid, `${definition.unitId}:${fixture.name}`).toBe(false);
      }
    }
  });

  it("requires a distinct candidate input and prevents reusing a mastery context", async () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m0_ai_boundary;
    const challenge = createMasteryChallengeRegistry(PHASE32_EXERCISE_REGISTRY).m0_ai_boundary;
    const candidate = { ...definition.exampleInput, decision: "把未知项放入客户周报待确认区" };
    const first = await challenge.validate({ challengeId: challenge.challengeId, context: "客户周报的新资料场景", input: candidate }, definition.exampleInput);
    expect(first.valid).toBe(true);
    expect(first.candidateHash).not.toBe(first.trainingHash);
    const reusedInput = await challenge.validate({ challengeId: challenge.challengeId, context: "另一个客户周报场景", input: definition.exampleInput }, definition.exampleInput);
    expect(reusedInput.errorCode).toBe("MASTERY_INPUT_REUSED");
    const reusedContext = await challenge.validate({ challengeId: challenge.challengeId, context: "客户周报的新资料场景", input: { ...candidate, decision: "保留未知项并请求回查" } }, definition.exampleInput);
    expect(reusedContext.errorCode).toBe("MASTERY_CONTEXT_REUSED");
  });

  it("keeps the mastery answer private and rejects empty or context-only candidates", async () => {
    const definition = PHASE32_EXERCISE_REGISTRY.m3_python_basics;
    const challenge = createMasteryChallengeRegistry(PHASE32_EXERCISE_REGISTRY).m3_python_basics;
    const publicSpec = challenge.getChallenge();
    expect("input" in publicSpec).toBe(false);
    expect(JSON.stringify(publicSpec)).not.toContain("total = 7");
    const empty = await challenge.validate({ challengeId: challenge.challengeId, context: "一个新的业务场景", input: {} }, definition.exampleInput);
    expect(empty.errorCode).toBe("MASTERY_INPUT_EMPTY");
    const contextOnly = await challenge.validate({ challengeId: challenge.challengeId, context: "另一个新的业务场景", input: { ...definition.exampleInput, context: "changed-only" } }, definition.exampleInput);
    expect(contextOnly.errorCode).toBe("MASTERY_IRRELEVANT_CHANGE");
  });
});
