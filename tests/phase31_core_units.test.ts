import { COURSE_UNITS, CORE_UNIT_IDS, FULL_LESSON_REGISTRY, PHASE31_COURSE_STATUS_MATRIX } from "../packages/course-schema/src";
import { createCoreExerciseEngine, CORE_UNIT_EXERCISES } from "../packages/exercise-engine/src";

describe("Phase 3.1 core curriculum", () => {
  it("publishes distinct playable lessons for all 30 core Units", () => {
    expect(CORE_UNIT_IDS).toHaveLength(30);
    expect(FULL_LESSON_REGISTRY.filter(lesson => CORE_UNIT_IDS.includes(lesson.unitId))).toHaveLength(30);
    expect(new Set(FULL_LESSON_REGISTRY.map(lesson => lesson.unitId)).size).toBe(30);
    for (const lesson of FULL_LESSON_REGISTRY) {
      expect(lesson.learningGoals.length, lesson.unitId).toBeGreaterThan(0);
      expect(lesson.operation.instructions, lesson.unitId).not.toMatch(/待实现|TODO|占位/);
      expect(lesson.operation.exerciseId, lesson.unitId).toBeTruthy();
      expect(lesson.artifact.type, lesson.unitId).toBeTruthy();
      expect(lesson.validationRules.length, lesson.unitId).toBeGreaterThan(0);
    }
  });

  it("keeps nine optional/advanced Units explicit and non-blocking", () => {
    expect(PHASE31_COURSE_STATUS_MATRIX).toHaveLength(39);
    expect(PHASE31_COURSE_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED")).toHaveLength(30);
    expect(PHASE31_COURSE_STATUS_MATRIX.filter(row => row.track !== "CORE_MAINLINE")).toHaveLength(9);
    const ids = new Set(COURSE_UNITS.filter(unit => !CORE_UNIT_IDS.includes(unit.unitId)).map(unit => unit.unitId));
    expect(new Set(PHASE31_COURSE_STATUS_MATRIX.filter(row => row.track !== "CORE_MAINLINE").map(row => row.unitId))).toEqual(ids);
    for (const unit of COURSE_UNITS) {
      if (unit.elective) expect(unit.prerequisites.some(id => ids.has(id))).toBe(false);
    }
  });

  it("requires an observable failure and repair for every core Unit", async () => {
    expect(Object.keys(CORE_UNIT_EXERCISES).sort()).toEqual([...CORE_UNIT_IDS].sort());
    for (const unitId of CORE_UNIT_IDS) {
      const definition = CORE_UNIT_EXERCISES[unitId];
      const engine = createCoreExerciseEngine();
      engine.start(definition.exerciseId);
      const failed = await engine.submit({ answer: "", evidence: "" });
      expect(failed.state.status, unitId).toBe("FAILED");
      expect(failed.evidence.at(-1)?.errorCode, unitId).toBe("REPAIR_REQUIRED");
      const hint = engine.hint().hint ?? "";
      expect(hint, unitId).not.toContain(definition.requiredEvidence);
      engine.retry();
      const passed = await engine.submit(definition.validInput);
      expect(passed.state.status, unitId).toBe("COMPLETED");
      const attempts = passed.state.attempts.length;
      const duplicate = await engine.submit(definition.validInput);
      expect(duplicate.state.attempts.length, unitId).toBe(attempts);
    }
  });
});
