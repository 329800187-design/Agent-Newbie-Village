import { COURSE_UNITS, PHASE32_LESSON_REGISTRY, PHASE32_STATUS_MATRIX, PHASE5_CONTENT_METADATA, PHASE5_REQUIRED_UNIT_FIELDS, PHASE5_UNIT_QUALITY, PHASE5_BOSS_CHALLENGES, PHASE5_ERROR_TEACHING, WORLD_REGISTRY } from "../packages/course-schema/src";
import { PHASE32_EXERCISE_REGISTRY } from "../packages/exercise-engine/src";

describe("Phase 5 product contracts", () => {
  it("preserves 39 units, 8 worlds, 36 mandatory and 3 optional units", () => {
    expect(COURSE_UNITS).toHaveLength(39);
    expect(WORLD_REGISTRY).toHaveLength(8);
    expect(PHASE32_STATUS_MATRIX.filter(item => item.track === "PLAYABLE_AND_VALIDATED")).toHaveLength(36);
    expect(PHASE32_STATUS_MATRIX.filter(item => item.track === "OPTIONAL")).toHaveLength(3);
  });

  it("gives every unit the full beginner teaching contract", () => {
    expect(PHASE5_UNIT_QUALITY).toHaveLength(39);
    expect(PHASE5_UNIT_QUALITY.every(item => PHASE5_REQUIRED_UNIT_FIELDS.every(field => item.requiredFields[field]))).toBe(true);
    expect(new Set(PHASE5_UNIT_QUALITY.map(item => item.unitId)).size).toBe(39);
    expect(PHASE32_LESSON_REGISTRY).toHaveLength(39);
  });

  it("keeps real practice differentiated for W3-W8", () => {
    for (const item of COURSE_UNITS.filter(unit => /^m[3-7]_/.test(unit.unitId))) {
      expect(PHASE5_UNIT_QUALITY.find(quality => quality.unitId === item.unitId)?.realPracticeRequired).toBe(true);
      expect(PHASE32_EXERCISE_REGISTRY[item.unitId].exerciseType).not.toBe("PROMPT_BUILDER");
      expect(PHASE32_EXERCISE_REGISTRY[item.unitId].validatorSpec.successFixture).toBeTruthy();
    }
  });

  it("publishes explicit version and compatibility metadata", () => {
    expect(PHASE5_CONTENT_METADATA.CURRICULUM_VERSION).toBe("5.0.0");
    expect(PHASE5_CONTENT_METADATA.CONTENT_VERSION).toContain("phase5");
    expect(PHASE5_CONTENT_METADATA.SOURCE_REFERENCE).toBeTruthy();
    expect(PHASE5_CONTENT_METADATA.COMPATIBILITY_STATUS).toContain("SAVE");
  });

  it("exposes a structured error teaching loop for W2-W8", () => {
    const required = COURSE_UNITS.filter(unit => /^m[1-7]_/.test(unit.unitId));
    expect(PHASE5_ERROR_TEACHING).toHaveLength(39);
    for (const unit of required) {
      const teaching = PHASE5_ERROR_TEACHING.find(item => item.unitId === unit.unitId);
      expect(teaching?.symptom && teaching.cause && teaching.observation && teaching.debugging && teaching.repair && teaching.verification).toBeTruthy();
      expect(teaching?.peipeiRole).toContain("提示");
      expect(teaching?.xiaoheiRole).toContain("证据");
    }
  });

  it("defines one independent challenge for every world", () => {
    expect(PHASE5_BOSS_CHALLENGES).toHaveLength(8);
    expect(new Set(PHASE5_BOSS_CHALLENGES.map(item => item.worldId)).size).toBe(8);
    for (const challenge of PHASE5_BOSS_CHALLENGES) {
      expect(challenge.inputFields).toContain("independentInput");
      expect(challenge.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
      expect(challenge.prerequisiteUnitIds.length).toBeGreaterThan(0);
    }
  });
});
