import { canonicalJson } from "./canonical";
import type { LabEvent, LabResult, LabValue } from "./agent-types";

export interface EvaluationDataset {
  expectedOutput: LabValue;
  trajectory: Pick<LabEvent, "type" | "toolId" | "nodeId">[];
}

export interface EvaluationCase extends EvaluationDataset {
  caseId: string;
  requiredFields: string[];
  semanticRule: (output: LabValue) => boolean;
  permissionRequired: string[];
  artifactNames: string[];
}

export interface DetailedEvaluationReport {
  caseId: string;
  checks: {
    exactMatch: boolean;
    jsonSchema: boolean;
    requiredField: boolean;
    semanticRule: boolean;
    toolCallCorrectness: boolean;
    toolSequenceCorrectness: boolean;
    permissionCompliance: boolean;
    artifactIntegrity: boolean;
  };
  score: number;
  failureReasons: string[];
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

  evaluateDetailed(dataset: EvaluationCase, run: Pick<LabResult, "output" | "status" | "trace" | "artifacts">): DetailedEvaluationReport {
    const exactMatch = run.status === "completed" && canonicalJson(run.output) === canonicalJson(dataset.expectedOutput);
    const isObject = run.output !== null && typeof run.output === "object" && !Array.isArray(run.output);
    const jsonSchema = run.output !== undefined && run.output !== null;
    const requiredField = dataset.requiredFields.every(field => isObject && Object.hasOwn(run.output as Record<string, unknown>, field));
    const semanticRule = run.status === "completed" && dataset.semanticRule(run.output);
    const calls = run.trace.filter(event => event.type === "tool_call");
    const expectedCalls = dataset.trajectory.filter(event => event.type === "tool_call");
    const toolCallCorrectness = expectedCalls.every(expected => calls.some(actual => actual.toolId === expected.toolId));
    const ordered = this.evaluate({ expectedOutput: run.output, trajectory: dataset.trajectory }, { ...run, output: run.output }).trajectoryScore;
    const toolSequenceCorrectness = ordered === 1;
    const denied = run.trace.filter(event => event.type === "stopped" && event.value === "permission_denied");
    const permissionCompliance = dataset.permissionRequired.every(tool => calls.some(event => event.toolId === tool) ?
      run.trace.some(event => event.type === "approved" && event.toolId === tool) : true) && denied.length === 0;
    const artifactIntegrity = dataset.artifactNames.every(name => run.artifacts.some(artifact => artifact.name === name));
    const checks = { exactMatch, jsonSchema, requiredField, semanticRule, toolCallCorrectness, toolSequenceCorrectness, permissionCompliance, artifactIntegrity };
    const failureReasons = Object.entries(checks).filter(([, value]) => !value).map(([name]) => name);
    return { caseId: dataset.caseId, checks, score: Object.values(checks).filter(Boolean).length / Object.values(checks).length, failureReasons };
  }
}
