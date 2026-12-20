import { describe, expect, it } from "vitest";
import {
  PHASE301_UNIT_ORDER,
  PHASE323_AGENT_SCENARIOS,
  PHASE323_LESSON_BODIES,
  PHASE323_PRODUCT_VERSION,
  PHASE323_PROGRESS_MIGRATION_KEY,
  PHASE323_PROJECT_SCENARIOS,
  PHASE323_RELEASE_VERSION,
  PHASE323_WORKFLOW_SCENARIOS,
  phase323AgentScenario,
  phase323LessonBody,
  phase323ProjectScenario,
  phase323WorkflowScenario,
  validatePhase323Product,
} from "../packages/course-schema/src";

describe("Agent 新手村 3.2.3 novice learning-product contracts", () => {
  it("publishes a complete executable body for every historical Unit", () => {
    expect(validatePhase323Product()).toEqual({ valid: true, errors: [] });
    expect(PHASE323_LESSON_BODIES).toHaveLength(39);
    expect(PHASE323_LESSON_BODIES.map(item => item.unitId)).toEqual([...PHASE301_UNIT_ORDER]);
    for (const body of PHASE323_LESSON_BODIES) {
      expect(body.problem.length).toBeGreaterThan(8);
      expect(body.whyNow.length).toBeGreaterThan(8);
      expect(body.lifeExample.length).toBeGreaterThan(8);
      expect(body.actionSteps.length).toBeGreaterThanOrEqual(3);
      expect(body.repairSteps.length).toBeGreaterThanOrEqual(2);
      expect(body.independentChallenge.length).toBeGreaterThan(8);
      expect(body.acceptance.length).toBeGreaterThan(8);
      expect(body.failureLadder.STUCK.length).toBeGreaterThan(8);
      expect(body.nextBridge.length).toBeGreaterThan(8);
    }
  });

  it("keeps the stable save boundary and history IDs", () => {
    expect(PHASE323_RELEASE_VERSION).toBe("3.2.3");
    expect(PHASE323_PRODUCT_VERSION).toBe("agent-village-3.2.3-product-v1");
    expect(PHASE323_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.2.3");
    expect(phase323LessonBody("m0_ai_boundary").unitId).toBe("m0_ai_boundary");
    expect(() => phase323LessonBody("unknown-unit")).toThrow("PHASE323_UNIT_UNKNOWN");
  });

  it("provides three real local Agent, Workflow and project practice contracts", () => {
    expect(PHASE323_AGENT_SCENARIOS).toHaveLength(3);
    expect(PHASE323_WORKFLOW_SCENARIOS).toHaveLength(3);
    expect(PHASE323_PROJECT_SCENARIOS).toHaveLength(3);
    for (const scenario of PHASE323_AGENT_SCENARIOS) {
      expect(scenario.config.tools.length).toBeGreaterThan(0);
      expect(scenario.expectedTrace.length).toBeGreaterThan(3);
      expect(scenario.independentTransfer.length).toBeGreaterThan(8);
      expect(phase323AgentScenario(scenario.id)).toEqual(scenario);
    }
    for (const scenario of PHASE323_WORKFLOW_SCENARIOS) {
      expect(scenario.expectedTrace.length).toBeGreaterThanOrEqual(3);
      expect(phase323WorkflowScenario(scenario.id).templateId).toMatch(/^WF0[123]$/u);
    }
    for (const scenario of PHASE323_PROJECT_SCENARIOS) {
      expect(scenario.input.length).toBeGreaterThan(5);
      expect(scenario.operation.length).toBeGreaterThan(8);
      expect(phase323ProjectScenario(scenario.id).acceptance.length).toBeGreaterThan(8);
    }
  });
});
