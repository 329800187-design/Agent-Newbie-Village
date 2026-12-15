import { describe, expect, it } from "vitest";
import * as lab from "../packages/learning-runtime/src";

const registry = () => new lab.ToolRegistry({ wisp: { owner: "Sprite", count: 7 }, moss: { count: 3 } });
const read = { fixture: "wisp", fields: ["count"] };
const tools = ["read_fixture", "extract_fields", "write_artifact"];
const approval = { type: "approved", toolId: "write_artifact" } as const;

describe("deterministic Agent Lab", () => {
  it("executes six local tools with real fixture data and structured contracts", async () => {
    const r = registry();
    expect(r.list()).toHaveLength(6);
    for (const t of r.list()) expect(t).toMatchObject({ name: expect.any(String), description: expect.any(String),
      inputSchema: expect.any(Object), outputSchema: expect.any(Object), timeoutMs: expect.any(Number),
      permissionLevel: expect.any(String), retryPolicy: expect.any(Object) });
    expect(await r.execute("search_fixture", { query: "Sprite" })).toEqual(["wisp"]);
    expect(await r.execute("validate_json", { value: { n: 0 }, required: ["n"] })).toBe(true);
    expect(await r.execute("validate_json", { value: {}, required: ["n"] })).toBe(false);
    await expect(r.execute("read_fixture", { fixture: "missing" })).rejects.toThrow();
    await expect(r.execute("calculate", { values: [1, "2"] })).rejects.toThrow();
    await expect(r.execute("write_artifact", { name: "slip", value: 7 })).rejects.toThrow(/approval/i);
    expect(await r.execute("write_artifact", { name: "slip", value: 7 }, { approval })).toEqual({ name: "slip", value: 7 });
  });
  it("chooses different tools for different input and projects the actual read observation", async () => {
    const rt = new lab.AgentRuntime(registry());
    const run = await rt.run({}, read);
    expect(run).toMatchObject({ status: "completed", output: { count: 7 } });
    expect(run.trace.filter(e => e.type === "tool_result").map(e => e.toolId)).toEqual(tools.slice(0,2));
    expect(await rt.run({}, read)).toEqual(run);
    expect(await rt.run({}, { values: [5, -2] })).toMatchObject({ output: 3, trace: expect.arrayContaining([
      expect.objectContaining({ type: "tool_result", toolId: "calculate" })]) });
    expect(await rt.run({}, { query: "moss" })).toMatchObject({ output: ["moss"] });
  });
  it("checks permissions before invoking the selected tool", async () => {
    const run = await new lab.AgentRuntime(registry()).run({ allowedTools: ["read_fixture"] }, read);
    expect(run.stoppedReason).toBe("permission_denied");
    expect(run.trace.filter(e => e.type === "tool_result")).toHaveLength(1);
  });
  it("stops at the step budget without executing the next call", async () => {
    const run = await new lab.AgentRuntime(registry()).run({ maxSteps: 1 }, read);
    expect(run.stoppedReason).toBe("max_steps");
    expect(run.trace.filter(e => e.type === "tool_result")).toHaveLength(1);
  });
  it("recovers a serialized interrupted run and gates the artifact until approval", async () => {
    const rt = new lab.AgentRuntime(registry());
    const paused = await rt.run({ allowedTools: tools, interruptAfter: 1 }, { ...read, artifactName: "slip" });
    expect(paused.status).toBe("interrupted");
    const waiting = await rt.resume(JSON.parse(JSON.stringify(paused.state)), { allowedTools: tools });
    expect(waiting.status).toBe("awaiting_approval");
    expect(waiting.artifacts).toEqual([]);
    const done = await rt.resume(waiting.state, { allowedTools: tools, approval });
    expect(done.artifacts).toEqual([{ name: "slip", value: { count: 7 } }]);
    expect(done.trace.filter(e => e.type === "tool_result").map(e => e.toolId)).toEqual(tools);
    expect(done.trace.findIndex(e => e.type === "approved")).toBeGreaterThan(-1);
    expect(done.status).toBe("completed");
  });
  it("records an explicit rejection instead of silently writing an artifact", async () => {
    const rt = new lab.AgentRuntime(registry());
    const waiting = await rt.run({ allowedTools: tools }, { ...read, artifactName: "rejected.json" });
    expect(waiting.status).toBe("awaiting_approval");
    const rejected = await rt.resume(waiting.state, { rejection: { toolId: "write_artifact" } });
    expect(rejected).toMatchObject({ status: "failed", stoppedReason: "approval_rejected", artifacts: [] });
  });
  it.each([0, 1])("applies a registered tool's retry budget of %i", async maxRetries => {
    const r = new lab.ToolRegistry({}, false);
    const definition = registry().get("calculate")!;
    let attempts = 0;
    r.register({ ...definition, retryPolicy: { maxRetries }, executionHandler: () => {
      if (++attempts === 1) throw new Error("temporary fixture fault");
      return 9;
    } });
    const run = await new lab.AgentRuntime(r).run({}, { values: [9] });
    expect(attempts).toBe(1 + maxRetries);
    expect(run.status).toBe(maxRetries ? "completed" : "failed");
    expect(run.trace.filter(e => e.type === "retry")).toHaveLength(maxRetries);
  });
});

it("keeps an exhausted retry policy terminal across checkpoint recovery", async () => {
  const r = new lab.ToolRegistry({}, false);
  let attempts = 0;
  r.register({ ...registry().get("calculate")!, executionHandler: () => {
    attempts++;
    throw new Error("broken fixture");
  } });
  const rt = new lab.AgentRuntime(r);
  const failed = await rt.run({}, { values: [1] });
  expect(await rt.resume(failed.state)).toEqual(failed);
  expect(attempts).toBe(1);
});

it("identifies model decisions as SIMULATION in the observable trace", async () => {
  const run = await new lab.AgentRuntime().run({}, { values: [3] });
  expect(run.trace).toContainEqual({ type: "model_decision", toolId: "calculate", value: "SIMULATION: deterministic mock model" });
});

it("exposes metadata only through get, list and authorize", () => {
  const r = registry();
  for (const meta of [r.get("write_artifact"), ...r.list(), r.authorize("write_artifact", { approval })]) {
    expect(meta).toHaveProperty("permissionLevel");
    expect(meta).not.toHaveProperty("executionHandler");
  }
});

it("requires matching approval on direct, agent, resume and workflow write paths", async () => {
  const r = registry();
  const args = { name: "slip", value: 1 };
  const wrong = { approval: { type: "approved", toolId: "calculate" } } as const;
  await expect(r.execute("write_artifact", args, wrong)).rejects.toThrow("approval_required");
  const rt = new lab.AgentRuntime(r);
  const waiting = await rt.run(wrong, { fixture: "wisp", artifactName: "slip" });
  const resumed = await rt.resume(waiting.state, wrong);
  const directWrite: lab.WorkflowGraph = { start: "w", nodes: [
    { id: "w", type: "tool", toolId: "write_artifact", args, next: "out" }, { id: "out", type: "output" },
  ] };
  for (const result of [waiting, resumed, await new lab.WorkflowRuntime(r).run(directWrite, null, wrong)]) {
    expect(result).toMatchObject({ status: "awaiting_approval", artifacts: [] });
    expect(result.trace.some(e => e.toolId === "write_artifact" && e.type === "tool_call")).toBe(false);
  }
});

it.each([
  [{ maxSteps: 0 }, "max_steps"],
  [{ interruptAfter: 0 }, "interrupted"],
] as const)("labels the decision even when configuration %j stops execution", async (config, reason) => {
  const run = await new lab.AgentRuntime().run(config, { values: [2] });
  expect(run.stoppedReason).toBe(reason);
  expect(run.trace.map(e => e.type)).toEqual(["model_decision", "stopped"]);
  expect(run.trace[0]).toMatchObject({ toolId: "calculate", value: "SIMULATION: deterministic mock model" });
});

it("records one labeled finish decision before completion", async () => {
  const run = await new lab.AgentRuntime().run({}, { values: [2] });
  expect(run.trace.slice(-2)).toEqual([
    { type: "model_decision", value: "SIMULATION: deterministic mock model (finish)" },
    { type: "completed", value: "completed" },
  ]);
});

it.each(["agent", "workflow"])("preserves string rejection diagnostics in the %s runtime", async entry => {
  const r = new lab.ToolRegistry({}, false);
  r.register({ ...registry().get("calculate")!, executionHandler: async () => Promise.reject("fixture unavailable") });
  const run = entry === "agent" ? await new lab.AgentRuntime(r).run({}, { values: [2] }) :
    await new lab.WorkflowRuntime(r).run({ start: "c", nodes: [
      { id: "c", type: "tool", toolId: "calculate", args: { values: [2] }, next: "out" },
    ] }, null);
  expect(run.stoppedReason).toBe("fixture unavailable");
  expect(run.trace.find(e => e.type === "tool_error")?.value).toBe("fixture unavailable");
});

it("invokes a registered write method with its tool definition as receiver after approval", async () => {
  const r = new lab.ToolRegistry({}, false);
  let calls = 0;
  r.register({
    ...registry().get("write_artifact")!,
    retryPolicy: { maxRetries: 2 },
    executionHandler() {
      calls++;
      return { attemptsAllowed: this.retryPolicy.maxRetries + 1 };
    },
  });
  const args = { name: "slip", value: 7 };
  await expect(r.execute("write_artifact", args)).rejects.toThrow("approval_required");
  expect(calls).toBe(0);
  expect(await r.execute("write_artifact", args, { approval })).toEqual({ attemptsAllowed: 3 });
  expect(calls).toBe(1);
  expect(r.get("write_artifact")).not.toHaveProperty("executionHandler");
});

it("captures the original write method and its private receiver while enforcing the registered policy", async () => {
  class SlipWriter {
    #writes = 0;
    get writes() { return this.#writes; }
    executionHandler() { return { sequence: ++this.#writes }; }
  }
  const definition = Object.assign(new SlipWriter(), { ...registry().get("write_artifact")! });
  const r = new lab.ToolRegistry({}, false);
  r.register(definition);
  definition.permissionLevel = "read";
  definition.executionHandler = () => ({ sequence: 99 });

  const args = { name: "slip", value: 7 };
  await expect(r.execute("write_artifact", args)).rejects.toThrow("approval_required");
  expect(definition.writes).toBe(0);
  expect(r.get("write_artifact")?.permissionLevel).toBe("write");
  expect(r.get("write_artifact")).not.toHaveProperty("executionHandler");
  expect(await r.execute("write_artifact", args, { approval })).toEqual({ sequence: 1 });
  expect(definition.writes).toBe(1);
});
