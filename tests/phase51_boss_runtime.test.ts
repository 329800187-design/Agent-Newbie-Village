import {
  createPhase51BossChallengeInstance,
  PHASE51_BOSS_WORLD_COUNT,
  runPhase51BossChallenge,
} from "../packages/exercise-engine/src";
import { PythonRuntime } from "../packages/learning-runtime/src";

const validWorkflow = {
  graph: {
    start: "start",
    nodes: [
      { id: "start", type: "start", next: "input" },
      { id: "input", type: "input", next: "condition" },
      { id: "condition", type: "condition", equals: "offline-fixture", yes: "validate", no: "recover" },
      { id: "validate", type: "validator", required: ["value"], next: "out" },
      { id: "recover", type: "prompt", template: "{{value}}", next: "out" },
      { id: "out", type: "output" },
    ],
  },
  trace: ["start", "input", "condition", "validate", "out"],
};

describe("Phase 5.1 system-published Boss runtime", () => {
  it("publishes eight independent instances with locked runtime metadata", async () => {
    const worlds = ["ai-camp", "black-window-village", "code-forest", "c-language-mine", "python-garden", "runtime-workshop", "agent-workshop", "workflow-factory"];
    const instances = await Promise.all(worlds.map(worldId => createPhase51BossChallengeInstance(worldId)));
    expect(instances).toHaveLength(PHASE51_BOSS_WORLD_COUNT);
    expect(new Set(instances.map(item => item.challengeId)).size).toBe(8);
    expect(instances.every(item => item.challengeId.includes("phase51-boss") && item.fixtureHash.length === 64 && item.validatorId)).toBe(true);
    expect(instances.every(item => item.fixtureId.includes("phase51-fixture"))).toBe(true);
  });

  it("rejects forged identity, status, trace and output fields before execution", async () => {
    const worlds = ["ai-camp", "black-window-village", "code-forest", "c-language-mine", "python-garden", "runtime-workshop", "agent-workshop", "workflow-factory"];
    for (const worldId of worlds) {
      const instance = await createPhase51BossChallengeInstance(worldId);
      const result = await runPhase51BossChallenge(instance, {
        challengeId: instance.challengeId,
        runId: "forged-run",
        status: "COMPLETED",
        output: { success: true },
        trace: [],
      });
      expect(result.valid, worldId).toBe(false);
      expect(result.errorCode, worldId).toBe("LEARNER_PROOF_FIELDS_REJECTED");
      expect(result.artifactHash, worldId).toBeUndefined();
      expect(result.receipts, worldId).toHaveLength(0);
    }
  });

  it("uses actual runtime output for representative Bosses", async () => {
    const prompt = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("ai-camp"), {
      goal: "整理新的运营周报",
      outputSchema: ["summary", "facts", "unknowns", "next_steps"],
      constraints: ["保留来源", "标记未知项"],
      format: "brief",
    });
    expect(prompt.valid).toBe(true);
    expect(prompt.receipts[0]?.executionStatus).toBe("COMPLETED");

    const terminal = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("black-window-village"), {
      commands: ["pwd", "ls", "cat notes/weekly_updates.md"],
    });
    expect(terminal.valid).toBe(true);
    expect(terminal.receipts[0]?.traceReference).toContain("trace://");

    const python = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("code-forest"), {
      code: "result = value\nprint(result)",
      input: { value: 3 },
      files: {},
    }, { pythonRuntime: new PythonRuntime({ mode: "TRACE_SIMULATION" }) });
    expect(python.valid).toBe(true);
    expect(python.checks.find(item => item.id === "CODE_OUTPUT_CHANGES")?.passed).toBe(true);

    const agent = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("agent-workshop"), {
      config: { name: "boss-agent", role: "资料助手", goal: "提取灯笼资料", instructions: "只读本地资料", inputSchema: ["task"], outputSchema: ["result"], tools: ["read_fixture", "extract_fields", "write_artifact"], allowedTools: ["read_fixture", "extract_fields", "write_artifact"], maxSteps: 6, timeout: 1000 },
    });
    expect(agent.valid).toBe(true);
    expect(agent.checks.find(item => item.id === "AGENT_APPROVAL_TRACE")?.passed).toBe(true);

    const workflow = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("workflow-factory"), validWorkflow);
    expect(workflow.valid).toBe(true);
    expect(workflow.checks.find(item => item.id === "WORKFLOW_BRANCH_OR_RECOVERY")?.passed).toBe(true);
  });

  it("does not accept a fixed output for the three-fixture Python Boss", async () => {
    const result = await runPhase51BossChallenge(await createPhase51BossChallengeInstance("python-garden"), {
      code: "print('{\"cleaned\": [], \"summary\": {}, \"warnings\": []}')",
      input: {},
      files: {},
    }, { pythonRuntime: new PythonRuntime({ mode: "TRACE_SIMULATION" }) });
    expect(result.valid).toBe(false);
    expect(result.checks.find(item => item.id === "CSV_REFERENCE_MATCH")?.passed).toBe(false);
    expect(result.artifactHash).toBeUndefined();
  });
});
