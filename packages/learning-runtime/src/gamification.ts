import type { CourseUnit } from "../../course-schema/src/types";
import type { UnitProgress } from "./progress-store";

export interface WorldMapNode {
  worldId: string;
  title: string;
  unitId: string;
  status: UnitProgress;
  unlockCondition: string;
}

export function buildWorldMap(units: readonly CourseUnit[], progress: { states: Record<string, UnitProgress> }): WorldMapNode[] {
  return units.map(unit => ({
    worldId: `world-${unit.module.toLowerCase()}`,
    title: `世界 ${unit.module}`,
    unitId: unit.unitId,
    status: progress.states[unit.unitId] ?? "LOCKED",
    unlockCondition: unit.prerequisites.length ? `完成：${unit.prerequisites.join("、")}` : "无需前置",
  }));
}

export function getAchievementAwards(event: { eventId: string; unitId: string; kind: "UNIT_COMPLETED" | "UNIT_MASTERED" }): string[] {
  return [`${event.kind === "UNIT_COMPLETED" ? "completed" : "mastered"}:${event.unitId}`];
}
