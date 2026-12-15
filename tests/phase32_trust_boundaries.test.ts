import { describe, expect, it } from "vitest";
import { GraduationValidator, type GraduationEvidence } from "../packages/learning-runtime/src/graduation-validator";

const completeEvidence: GraduationEvidence = {
  requiredUnitIds: ["m0_ai_boundary", "m7_capstone_uat"],
  completedUnitIds: ["m0_ai_boundary", "m7_capstone_uat"],
  qualityControlPassed: true,
  projectRequirementsPassed: true,
  projectBuilt: true,
  agentExecuted: true,
  workflowExecuted: true,
  evalsPassed: true,
  approvalEvidence: true,
  artifactFiles: ["brief.md", "artifact-manifest.json"],
  artifactHashVerified: true,
  projectImported: true,
  independentUatPassed: true,
};

describe("Phase 3.2 graduation trust boundary", () => {
  it("does not treat ordinary completion as graduation", () => {
    const result = new GraduationValidator().validate({
      ...completeEvidence,
      independentUatPassed: false,
      projectBuilt: false,
    });
    expect(result.valid).toBe(false);
    expect(result.failures).toEqual(expect.arrayContaining(["PROJECT_BUILD", "INDEPENDENT_UAT"]));
  });

  it("requires every integrated evidence dimension before graduation", () => {
    const result = new GraduationValidator().validate(completeEvidence);
    expect(result.valid).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.checked).toHaveLength(12);
  });
});
