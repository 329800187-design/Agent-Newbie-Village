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
