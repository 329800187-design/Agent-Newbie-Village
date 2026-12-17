import { PHASE32_LESSON_REGISTRY } from "./phase32-lessons";
import { COURSE_UNITS } from "./registry";

/**
 * Phase 5 content metadata is deliberately separate from the existing course
 * IDs.  It lets the product explain which knowledge is stable and which
 * references may change without creating a second course registry.
 */
export const PHASE5_CONTENT_METADATA = {
  CURRICULUM_VERSION: "5.0.0",
  CONTENT_VERSION: "phase5-learning-productization-v1",
  LAST_REVIEWED_AT: "2026-12-17",
  SOURCE_REFERENCE: "Phase 3.2 lesson registry + Phase 4 visual registry",
  COMPATIBILITY_STATUS: "COMPATIBLE_WITH_PHASE3_PROTOTYPE_SAVE_V1",
} as const;

export type Phase5PracticeKind =
  | "BOUNDARY_AND_EVIDENCE"
  | "TERMINAL_AND_FILES"
  | "PROGRAM_READING_AND_EDITING"
  | "PYTHON_DATA_AND_RUNTIME"
  | "AGENT_CONFIGURATION_AND_TRACE"
  | "WORKFLOW_AND_PROTOCOL"
  | "EVALUATION_AND_DELIVERY";

export const PHASE5_REQUIRED_UNIT_FIELDS = [
  "learningGoals", "prerequisites", "why", "beginnerExplanation", "example", "demonstration",
  "guidedExercise", "commonErrors", "progressiveHints", "independentTask", "realValidation",
  "artifact", "feedback", "nextStep",
] as const;

export type Phase5RequiredUnitField = typeof PHASE5_REQUIRED_UNIT_FIELDS[number];

function practiceKind(unitId: string): Phase5PracticeKind {
  if (unitId.startsWith("m0_")) return "BOUNDARY_AND_EVIDENCE";
  if (unitId.startsWith("m1_") || unitId.startsWith("m2_")) return "TERMINAL_AND_FILES";
  if (unitId.startsWith("m3_")) return "PROGRAM_READING_AND_EDITING";
  if (unitId.startsWith("m4_")) return "AGENT_CONFIGURATION_AND_TRACE";
  if (unitId.startsWith("m5_")) return "WORKFLOW_AND_PROTOCOL";
  if (unitId.startsWith("m6_") || unitId.startsWith("m7_")) return "EVALUATION_AND_DELIVERY";
  throw new Error(`PHASE5_UNKNOWN_UNIT_PREFIX:${unitId}`);
}

function nonEmpty(value: unknown): boolean {
  return typeof value === "string" ? value.trim().length > 0 : Array.isArray(value) ? value.length > 0 : Boolean(value);
}

export interface Phase5UnitQuality {
  readonly unitId: string;
  readonly lessonId: string;
  readonly practiceKind: Phase5PracticeKind;
  readonly requiredFields: Readonly<Record<Phase5RequiredUnitField, boolean>>;
  readonly realPracticeRequired: boolean;
  readonly stableKnowledge: readonly string[];
  readonly changingReferences: readonly string[];
}

function qualityFor(unitId: string): Phase5UnitQuality {
  const lesson = PHASE32_LESSON_REGISTRY.find(item => item.unitId === unitId);
  if (!lesson) throw new Error(`PHASE5_LESSON_MISSING:${unitId}`);
  const fieldValues: Record<Phase5RequiredUnitField, unknown> = {
    learningGoals: lesson.learningGoals,
    prerequisites: lesson.prerequisites.length === 0 ? "无前置课程（入口单元）" : lesson.prerequisites,
    why: lesson.why,
    beginnerExplanation: lesson.explanation,
    example: lesson.example,
    demonstration: lesson.operation.instructions,
    guidedExercise: lesson.steps,
    commonErrors: lesson.commonErrors,
    progressiveHints: lesson.hints,
    independentTask: lesson.challenge,
    realValidation: lesson.validationRules,
    artifact: lesson.artifact,
    feedback: lesson.diagnostics,
    nextStep: lesson.nextStep,
  };
  const requiredFields = Object.fromEntries(PHASE5_REQUIRED_UNIT_FIELDS.map(field => [field, nonEmpty(fieldValues[field])])) as Record<Phase5RequiredUnitField, boolean>;
  const realPracticeRequired = unitId.startsWith("m3_") || unitId.startsWith("m4_") || unitId.startsWith("m5_") || unitId.startsWith("m6_") || unitId.startsWith("m7_");
  return {
    unitId,
    lessonId: lesson.lessonId,
    practiceKind: practiceKind(unitId),
    requiredFields,
    realPracticeRequired,
    stableKnowledge: ["evidence", "state", "permissions", "validation", "failure recovery"],
    changingReferences: ["model version", "provider parameters", "third-party tool operations"],
  };
}

export const PHASE5_UNIT_QUALITY: readonly Phase5UnitQuality[] = COURSE_UNITS.map(unit => qualityFor(unit.unitId));

export const PHASE5_STABLE_KNOWLEDGE = [
  "AI boundary and evidence strength",
  "prompt/context contracts",
  "tool calling and permission boundaries",
  "memory scope and workflow state",
  "evaluation, approval, artifacts, and recovery",
] as const;

export const PHASE5_CHANGING_REFERENCES = [
  "model versions and provider parameters",
  "IDE and terminal screenshots",
  "MCP servers, skills, and external tool catalogs",
] as const;

export function phase5UnitQuality(unitId: string): Phase5UnitQuality {
  const quality = PHASE5_UNIT_QUALITY.find(item => item.unitId === unitId);
  if (!quality) throw new Error(`PHASE5_UNIT_NOT_FOUND:${unitId}`);
  return quality;
}
