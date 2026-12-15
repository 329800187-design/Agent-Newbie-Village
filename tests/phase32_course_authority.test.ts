import { describe, expect, it } from "vitest";
import {
  COURSE_UNITS,
  PHASE32_COURSE_MANIFEST,
  PHASE32_LESSON_REGISTRY,
  PHASE32_STATUS_MATRIX,
  WORLD_REGISTRY,
  createPhase32ContentLoader,
  validateCourseSchema,
} from "../packages/course-schema/src";

function hasCycle(): boolean {
  const byId = new Map(COURSE_UNITS.map(unit => [unit.unitId, unit]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const cycle = byId.get(id)?.prerequisites.some(visit) ?? false;
    visiting.delete(id);
    visited.add(id);
    return cycle;
  };
  return COURSE_UNITS.some(unit => visit(unit.unitId));
}

describe("Phase 3.2 authoritative course", () => {
  it("publishes 39 units, 8 historical worlds, and a lesson for every unit", () => {
    expect(COURSE_UNITS).toHaveLength(39);
    expect(WORLD_REGISTRY).toHaveLength(8);
    expect(PHASE32_LESSON_REGISTRY).toHaveLength(39);
    expect(PHASE32_COURSE_MANIFEST.units).toHaveLength(39);
    expect(new Set(PHASE32_LESSON_REGISTRY.map(lesson => lesson.unitId)).size).toBe(39);
  });

  it("makes 36 non-elective units playable and leaves only the three electives optional", () => {
    expect(PHASE32_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED")).toHaveLength(36);
    expect(PHASE32_STATUS_MATRIX.filter(row => row.status === "OPTIONAL").map(row => row.unitId).sort()).toEqual([
      "m2_c_elective", "m5_mcp", "m5_multi_agent_elective",
    ]);
  });

  it("has valid prerequisites and no cycle", () => {
    expect(validateCourseSchema(COURSE_UNITS, [])).toMatchObject({ valid: true });
    expect(hasCycle()).toBe(false);
    const unitIds = new Set(COURSE_UNITS.map(unit => unit.unitId));
    for (const world of WORLD_REGISTRY) {
      for (const unitId of world.unitIds) expect(unitIds.has(unitId)).toBe(true);
    }
  });

  it("uses the same manifest through ContentLoader", async () => {
    const loader = createPhase32ContentLoader();
    expect(loader.manifest.courseId).toBe(PHASE32_COURSE_MANIFEST.courseId);
    expect(await loader.loadLesson("phase32-m0_ai_boundary")).toEqual(expect.objectContaining({ unitId: "m0_ai_boundary" }));
    expect((await loader.loadUnit("m7_capstone_uat")).lessons).toHaveLength(1);
  });
});
