import { EvaluationEngine } from "../packages/learning-runtime/src/eval";
import { AgentRuntime } from "../packages/learning-runtime/src/agent-runtime";

describe("Phase 3.1 evaluation lab", () => {
  it("reports individual output, trajectory, permission and artifact checks", async () => {
    const run = await new AgentRuntime().run({}, { values: [2, 3] });
    const report = new EvaluationEngine().evaluateDetailed({
      caseId: "sum",
      expectedOutput: 5,
      requiredFields: [],
      semanticRule: output => output === 5,
      trajectory: [{ type: "tool_call", toolId: "calculate" }, { type: "tool_result", toolId: "calculate" }],
      permissionRequired: [],
      artifactNames: [],
    }, run);
    expect(report.caseId).toBe("sum");
    expect(report.checks.exactMatch).toBe(true);
    expect(report.checks.semanticRule).toBe(true);
    expect(report.checks.toolSequenceCorrectness).toBe(true);
    expect(report.failureReasons).toEqual([]);
  });

  it("pinpoints a missing field and wrong tool sequence instead of hiding them in a total score", async () => {
    const run = await new AgentRuntime().run({}, { query: "none" });
    const report = new EvaluationEngine().evaluateDetailed({
      caseId: "wrong-tool",
      expectedOutput: { count: 1 },
      requiredFields: ["count"],
      semanticRule: () => false,
      trajectory: [{ type: "tool_call", toolId: "calculate" }],
      permissionRequired: ["write_artifact"],
      artifactNames: ["missing"],
    }, run);
    expect(report.checks.requiredField).toBe(false);
    expect(report.checks.toolCallCorrectness).toBe(false);
    expect(report.checks.artifactIntegrity).toBe(false);
    expect(report.failureReasons.length).toBeGreaterThan(2);
  });

  it("validates the declared JSON schema instead of treating any non-empty output as valid", async () => {
    const run = await new AgentRuntime().run({}, { values: [2, 3] });
    const report = new EvaluationEngine().evaluateDetailed({
      caseId: "schema", expectedOutput: 5, requiredFields: [], semanticRule: output => output === 5,
      permissionRequired: [], artifactNames: [], trajectory: [],
      jsonSchema: { type: "object", required: ["value"], properties: { value: { type: "number" } } },
    }, run);
    expect(report.checks.jsonSchema).toBe(false);
    expect(report.failureReasons).toContain("jsonSchema");
  });
});
