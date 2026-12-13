import { expect, it } from "vitest";
import * as lab from "../packages/learning-runtime/src";

const graph: lab.WorkflowGraph = { start: "s", nodes: [
  { id: "s", type: "start", next: "in" },
  { id: "in", type: "input", next: "check" },
  { id: "check", type: "condition", equals: "glow", yes: "repeat", no: "sum" },
  { id: "sum", type: "tool", toolId: "calculate", args: { values: [2,4] }, next: "out" },
  { id: "repeat", type: "loop", iterations: 2, body: "say", next: "gate" },
  { id: "say", type: "prompt", template: "{{value}}!", next: "repeat" },
  { id: "gate", type: "approval", toolId: "write_artifact", next: "save" },
  { id: "save", type: "tool", toolId: "write_artifact", args: { name: "note", value: { $ref: "value" } }, next: "valid" },
  { id: "valid", type: "validator", required: ["name","value"], next: "out" },
  { id: "out", type: "output" }
] };
it("follows the chosen branch, carrying the loop result through an approved write and validator", async () => {
  const wf = new lab.WorkflowRuntime();
  expect(await wf.run(graph, "other")).toMatchObject({ status: "completed", output: 6 });
  expect(await wf.run(graph, "glow")).toMatchObject({ status: "awaiting_approval", artifacts: [] });
  const run = await wf.run(graph, "glow", { allowedTools: ["write_artifact"], approval: { type: "approved", toolId: "write_artifact" } });
  expect(run).toMatchObject({ status: "completed", output: { name: "note", value: "glow!!" } });
  expect(run.trace.filter(e => e.type === "node").map(e => e.nodeId)).toEqual([
    "s","in","check","repeat","say","repeat","say","repeat","gate","save","valid","out"
  ]);
});
it("fails closed for a failed validator, dangling edge or unbounded graph cycle", async () => {
  const wf = new lab.WorkflowRuntime();
  expect((await wf.run({ start: "v", nodes: [{ id: "v", type: "validator", required: ["id"], next: "o" }] }, {})).stoppedReason).toBe("validation_failed");
  expect((await wf.run({ start: "v", nodes: [] }, {})).status).toBe("failed");
  expect((await wf.run({ start: "s", nodes: [{ id: "s", type: "start", next: "s" }] }, {}, { maxSteps: 3 })).stoppedReason).toBe("max_steps");
});
it("scores output and ordered observable events separately, including absent and out-of-order events", async () => {
  const run = await new lab.AgentRuntime().run({}, { values: [2,4] });
  const engine = new lab.EvaluationEngine();
  const result = { type: "tool_result", toolId: "calculate" } as const;
  const call = { type: "tool_call", toolId: "calculate" } as const;
  expect(engine.evaluate({ expectedOutput: 6, trajectory: [call, result] }, run)).toMatchObject({ outputScore: 1, trajectoryScore: 1, score: 1 });
  expect(engine.evaluate({ expectedOutput: 9, trajectory: [result, call] }, run)).toMatchObject({ outputScore: 0, trajectoryScore: 0.5 });
  expect(engine.evaluate({ expectedOutput: 6, trajectory: [call] }, { ...run, trace: [] })).toMatchObject({ outputScore: 1, trajectoryScore: 0, score: 0.5 });
});

const writeApproval = { type: "approved", toolId: "write_artifact" } as const;
function writeNode(id: string, next: string): lab.WorkflowNode {
  return { id, type: "tool", toolId: "write_artifact", args: { name: id, value: { $ref: "value" } }, next };
}

it("retains a grant across calculate and consumes it on exactly one write", async () => {
  const run = await new lab.WorkflowRuntime().run({ start: "gate", nodes: [
    { id: "gate", type: "approval", toolId: "write_artifact", next: "sum" },
    { id: "sum", type: "tool", toolId: "calculate", args: { values: [5,2] }, next: "first" },
    writeNode("first", "second"), writeNode("second", "out"), { id: "out", type: "output" },
  ] }, null, { approval: writeApproval });
  expect(run.trace.filter(e => e.type === "tool_result").map(e => e.nodeId)).toEqual(["sum", "first"]);
  expect(run).toMatchObject({ status: "awaiting_approval", artifacts: [{ name: "first", value: 7 }] });
});

it("runs two separately approved gates and performs each write once", async () => {
  const wf = new lab.WorkflowRuntime();
  const twoGates: lab.WorkflowGraph = { start: "a", nodes: [
    { id: "a", type: "approval", toolId: "write_artifact", next: "first" }, writeNode("first", "b"),
    { id: "b", type: "approval", toolId: "write_artifact", next: "second" }, writeNode("second", "out"),
    { id: "out", type: "output" },
  ] };
  const a = { ...writeApproval, gateId: "a", occurrence: 1 };
  const b = { ...writeApproval, gateId: "b", occurrence: 1 };
  const run = await wf.run(twoGates, 1, { approvals: [b, a] });
  expect(run.status).toBe("completed");
  expect(run.artifacts.map(x => x.name)).toEqual(["first","second"]);
  expect(run.trace.filter(e => e.type === "tool_call").map(e => e.nodeId)).toEqual(["first","second"]);
  expect(await wf.run(twoGates, 1, { approvals: [a, a] })).toMatchObject({
    status: "awaiting_approval", artifacts: [{ name: "first", value: 1 }],
  });
});

it("requires a separate occurrence grant on each visit to the same loop gate", async () => {
  const repeated: lab.WorkflowGraph = { start: "loop", nodes: [
    { id: "loop", type: "loop", iterations: 2, body: "gate", next: "out" },
    { id: "gate", type: "approval", toolId: "write_artifact", next: "save" },
    writeNode("save", "loop"), { id: "out", type: "output" },
  ] };
  const grant = { ...writeApproval, gateId: "gate", occurrence: 1 };
  const wf = new lab.WorkflowRuntime();
  const waiting = await wf.run(repeated, 1, { approvals: [grant, grant] });
  expect(waiting.artifacts).toHaveLength(1);
  expect(waiting.status).toBe("awaiting_approval");
  const done = await wf.run(repeated, 1, { approvals: [grant, { ...grant, occurrence: 2 }] });
  expect(done.status).toBe("completed");
  expect(done.artifacts).toHaveLength(2);
});

it("resumes at gate B without replaying the first write handler", async () => {
  const calls: string[] = [];
  const registry = new lab.ToolRegistry({}, false);
  registry.register({
    ...new lab.ToolRegistry().get("write_artifact")!,
    executionHandler({ name, value }) {
      calls.push(String(name));
      return { name, value };
    },
  });
  const wf = new lab.WorkflowRuntime(registry);
  const gates: lab.WorkflowGraph = { start: "a", nodes: [
    { id: "a", type: "approval", toolId: "write_artifact", next: "first" }, writeNode("first", "b"),
    { id: "b", type: "approval", toolId: "write_artifact", next: "second" }, writeNode("second", "out"),
    { id: "out", type: "output" },
  ] };
  const a = { ...writeApproval, gateId: "a", occurrence: 1 };
  const b = { ...writeApproval, gateId: "b", occurrence: 1 };
  const paused = await wf.run(gates, 7, { approvals: [a], maxSteps: 5 });
  expect(calls).toEqual(["first"]);
  expect(paused.checkpoint).toMatchObject({ gateId: "b", occurrence: 1 });
  const waiting = await wf.resume(paused.checkpoint!, { approvals: [a] });
  expect(waiting.status).toBe("awaiting_approval");
  const completed = wf.resume(waiting.checkpoint!, { approvals: [b] });
  await expect(wf.resume(waiting.checkpoint!, { approvals: [b] })).rejects.toThrow("invalid_checkpoint");
  const done = await completed;
  expect(done.status).toBe("completed");
  expect(calls).toEqual(["first", "second"]);
  expect(done.artifacts).toEqual([{ name: "first", value: 7 }, { name: "second", value: { name: "first", value: 7 } }]);
  expect(done.trace.filter(e => e.type === "node").map(e => e.nodeId)).toEqual(["a", "first", "b", "second", "out"]);
  expect(paused.artifacts).toHaveLength(1);
});
