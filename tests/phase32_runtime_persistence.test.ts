import { describe, expect, it } from "vitest";
import {
  HarnessRuntime,
  ArtifactStore,
  MemoryRepository,
  ToolRegistry,
  WorkflowRuntime,
  type WorkflowGraph,
  type WorkflowNode,
} from "../packages/learning-runtime/src";

function writeNode(id: string, next: string): WorkflowNode {
  return { id, type: "tool", toolId: "write_artifact", args: { name: id, value: { $ref: "value" } }, next };
}

describe("Phase 3.2 durable checkpoints", () => {
  it("stores real artifact files, their contents, and a verifiable manifest", async () => {
    const repository = new MemoryRepository();
    const store = new ArtifactStore(repository);
    const manifest = await store.collectFiles("project/work-brief/hash-1", {
      "brief.md": "# Brief\n",
      "trace.json": '{"status":"ok"}',
    });
    expect(manifest.bundleHash).toMatch(/^[a-f0-9]{64}$/);
    expect(await store.listFiles("project/work-brief/hash-1")).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: "brief.md", content: "# Brief\n", sha256: expect.stringMatching(/^[a-f0-9]{64}$/) }),
      expect.objectContaining({ path: "trace.json", content: '{"status":"ok"}' }),
    ]));
    expect(await store.getManifest("project/work-brief/hash-1")).toMatchObject({ bundleHash: manifest.bundleHash, fileHashes: manifest.fileHashes });
  });

  it("resumes a Harness checkpoint from the repository without passing an in-memory object", async () => {
    const repository = new MemoryRepository();
    const plan = [
      { stepId: "load", run: async (input: number) => input + 1 },
      { stepId: "verify", run: async (input: number) => input * 2 },
      { stepId: "finish", run: async (input: number) => input + 3 },
    ];
    const paused = await new HarnessRuntime(repository).run("refresh-harness", plan, 1, { interruptAfter: 1 });
    expect(paused.status).toBe("interrupted");
    expect(await new HarnessRuntime(repository).loadCheckpoint("refresh-harness")).toMatchObject({ nextIndex: 1 });

    const resumed = await new HarnessRuntime(repository).resume("refresh-harness", plan);
    expect(resumed).toMatchObject({ status: "completed", output: 7 });
    expect(resumed.trace.map(event => event.stepId)).toEqual(["load", "verify", "finish"]);
    expect(await repository.get("checkpoint/refresh-harness")).toBeUndefined();
  });

  it("persists a Workflow approval checkpoint and resumes in a fresh runtime", async () => {
    const repository = new MemoryRepository();
    const calls: string[] = [];
    const registry = new ToolRegistry({}, false);
    registry.register({
      ...new ToolRegistry().get("write_artifact")!,
      executionHandler({ name, value }) {
        calls.push(String(name));
        return { name, value };
      },
    });
    const graph: WorkflowGraph = { start: "a", nodes: [
      { id: "a", type: "approval", toolId: "write_artifact", next: "first" },
      writeNode("first", "b"),
      { id: "b", type: "approval", toolId: "write_artifact", next: "second" },
      writeNode("second", "out"),
      { id: "out", type: "output" },
    ] };
    const a = { type: "approved" as const, toolId: "write_artifact", gateId: "a", occurrence: 1 };
    const b = { type: "approved" as const, toolId: "write_artifact", gateId: "b", occurrence: 1 };
    const first = await new WorkflowRuntime(registry, repository).runDurable("refresh-workflow", graph, 7, {
      allowedTools: ["write_artifact"],
      approvals: [a],
    });
    expect(first.status).toBe("awaiting_approval");
    expect(calls).toEqual(["first"]);
    expect(await repository.get("workflow-checkpoint/refresh-workflow")).toMatchObject({
      runId: "refresh-workflow",
      checkpoint: { gateId: "b", occurrence: 1 },
    });

    const second = await new WorkflowRuntime(registry, repository).resumeDurable("refresh-workflow", { approvals: [b] });
    expect(second.status).toBe("completed");
    expect(calls).toEqual(["first", "second"]);
    expect(second.trace.filter(event => event.type === "tool_call").map(event => event.nodeId)).toEqual(["first", "second"]);
    expect(await repository.get("workflow-checkpoint/refresh-workflow")).toBeUndefined();
  });
});
