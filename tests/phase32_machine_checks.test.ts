import { expect, it } from "vitest";
import {
  COURSE_UNITS,
  LEGACY_MAPPINGS,
  PHASE32_COURSE_MANIFEST,
  PHASE32_LESSON_REGISTRY,
  PHASE32_STATUS_MATRIX,
  WORLD_REGISTRY,
} from "../packages/course-schema/src";
import { PHASE32_EXERCISE_REGISTRY } from "../packages/exercise-engine/src";

const optional = new Set(["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"]);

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

it("emits machine-checkable Phase 3.2 course, legacy mapping, and exercise evidence", () => {
  const unitIds = new Set(COURSE_UNITS.map(unit => unit.unitId));
  const mappingRows = LEGACY_MAPPINGS.map(mapping => ({
    legacyId: mapping.legacyId,
    targetMappings: mapping.targetMappings.map(target => ({
      newUnitId: target.newUnitId,
      prerequisites: target.prerequisites,
      migrationType: target.migrationRule.type,
      migrationTarget: target.migrationRule.target,
      completionPolicy: target.completionPolicy,
    })),
  }));
  const machine = {
    COURSE: {
      TOTAL_UNIT: COURSE_UNITS.length,
      WORLD_COUNT: WORLD_REGISTRY.length,
      MANIFEST_UNIT_COUNT: PHASE32_COURSE_MANIFEST.units.length,
      PLAYABLE_AND_VALIDATED: PHASE32_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED").length,
      OPTIONAL_UNIT: PHASE32_STATUS_MATRIX.filter(row => row.status === "OPTIONAL").map(row => row.unitId),
      DAG: hasCycle() ? "CYCLIC" : "ACYCLIC",
      BROKEN_PREREQUISITES: COURSE_UNITS.flatMap(unit => unit.prerequisites.filter(id => !unitIds.has(id))),
      ELECTIVE_BLOCKERS: COURSE_UNITS.filter(unit => !optional.has(unit.unitId) && unit.prerequisites.some(id => optional.has(id))).map(unit => unit.unitId),
    },
    LESSON: {
      TOTAL: PHASE32_LESSON_REGISTRY.length,
      PLAYABLE: PHASE32_LESSON_REGISTRY.filter(lesson => !optional.has(lesson.unitId)).length,
      UNIQUE_OPERATIONS: new Set(PHASE32_LESSON_REGISTRY.map(lesson => lesson.operation.exerciseId)).size,
    },
    EXERCISE: {
      TOTAL: Object.keys(PHASE32_EXERCISE_REGISTRY).length,
      UNIQUE_TYPES: new Set(Object.values(PHASE32_EXERCISE_REGISTRY).map(definition => definition.exerciseType)).size,
      UNIT_IDS_WITH_VALIDATORS: Object.values(PHASE32_EXERCISE_REGISTRY).filter(definition => typeof definition.validate === "function").length,
    },
    LEGACY: { TOTAL: LEGACY_MAPPINGS.length, rows: mappingRows },
  };
  console.log(`PHASE32_MACHINE_CHECKS=${JSON.stringify(machine)}`);
  expect(machine.COURSE.TOTAL_UNIT).toBe(39);
  expect(machine.COURSE.WORLD_COUNT).toBe(8);
  expect(machine.COURSE.PLAYABLE_AND_VALIDATED).toBe(36);
  expect(machine.COURSE.OPTIONAL_UNIT.sort()).toEqual([...optional].sort());
  expect(machine.COURSE.DAG).toBe("ACYCLIC");
  expect(machine.COURSE.BROKEN_PREREQUISITES).toEqual([]);
  expect(machine.COURSE.ELECTIVE_BLOCKERS).toEqual([]);
  expect(machine.LESSON.PLAYABLE).toBe(36);
  expect(machine.LESSON.UNIQUE_OPERATIONS).toBe(39);
  expect(machine.EXERCISE.TOTAL).toBe(39);
  expect(machine.EXERCISE.UNIT_IDS_WITH_VALIDATORS).toBe(39);
  expect(machine.LEGACY.TOTAL).toBe(74);
  for (const mapping of LEGACY_MAPPINGS) {
    expect(mapping.legacyId).toBeTruthy();
    for (const target of mapping.targetMappings) {
      expect(unitIds.has(target.newUnitId)).toBe(true);
      expect(target.migrationRule.target).toBe(target.newUnitId);
      expect(target.prerequisites).not.toContain(target.newUnitId);
      expect(target.prerequisites.every(id => unitIds.has(id))).toBe(true);
    }
  }
});
