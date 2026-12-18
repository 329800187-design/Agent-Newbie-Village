import { COURSE_UNITS } from "../../course-schema/src/registry";
import type { CourseUnit } from "../../course-schema/src/types";
import { canonicalJson } from "./canonical";
import type { LabValue } from "./agent-types";
import type { PrototypeRepository, PrototypeTransaction } from "./indexeddb-storage";
import { GraduationValidator, type GraduationCandidate, type GraduationEvidence } from "./graduation-validator";

export type UnitProgress = "LOCKED" | "AVAILABLE" | "IN_PROGRESS" | "FAILED" | "COMPLETED" | "MASTERED";
// runId identifies a validator invocation; taskId identifies the exercise across retries.
export type ProgressEvidence = { runId: string; taskId: string; valid: boolean; independent: boolean; challengeId?: string; candidateHash?: string; trainingHash?: string; artifactRunId?: string };
export type ProgressEvent = { id: string; unitId: string } & (
  { kind: "start" } |
  { kind: "failure" | "completion" | "mastery"; evidence: ProgressEvidence } |
  { kind: "graduation"; evidence: ProgressEvidence & { graduation: GraduationEvidence; candidate?: GraduationCandidate; verificationId?: string } }
);
type Unit = Pick<CourseUnit, "unitId" | "prerequisites">;
function completed(state?: UnitProgress) { return state === "COMPLETED" || state === "MASTERED"; }
function identifier(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }

class Projection {
  readonly states: Record<string, UnitProgress> = Object.create(null);
  readonly achievements = new Set<string>();
  private readonly passes = new Map<string, ProgressEvidence[]>();
  xp = 0;
  constructor(private readonly course: readonly Unit[], private readonly historicalEventIds = new Set<string>()) {
    for (const unit of course) this.states[unit.unitId] = unit.prerequisites.length ? "LOCKED" : "AVAILABLE";
  }

  apply(event: ProgressEvent) {
    const { id, unitId, kind } = event;
    const state = this.states[unitId];
    const isHistorical = this.historicalEventIds.has(id);
    if (!identifier(id) || !identifier(unitId) || !state || (state === "LOCKED" && !isHistorical)) throw Error("UNIT_UNAVAILABLE");
    if (kind === "start") {
      if (!completed(state)) this.states[unitId] = "IN_PROGRESS";
      return;
    }
    const evidence = event.evidence;
    if (!identifier(evidence?.runId) || !identifier(evidence?.taskId) || typeof evidence.independent !== "boolean" ||
        evidence.valid !== (kind !== "failure")) throw Error("INVALID_EVIDENCE");
    const passes = this.passes.get(unitId) ?? [];
    switch (kind) {
      case "failure":
        if (!completed(state)) this.states[unitId] = "FAILED";
        break;
      case "completion":
        passes.push(evidence);
        this.passes.set(unitId, passes);
        if (completed(state)) break;
        this.states[unitId] = "COMPLETED";
        this.xp += 10;
        this.achievements.add("completed:" + unitId);
        const optionalUnits = this.course.filter(unit => (COURSE_UNITS.find(candidate => candidate.unitId === unit.unitId)?.elective ?? false));
        if (optionalUnits.length > 0 && optionalUnits.every(unit => completed(this.states[unit.unitId]))) {
          this.achievements.add("exploration:all-optional-units");
        }
        for (const unit of this.course) {
          if (this.states[unit.unitId] === "LOCKED" && unit.prerequisites.every(id => completed(this.states[id])))
            this.states[unit.unitId] = "AVAILABLE";
        }
        break;
      case "mastery":
        if (!passes.length || !evidence.independent ||
            passes.some(pass => pass.runId === evidence.runId || pass.taskId === evidence.taskId))
          throw Error("INDEPENDENT_EVIDENCE_REQUIRED");
        this.states[unitId] = "MASTERED";
        this.achievements.add("mastered:" + unitId);
        break;
      case "graduation": {
        if (!completed(state) || !evidence.independent) throw Error("GRADUATION_UNIT_NOT_COMPLETE");
        const graduationEvidence = event.evidence as ProgressEvidence & { graduation: GraduationEvidence; candidate?: GraduationCandidate; verificationId?: string };
        if (graduationEvidence.candidate && !identifier(graduationEvidence.verificationId)) throw Error("GRADUATION_VERIFICATION_REQUIRED");
        const graduation = graduationEvidence.graduation;
        const result = new GraduationValidator().validate(graduation);
        if (!result.valid) throw Error(`GRADUATION_NOT_READY:${result.failures.join(",")}`);
        if (!this.achievements.has("graduation:phase32")) {
          this.achievements.add("graduation:phase32");
          this.xp += 100;
        }
        break;
      }
      default: throw Error("UNKNOWN_PROGRESS_EVENT");
    }
  }
}

export class ProgressStore {
  constructor(private readonly repository: PrototypeRepository, private readonly course: readonly Unit[] = COURSE_UNITS) {}

  private project(tx: PrototypeTransaction) {
    const migrations = [
      tx.get("course-migration/agent-village-3.0.1"),
      tx.get("course-migration/agent-village-3.0.2"),
      tx.get("course-migration/agent-village-3.0.3"),
      tx.get("course-migration/agent-village-3.0.4"),
    ];
    const historicalEventIds = new Set(
      migrations.flatMap(migration => isRecord(migration) && Array.isArray(migration.historicalEventIds)
        ? migration.historicalEventIds.filter(identifier)
        : []),
    );
    const projection = new Projection(this.course, historicalEventIds);
    for (const [key, value] of tx.entries("event/")) {
      const event = value as ProgressEvent;
      if (key !== "event/" + event.id) throw Error("INVALID_EVENT_ID");
      projection.apply(event);
    }
    return projection;
  }
  snapshot() {
    return this.repository.transaction(tx => {
      const { states, xp, achievements } = this.project(tx);
      return { states, xp, achievements: [...achievements] };
    });
  }
  async recordEvent(event: ProgressEvent) {
    let verifiedEvent = event;
    if (event.kind === "graduation" && event.evidence.candidate) {
      const basic = new GraduationValidator().validate(event.evidence.graduation);
      if (!basic.valid) throw Error(`GRADUATION_NOT_READY:${basic.failures.join(",")}`);
      const result = await new GraduationValidator().validateCandidate(event.evidence.candidate, this.repository);
      if (!result.valid || !result.verificationId) throw Error(`GRADUATION_CANDIDATE_INVALID:${result.failures.join(",")}`);
      verifiedEvent = { ...event, evidence: { ...event.evidence, verificationId: result.verificationId } };
    }
    return this.repository.transaction(tx => {
      const key = "event/" + verifiedEvent.id;
      const existing = tx.get(key);
      if (existing !== undefined) {
        if (canonicalJson(existing) !== canonicalJson(verifiedEvent)) throw Error("EVENT_ID_CONFLICT");
        return false;
      }
      this.project(tx).apply(verifiedEvent);
      tx.put(key, verifiedEvent as LabValue);
      return true;
    });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
