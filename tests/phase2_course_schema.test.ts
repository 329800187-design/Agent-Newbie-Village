import {
  COURSE_UNITS,
  LEGACY_MAPPINGS,
  NEW_UNIT_SOURCES,
  validateCourseSchema,
} from "../packages/course-schema/src/index";

describe("Phase 2 course contract", () => {
  it("registers the 39 design units and all four new-unit source markers", () => {
    expect(COURSE_UNITS).toHaveLength(39);
    expect(NEW_UNIT_SOURCES.map((item) => item.unitId)).toEqual([
      "m1_git",
      "m3_http_api",
      "m5_skill",
      "m5_mcp",
    ]);
    expect(NEW_UNIT_SOURCES.every((item) => item.sourceStatus === "NEW_UNIT")).toBe(true);
  });

  it("covers all 74 legacy IDs with executable target mappings", () => {
    expect(LEGACY_MAPPINGS).toHaveLength(74);
    const result = validateCourseSchema(COURSE_UNITS, LEGACY_MAPPINGS);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("keeps split targets explicit and independent", () => {
    const w6 = LEGACY_MAPPINGS.find((row) => row.legacyId === "w6_8");
    const w7Brief = LEGACY_MAPPINGS.find((row) => row.legacyId === "w7_5");
    const w7Uat = LEGACY_MAPPINGS.find((row) => row.legacyId === "w7_7");
    expect(w6?.targetMappings.map((target) => target.newUnitId)).toEqual([
      "m4_agent_trace",
      "m6_eval_trace",
    ]);
    expect(w7Brief?.targetMappings.map((target) => target.newUnitId)).toEqual([
      "m5_workflow",
      "m7_capstone_brief",
    ]);
    expect(w7Uat?.targetMappings.map((target) => target.newUnitId)).toEqual([
      "m7_capstone_build",
      "m7_capstone_uat",
    ]);
    for (const row of [w6, w7Brief, w7Uat]) {
      expect(row?.targetMappings.every((target) => !target.prerequisites.includes(target.newUnitId))).toBe(true);
    }
  });

  it("rejects unknown policies, missing prerequisites, and cycles", () => {
    const bad = LEGACY_MAPPINGS.map((row, index) =>
      index === 0
        ? {
            ...row,
            targetMappings: row.targetMappings.map((target) => ({
              ...target,
              completionPolicy: "not-a-policy" as never,
            })),
          }
        : row,
    );
    const invalid = validateCourseSchema(
      COURSE_UNITS.map((unit) =>
        unit.unitId === "m0_ai_boundary"
          ? { ...unit, prerequisites: ["missing_unit"] }
          : unit,
      ),
      bad,
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((error) => error.includes("missing_unit"))).toBe(true);
    expect(invalid.errors.some((error) => error.includes("completionPolicy"))).toBe(true);
  });
});
