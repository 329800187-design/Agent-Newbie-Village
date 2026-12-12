import type {
  CourseUnit,
  CourseValidationResult,
  LegacyCompletionPolicy,
  LegacyMapping,
  MigrationType,
} from "./types";

export const LEGACY_COMPLETION_POLICIES: readonly LegacyCompletionPolicy[] = [
  "history_plus_artifact_validation",
  "history_only_revalidate",
  "split_history_no_unlock",
  "boss_history_revalidate",
  "optional_history_no_mainline",
  "elective_history_no_mainline",
];

export const MIGRATION_TYPES: readonly MigrationType[] = ["KEEP", "MERGE", "SPLIT", "ELECTIVE", "UPGRADE"];

function detectCycles(units: CourseUnit[]): string[] {
  const byId = new Map(units.map((unit) => [unit.unitId, unit]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const errors: string[] = [];
  const visit = (id: string, path: string[]) => {
    if (visiting.has(id)) {
      errors.push(`prerequisite cycle: ${[...path, id].join(" -> ")}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const unit = byId.get(id);
    for (const prerequisite of unit?.prerequisites ?? []) visit(prerequisite, [...path, id]);
    visiting.delete(id);
    visited.add(id);
  };
  for (const unit of units) visit(unit.unitId, []);
  return errors;
}

export function validateCourseSchema(units: CourseUnit[], mappings: LegacyMapping[]): CourseValidationResult {
  const errors: string[] = [];
  const unitIds = new Set(units.map((unit) => unit.unitId));
  const policySet = new Set(LEGACY_COMPLETION_POLICIES);
  const migrationTypeSet = new Set(MIGRATION_TYPES);

  for (const unit of units) {
    for (const prerequisite of unit.prerequisites) {
      if (!unitIds.has(prerequisite)) errors.push(`${unit.unitId} prerequisite missing: ${prerequisite}`);
      if (prerequisite === unit.unitId) errors.push(`${unit.unitId} self dependency`);
    }
  }
  errors.push(...detectCycles(units));

  for (const unit of units.filter((candidate) => candidate.elective)) {
    for (const consumer of units) {
      if (!consumer.elective && consumer.prerequisites.includes(unit.unitId)) {
        errors.push(`elective blocks mainline: ${unit.unitId} -> ${consumer.unitId}`);
      }
    }
  }

  const seenLegacy = new Set<string>();
  for (const row of mappings) {
    if (seenLegacy.has(row.legacyId)) errors.push(`duplicate legacy_id: ${row.legacyId}`);
    seenLegacy.add(row.legacyId);
    if (row.targetMappings.length === 0) errors.push(`${row.legacyId} has no target mapping`);
    const expectedTargets = row.targetMappings.map((target) => target.newUnitId);
    for (const target of row.targetMappings) {
      if (!unitIds.has(target.newUnitId)) errors.push(`${row.legacyId} target missing: ${target.newUnitId}`);
      if (!migrationTypeSet.has(target.migrationRule.type)) errors.push(`${row.legacyId} migrationRule.type invalid: ${target.migrationRule.type}`);
      if (!policySet.has(target.completionPolicy)) errors.push(`${row.legacyId} completionPolicy invalid: ${target.completionPolicy}`);
      if (target.migrationRule.sourceLegacyId !== row.legacyId) errors.push(`${row.legacyId} sourceLegacyId mismatch`);
      if (target.migrationRule.target !== target.newUnitId) errors.push(`${row.legacyId} migration target mismatch`);
      if (target.migrationRule.targetCount !== row.targetMappings.length) errors.push(`${row.legacyId} targetCount mismatch`);
      if (target.prerequisites.includes(target.newUnitId)) errors.push(`${row.legacyId} target self prerequisite: ${target.newUnitId}`);
      for (const prerequisite of target.prerequisites) {
        if (!unitIds.has(prerequisite)) errors.push(`${row.legacyId} target prerequisite missing: ${prerequisite}`);
      }
    }
    const sequences = row.targetMappings.map((target) => target.migrationRule.sequence);
    if (JSON.stringify(sequences) !== JSON.stringify([...sequences].sort((a, b) => a - b))) errors.push(`${row.legacyId} split sequence is not ordered`);
    if (row.targetMappings.some((target) => target.migrationRule.targetCount !== expectedTargets.length)) errors.push(`${row.legacyId} target count is incomplete`);
  }
  const newUnitIds = new Set(["m1_git", "m3_http_api", "m5_skill", "m5_mcp"]);
  for (const newUnitId of newUnitIds) {
    if (!unitIds.has(newUnitId)) errors.push(`NEW_UNIT missing from registry: ${newUnitId}`);
    if (mappings.some((row) => row.targetMappings.some((target) => target.newUnitId === newUnitId))) errors.push(`NEW_UNIT has legacy completion: ${newUnitId}`);
  }
  return { valid: errors.length === 0, errors, checkedUnits: units.length, checkedLegacyIds: mappings.length };
}

