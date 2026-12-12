export type CourseImplementationStatus = "SPEC_ONLY" | "IMPLEMENTED" | "TEST_VERIFIED" | "UAT_VERIFIED";
export type CourseSourceStatus = "LEGACY_MAPPED" | "NEW_UNIT";
export type MigrationType = "KEEP" | "MERGE" | "SPLIT" | "ELECTIVE" | "UPGRADE";
export type LegacyCompletionPolicy =
  | "history_plus_artifact_validation"
  | "history_only_revalidate"
  | "split_history_no_unlock"
  | "boss_history_revalidate"
  | "optional_history_no_mainline"
  | "elective_history_no_mainline";

export interface CourseUnit {
  unitId: string;
  module: string;
  prerequisites: string[];
  elective: boolean;
  sourceStatus: CourseSourceStatus;
  implementationStatus: CourseImplementationStatus;
}

export interface MigrationRule {
  type: MigrationType;
  sourceLegacyId: string;
  target: string;
  sequence: number;
  targetCount: number;
}

export interface TargetMapping {
  newUnitId: string;
  prerequisites: string[];
  migrationRule: MigrationRule;
  completionPolicy: LegacyCompletionPolicy;
}

export interface LegacyMapping {
  legacyId: string;
  targetMappings: TargetMapping[];
}

export interface NewUnitSource {
  unitId: string;
  sourceStatus: "NEW_UNIT";
  legacyIds: string[];
  legacyCompletionMigration: "NONE";
  prerequisites: string[];
}

export interface CourseValidationResult {
  valid: boolean;
  errors: string[];
  checkedUnits: number;
  checkedLegacyIds: number;
}

