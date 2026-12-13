import { canonicalJson } from "./canonical";
import type { LabEvent, LabResult, LabValue } from "./agent-types";

export interface EvaluationDataset {
  expectedOutput: LabValue;
  trajectory: Pick<LabEvent, "type" | "toolId" | "nodeId">[];
}

export class EvaluationEngine {
  evaluate(dataset: EvaluationDataset, run: Pick<LabResult, "output" | "status" | "trace">) {
    const outputScore = Number(run.status === "completed" && canonicalJson(run.output) === canonicalJson(dataset.expectedOutput));
    let cursor = 0;
    let matched = 0;
    for (const expected of dataset.trajectory) {
      const index = run.trace.findIndex((event, i) => i >= cursor && event.type === expected.type &&
        (expected.toolId === undefined || event.toolId === expected.toolId) &&
        (expected.nodeId === undefined || event.nodeId === expected.nodeId));
      if (index >= 0) {
        matched++;
        cursor = index + 1;
      }
    }
    const trajectoryScore = dataset.trajectory.length ? matched / dataset.trajectory.length : 1;
    const score = dataset.trajectory.length ? (outputScore + trajectoryScore) / 2 : outputScore;
    return { outputScore, trajectoryScore, score };
  }
}
