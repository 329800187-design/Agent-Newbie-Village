import { validateBossChallenge } from "../packages/learning-runtime/src";

const base = (worldId: string, extra: Record<string, unknown>) => ({
  challengeId: `phase5-boss-${worldId}`,
  scenario: `new-scenario-${worldId}`,
  independentInput: true,
  ...extra,
});

const fixtures: Record<string, Record<string, unknown>> = {
  "ai-camp": { task: "整理供应商反馈", steps: ["收集", "分类", "核验"], sources: ["supplier.csv"], acceptanceCriteria: ["保留来源", "标记未知"], verification: "逐条回查" },
  "black-window-village": { commands: ["pwd", "ls", "cat notes/new.md"], files: { "/workspace/notes/new.md": "ok" }, outputs: ["/workspace", "notes", "ok"], repairedPath: true, verification: "重新 cat 读回" },
  "code-forest": { code: "def total(values):\n    return sum(values)\nprint(total([4, 7]))", changedLine: 2, input: { values: [4, 7] }, output: "11", validation: "输出等于独立计算" },
  "c-language-mine": { errorType: "NameError", errorLine: 3, observation: "变量在使用前未定义", repairCode: "total = 5", retryOutput: "5", verification: "重新运行无异常" },
  "python-garden": { rows: [{ id: "a", value: "1" }, { id: "a", value: "1" }, { id: "b", value: "" }], cleanedRows: [{ id: "a", value: 1 }, { id: "b", value: 0 }], removedDuplicates: 1, nullPolicy: "空值补 0 并记录", validation: "行数和数值范围通过" },
  "runtime-workshop": { environment: { runtime: "local", dependency: "stdlib" }, observedError: "MISSING_CONFIG", repair: "补齐本地配置", rerunStatus: "completed", response: { status: 200, body: { ok: true } }, evidence: "request/response trace" },
  "agent-workshop": { config: { goal: "整理新的库存资料", tools: ["read_fixture"], permissions: ["read"] }, approved: true, trace: ["model_decision", "tool_call", "tool_result"], memory: "task scope", output: { summary: "ok" } },
  "workflow-factory": { graph: { nodes: [{ id: "start" }, { id: "input" }, { id: "branch" }, { id: "recover" }, { id: "out" }] }, trace: ["start", "input", "branch", "recover", "out"], branch: "valid -> out; invalid -> recover", recovery: "retry once then stop", validation: "artifact hash and schema" },
};

describe("Phase 5 Boss validation", () => {
  it("rejects historical input-only evidence and requires the Phase 5.1 runtime", async () => {
    for (const [worldId, extra] of Object.entries(fixtures)) {
      const first = await validateBossChallenge(worldId, base(worldId, extra), { runId: `fixed-${worldId}`, timestamp: "2026-12-17T00:00:00.000Z" });
      const second = await validateBossChallenge(worldId, base(worldId, extra), { runId: `other-${worldId}`, timestamp: "2027-01-01T00:00:00.000Z" });
      expect(first.valid).toBe(false);
      expect(first.errorCode).toBe("RUNTIME_EXECUTION_REQUIRED");
      expect(first.artifactHash).toBeUndefined();
      expect(first.semanticOutputHash).toBe(second.semanticOutputHash);
    }
  });

  it("fails closed for training-like or incomplete inputs", async () => {
    const result = await validateBossChallenge("ai-camp", { challengeId: "phase5-boss-ai-camp", scenario: "training-ai-camp", independentInput: false });
    expect(result.valid).toBe(false);
    expect(result.errorCode).toBe("RUNTIME_EXECUTION_REQUIRED");
    expect(result.artifactHash).toBeUndefined();
  });
});
