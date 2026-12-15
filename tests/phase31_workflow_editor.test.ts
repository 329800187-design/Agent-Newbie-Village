import { createWorkflowTemplate, deserializeWorkflow, serializeWorkflow, validateWorkflowGraph, WorkflowEditorModel } from "../packages/learning-runtime/src/workflow-editor-model";
import { WorkflowRuntime } from "../packages/learning-runtime/src/workflow";

describe("Phase 3.1 Workflow Builder", () => {
  it("validates reachable nodes, illegal edges and bounded cycles", () => {
    const template = createWorkflowTemplate("WF01");
    expect(validateWorkflowGraph(template).valid).toBe(true);
    expect(validateWorkflowGraph({ start: "missing", nodes: template.nodes }).errors).toContain("START_NODE_MISSING");
    const orphan = { ...template, nodes: [...template.nodes, { id: "orphan", type: "output" as const }] };
    expect(validateWorkflowGraph(orphan).errors).toContain("UNREACHABLE_NODE:orphan");
    const unbounded = { start: "a", nodes: [{ id: "a", type: "prompt" as const, template: "x", next: "a" }] };
    expect(validateWorkflowGraph(unbounded).errors).toContain("UNBOUNDED_CYCLE");
  });

  it("supports editable nodes, JSON round trip and all six templates", () => {
    for (const id of ["WF01", "WF02", "WF03", "WF04", "WF05", "WF06"]) {
      const template = createWorkflowTemplate(id);
      expect(validateWorkflowGraph(template).valid, id).toBe(true);
    }
    const model = new WorkflowEditorModel(createWorkflowTemplate("WF01"));
    model.addNode({ id: "extra", type: "prompt", template: "{{value}}", next: "out" });
    model.connect("out", "extra");
    expect(model.validation.errors).toContain("INVALID_EDGE:out->extra");
    model.deleteNode("extra");
    const restored = deserializeWorkflow(serializeWorkflow(model.graph));
    expect(restored).toEqual(model.graph);
  });

  it("runs an edited template through the real workflow runtime", async () => {
    const model = new WorkflowEditorModel(createWorkflowTemplate("WF02"));
    const result = await new WorkflowRuntime().run(model.graph, { values: [2, 3] });
    expect(result.status).toBe("completed");
    expect(result.trace.some(event => event.type === "tool_result")).toBe(true);
  });

  it("connects condition and loop ports without collapsing them into next", () => {
    const model = new WorkflowEditorModel({ start: "start", nodes: [
      { id: "start", type: "start", next: "condition" },
      { id: "condition", type: "condition", equals: "yes", yes: "loop", no: "out" },
      { id: "loop", type: "loop", iterations: 1, body: "prompt", next: "out" },
      { id: "prompt", type: "prompt", template: "{{value}}", next: "loop" },
      { id: "out", type: "output" },
    ] });
    model.connect("condition", "out", "no");
    model.connect("loop", "prompt", "body");
    expect(model.graph.nodes.find(node => node.id === "condition")).toMatchObject({ yes: "loop", no: "out" });
    expect(model.graph.nodes.find(node => node.id === "loop")).toMatchObject({ body: "prompt", next: "out" });
  });

  it("writes deterministic positions for the auto-layout command", () => {
    const model = new WorkflowEditorModel(createWorkflowTemplate("WF01"));
    const laidOut = model.autoLayout(2);
    const positions = Object.values(laidOut.layout ?? {});
    expect(positions).toHaveLength(4);
    expect(new Set(positions.map(position => `${position.x}:${position.y}`)).size).toBe(4);
    expect(laidOut.layout?.start).toEqual({ x: 0, y: 0 });
    expect(laidOut.layout?.read).toEqual({ x: 0, y: 150 });
  });
});
