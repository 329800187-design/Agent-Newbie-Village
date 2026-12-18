import { describe, expect, it } from "vitest";
import {
  PHASE301_COURSE_UNITS,
  PHASE303_AI_COMPETENCIES,
  PHASE303_CURRICULUM_VERSION,
  PHASE303_FIRST_STAGE_FLOW,
  PHASE303_UNIT_DEPTH,
  validatePhase303Curriculum,
} from "../packages/course-schema/src";
import { runLocalRetrievalLab } from "../packages/learning-runtime/src";

describe("Agent 新手村 3.0.3 AI curriculum depth", () => {
  it("covers all 39 Units with six observable quality dimensions", () => {
    expect(validatePhase303Curriculum()).toEqual({ valid: true, errors: [] });
    expect(PHASE303_CURRICULUM_VERSION).toBe("agent-village-3.0.3-curriculum-v1");
    expect(PHASE303_UNIT_DEPTH).toHaveLength(39);
    expect(new Set(PHASE303_UNIT_DEPTH.map(item => item.unitId))).toEqual(new Set(PHASE301_COURSE_UNITS.map(item => item.unitId)));
    for (const contract of PHASE303_UNIT_DEPTH) {
      expect(Object.keys(contract.dimensions), contract.unitId).toHaveLength(6);
      expect(contract.qualityScore, contract.unitId).toBeGreaterThanOrEqual(1);
      expect(contract.qualityScore, contract.unitId).toBeLessThanOrEqual(5);
      expect(contract.learnerModes, contract.unitId).toEqual(["GUIDED", "ASSISTED", "INDEPENDENT"]);
    }
  });

  it("classifies the requested modern AI competencies with practice and boundaries", () => {
    expect(PHASE303_AI_COMPETENCIES).toHaveLength(18);
    expect(PHASE303_AI_COMPETENCIES.map(item => item.id)).toEqual(expect.arrayContaining([
      "model-basics-selection", "api-model-call", "structured-json", "function-tool-calling", "context-window",
      "embedding-vector", "rag-retrieval", "agent-loop-planning", "multi-tool-planning", "workflow-orchestration",
      "memory-long-term", "mcp", "skills", "harness-engineering", "evals", "agent-security-permissions",
      "observability-recovery", "deployment-maintenance",
    ]));
    for (const item of PHASE303_AI_COMPETENCIES) {
      expect(item.plainLanguage, item.id).toContain("。");
      expect(item.practice, item.id).toBeTruthy();
      expect(item.artifact, item.id).toBeTruthy();
      expect(item.boundary, item.id).toBeTruthy();
      expect(item.unitIds.length, item.id).toBeGreaterThan(0);
    }
  });

  it("publishes a twelve-step zero-base route with real runtime destinations", () => {
    expect(PHASE303_FIRST_STAGE_FLOW).toHaveLength(12);
    expect(PHASE303_FIRST_STAGE_FLOW.filter(step => step.route)).toHaveLength(11);
    expect(PHASE303_FIRST_STAGE_FLOW.every(step => step.oneAction && step.expectedResult && step.nextStep)).toBe(true);
    expect(PHASE303_FIRST_STAGE_FLOW.map(step => step.id)).toEqual([
      "meet-guides", "ai-boundary", "agent-boundary", "first-operation", "file-program", "create-program",
      "run-program", "make-error", "diagnose-error", "repair-rerun", "first-artifact", "save-restore",
    ]);
  });

  it("runs the local retrieval teaching runtime and records source-aware evidence", async () => {
    const result = await runLocalRetrievalLab("如何修复 Python 错误", [
      { id: "repair", title: "Python 错误修复", text: "查看 stderr，最小修改后重新运行。", source: "lesson:m3_debug", confirmed: true },
      { id: "other", title: "作品备份", text: "保存 Hash 并恢复作品。", source: "lesson:m1_artifact", confirmed: false },
    ]);
    expect(result.status).toBe("COMPLETED");
    expect(result.embedding.dimensions).toBeGreaterThan(0);
    expect(result.hits[0]?.id).toBe("repair");
    expect(result.trace.map(item => item.step)).toEqual(["query_tokenized", "vector_similarity", "context_assembled"]);
    expect(result.artifactHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
