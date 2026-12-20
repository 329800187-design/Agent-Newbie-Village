import { describe, expect, it } from "vitest";
import { AgentRuntime, MemoryRepository, ToolRegistry, WorkflowRuntime, type LabValue } from "../packages/learning-runtime/src";
import { createWorkflowTemplate } from "../packages/learning-runtime/src/workflow-editor-model";
import { PHASE323_AGENT_SCENARIOS, PHASE323_WORKFLOW_SCENARIOS, phase323AgentScenario } from "../packages/course-schema/src";

describe("Agent 新手村 3.2.3 local scenario execution", () => {
  it("runs all three Agent scenarios through the deterministic runtime", async () => {
    for (const scenario of PHASE323_AGENT_SCENARIOS) {
      const config = phase323AgentScenario(scenario.id).config;
      const firstRun = await new AgentRuntime(new ToolRegistry()).run({
        name: config.name,
        role: config.role,
        goal: config.goal,
        instructions: config.instructions,
        tools: [...config.tools],
        allowedTools: [...config.tools],
        memoryScope: config.memory,
        maxSteps: config.maxSteps,
        outputSchema: config.outputSchema.split(","),
      }, scenario.input);
      const run = firstRun.status === "awaiting_approval"
        ? await new AgentRuntime(new ToolRegistry()).resume(firstRun.state, { approval: { type: "approved", toolId: "write_artifact" } })
        : firstRun;
      expect(run.status, scenario.id).toBe("completed");
      expect(run.trace.some(event => event.type === "tool_call"), scenario.id).toBe(true);
      expect(run.trace.some(event => event.type === "tool_result"), scenario.id).toBe(true);
      expect(run.artifacts.some(artifact => artifact.name === scenario.input.artifactName), scenario.id).toBe(true);
    }
  });

  it("executes three Workflow scenarios and changes output when input changes", async () => {
    const repository = new MemoryRepository();
    const runtime = new WorkflowRuntime(new ToolRegistry(), repository);
    const outputs: unknown[] = [];
    for (const scenario of PHASE323_WORKFLOW_SCENARIOS) {
      const first = await runtime.runDurable(`phase323-${scenario.id}`, createWorkflowTemplate(scenario.templateId), scenario.input as unknown as LabValue);
      expect(first.status, scenario.id).toBe("completed");
      expect(first.trace.length, scenario.id).toBeGreaterThan(1);
      outputs.push(first.output);
    }
    const data = PHASE323_WORKFLOW_SCENARIOS.find(item => item.id === "data-check")!;
    const first = await runtime.run(createWorkflowTemplate(data.templateId), data.input as unknown as LabValue);
    const changedGraph = createWorkflowTemplate(data.templateId);
    const changedSum = changedGraph.nodes.find(node => node.id === "sum");
    if (!changedSum || changedSum.type !== "tool") throw new Error("DATA_CHECK_SUM_NODE_MISSING");
    changedSum.args.values = [10, 20];
    const second = await runtime.run(changedGraph, data.input as unknown as LabValue);
    expect(JSON.stringify(first.output)).not.toBe(JSON.stringify(second.output));
    expect(JSON.stringify(outputs)).toContain("lantern");
  });
});
