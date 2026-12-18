import {
  PHASE301_COURSE_UNITS,
  PHASE303_CURRICULUM_VERSION,
  PHASE301_STAGES,
  PHASE301_TEACHING_FLOW,
  PHASE301_UNIT_ORDER,
  PHASE32_COURSE_MANIFEST,
  getPhase301TeachingFlow,
  validatePhase301Curriculum,
} from "../packages/course-schema/src";

describe("Agent 新手村 3.0.3 beginner-first curriculum", () => {
  it("publishes ten capability stages and keeps every existing Unit addressable", () => {
    expect(PHASE303_CURRICULUM_VERSION).toBe("agent-village-3.0.3-curriculum-v1");
    expect(PHASE301_STAGES).toHaveLength(10);
    expect(PHASE301_UNIT_ORDER).toHaveLength(39);
    expect(new Set(PHASE301_UNIT_ORDER).size).toBe(39);
    expect(PHASE301_COURSE_UNITS.map(unit => unit.unitId)).toEqual([...PHASE301_UNIT_ORDER]);
    expect(PHASE32_COURSE_MANIFEST.contentVersion).toBe(PHASE303_CURRICULUM_VERSION);
  });

  it("orders the dependency boundary before JSON, Prompt, Agent and graduation work", () => {
    const index = (unitId: string) => PHASE301_UNIT_ORDER.indexOf(unitId as typeof PHASE301_UNIT_ORDER[number]);
    expect(index("m3_python_basics")).toBeLessThan(index("m3_data_json"));
    expect(index("m3_data_json")).toBeLessThan(index("m3_http_api"));
    expect(index("m3_http_api")).toBeLessThan(index("m0_prompt_context"));
    expect(index("m0_prompt_context")).toBeLessThan(index("m4_agent_model"));
    expect(index("m6_runtime_ops")).toBeLessThan(index("m7_capstone_brief"));
    expect(PHASE301_COURSE_UNITS.find(unit => unit.unitId === "m0_prompt_context")?.prerequisites).toEqual(["m3_http_api"]);
  });

  it("gives every Unit a real practice loop, progressive scaffolding and repair teaching", () => {
    expect(validatePhase301Curriculum()).toEqual({ valid: true, errors: [] });
    expect(PHASE301_TEACHING_FLOW).toHaveLength(39);
    for (const flow of PHASE301_TEACHING_FLOW) {
      expect(flow.why, flow.unitId).toBeTruthy();
      expect(flow.everydayExample, flow.unitId).toBeTruthy();
      expect(flow.minimumRunnableExample, flow.unitId).toBeTruthy();
      expect(flow.guidedOperation.length, flow.unitId).toBeGreaterThan(0);
      expect(flow.scaffold.map(step => step.label), flow.unitId).toEqual(["跟着做", "提示一下", "分步骤解析", "查看原理", "独立挑战"]);
      expect(flow.errorTeaching.where, flow.unitId).toBeTruthy();
      expect(flow.errorTeaching.why, flow.unitId).toBeTruthy();
      expect(flow.errorTeaching.check, flow.unitId).toBeTruthy();
      expect(flow.errorTeaching.minimalFix, flow.unitId).toBeTruthy();
      expect(flow.errorTeaching.retry, flow.unitId).toBeTruthy();
    }
    expect(getPhase301TeachingFlow("m3_data_json").stageId).toBe("network-and-data");
    expect(getPhase301TeachingFlow("m7_capstone_uat").stageId).toBe("independent-capstone");
  });
});
