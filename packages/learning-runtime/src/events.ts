export const LEARNING_EVENT_TYPES = [
  "LESSON_STARTED", "CONCEPT_VIEWED", "PRACTICE_STARTED", "EXECUTION_STARTED",
  "EXECUTION_COMPLETED", "EXECUTION_FAILED", "DIAGNOSIS_CREATED", "REPAIR_SUBMITTED",
  "VALIDATION_PASSED", "VALIDATION_FAILED", "ARTIFACT_CREATED", "UNIT_COMPLETED",
  "UNIT_MASTERED", "ACHIEVEMENT_UNLOCKED", "XP_AWARDED",
] as const;

export type LearningEventType = typeof LEARNING_EVENT_TYPES[number];

export interface LearningEvent {
  eventId: string;
  eventType: LearningEventType;
  timestamp: string;
  localProfileId: string;
  sessionId: string;
  unitId: string;
  lessonId?: string;
  attemptId?: string;
  payload: Record<string, unknown>;
  schemaVersion: 1;
}

export interface LearningEventState {
  eventIds: string[];
  completedUnits: string[];
  masteredUnits: string[];
  xp?: number;
}

function hashId(value: string): string {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function createLessonEvent(eventType: LearningEventType, fields: Omit<LearningEvent, "eventId" | "eventType" | "timestamp" | "schemaVersion">): LearningEvent {
  const timestamp = new Date().toISOString();
  const seed = `${eventType}|${fields.localProfileId}|${fields.sessionId}|${fields.unitId}|${fields.lessonId ?? ""}|${fields.attemptId ?? ""}|${JSON.stringify(fields.payload)}`;
  return { ...structuredClone(fields), eventId: `evt_${hashId(seed)}`, eventType, timestamp, schemaVersion: 1 };
}

export function reduceLearningEvent(state: LearningEventState, event: LearningEvent): LearningEventState {
  if (state.eventIds.includes(event.eventId)) return structuredClone(state);
  const next = structuredClone(state);
  next.eventIds.push(event.eventId);
  if (event.eventType === "UNIT_COMPLETED" && !next.completedUnits.includes(event.unitId)) next.completedUnits.push(event.unitId);
  if (event.eventType === "UNIT_MASTERED" && !next.masteredUnits.includes(event.unitId)) next.masteredUnits.push(event.unitId);
  if (event.eventType === "XP_AWARDED") next.xp = (next.xp ?? 0) + Number(event.payload.amount ?? 0);
  return next;
}
