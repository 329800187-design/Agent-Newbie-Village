import { describe, expect, it } from "vitest";
import {
  PHASE302_FIRST_STAGE_FLOW,
  PHASE302_UNIT_QUALITY,
  PHASE302_VIRTUAL_LEARNERS,
  PHASE302_WORLD_LEARNING_CONTRACTS,
  PHASE301_COURSE_UNITS,
  PHASE32_LESSON_REGISTRY,
  validatePhase302TeachingQuality,
} from "../packages/course-schema/src";

describe("Agent 新手村 3.0.2 executable teaching quality", () => {
  it("covers every Unit with a runnable, repairable, transferable contract", () => {
    expect(validatePhase302TeachingQuality()).toEqual({ valid: true, errors: [] });
    expect(PHASE302_UNIT_QUALITY).toHaveLength(39);
    expect(new Set(PHASE302_UNIT_QUALITY.map(item => item.unitId))).toEqual(new Set(PHASE301_COURSE_UNITS.map(item => item.unitId)));
    expect(new Set(PHASE302_UNIT_QUALITY.map(item => item.unitId))).toEqual(new Set(PHASE32_LESSON_REGISTRY.map(item => item.unitId)));
    for (const quality of PHASE302_UNIT_QUALITY) {
      expect(quality.goal, quality.unitId).toBeTruthy();
      expect(quality.firstTerm.plainLanguage, quality.unitId).toMatch(/。/);
      expect(quality.firstTerm.practicalUse, quality.unitId).toMatch(/。/);
      expect(quality.everydayExample, quality.unitId).toBeTruthy();
      expect(quality.minimumRunnableExample, quality.unitId).toBeTruthy();
      expect(quality.learnerAction, quality.unitId).toBeTruthy();
      expect(quality.runtimeEvidence, quality.unitId).toEqual(expect.arrayContaining(["运行状态", "ExecutionReceipt", "公开 Trace", "Artifact 文件与 Hash"]));
      expect(quality.repairPath, quality.unitId).toHaveLength(5);
      expect(quality.independentRule, quality.unitId).toContain("新的输入");
      expect(quality.modes.map(mode => mode.mode), quality.unitId).toEqual(["GUIDED", "ASSISTED", "INDEPENDENT"]);
      for (const mode of quality.modes) {
        expect(mode.learnerMustDo, `${quality.unitId}:${mode.mode}`).toBeTruthy();
        expect(mode.completionEvidence, `${quality.unitId}:${mode.mode}`).toBeTruthy();
      }
    }
  });

  it("keeps every World Boss inside the world teaching boundary", () => {
    expect(PHASE302_WORLD_LEARNING_CONTRACTS).toHaveLength(8);
    for (const contract of PHASE302_WORLD_LEARNING_CONTRACTS) {
      expect(contract.learningGoal, contract.worldId).toBeTruthy();
      expect(contract.corePractice, contract.worldId).toBeTruthy();
      expect(contract.artifact, contract.worldId).toBeTruthy();
      expect(contract.bossScope, contract.worldId).toBeTruthy();
      expect(contract.bossRequiredUnitIds.length, contract.worldId).toBeGreaterThan(0);
      expect(contract.bossRequiredUnitIds.every(unitId => PHASE301_COURSE_UNITS.some(unit => unit.unitId === unitId)), contract.worldId).toBe(true);
    }
  });

  it("starts a zero-knowledge learner with one visible action at a time", () => {
    expect(PHASE302_FIRST_STAGE_FLOW).toHaveLength(6);
    for (const [index, step] of PHASE302_FIRST_STAGE_FLOW.entries()) {
      expect(step.title).toBeTruthy();
      expect(step.plainLanguage).toBeTruthy();
      expect(step.oneAction).toBeTruthy();
      expect(step.expectedResult).toBeTruthy();
      expect(step.nextStep).toBeTruthy();
      if (index > 0) expect(step.nextStep).not.toBe(PHASE302_FIRST_STAGE_FLOW[index - 1].nextStep);
    }
  });

  it("models the three virtual learners without confusing simulation with UAT", () => {
    expect(PHASE302_VIRTUAL_LEARNERS.map(item => item.id)).toEqual(["NO_CODE", "AI_USER_NO_CODE", "PYTHON_BEGINNER"]);
    for (const learner of PHASE302_VIRTUAL_LEARNERS) {
      expect(learner.startingPoint, learner.id).toBeTruthy();
      expect(learner.expectedFriction.length, learner.id).toBeGreaterThan(0);
      expect(learner.successSignal, learner.id).toBeTruthy();
    }
  });
});
