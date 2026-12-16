import { existsSync } from "node:fs";
import { posix, win32 } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ASSET_REGISTRY,
  COURSE_UNITS,
  LEGACY_COMPLETION_POLICIES,
  MANAGED_ASSET_REGISTRY,
  PHASE32_STATUS_MATRIX,
  VECTOR_VISUAL_SLOT_MANIFEST,
  WORLD_REGISTRY,
  assetRecoverySummary,
  validateCourseSchema,
} from "../packages/course-schema/src/index.ts";
import {
  DEFAULT_FIXTURES,
  MemoryRepository,
  MockProvider,
  ProgressStore,
  PromptBuilder,
  REQUIRED_OUTPUT_FIELDS,
  hashFixtureSet,
} from "../packages/learning-runtime/src/index.ts";
import { isProductResponse, productCommandMatches } from "../tools/local-runtime.mjs";
import { resolveStaticPath } from "../tools/path-boundary.mjs";

describe("Phase 3.4.1 delivery boundaries", () => {
  it("uses path.relative semantics for POSIX and Windows paths", () => {
    const posixRoot = "/tmp/Agent 新手村/产品包";
    expect(resolveStaticPath(posixRoot, "/dist/index.html", posix).safe).toBe(true);
    expect(resolveStaticPath(posixRoot, "/%2e%2e/%2e%2e/secret.txt", posix).safe).toBe(false);
    expect(resolveStaticPath(posixRoot, "/dist/does-not-exist.js", posix).safe).toBe(true);
    expect(existsSync(resolveStaticPath(posixRoot, "/dist/does-not-exist.js", posix).candidate)).toBe(false);

    const winRoot = "C:\\Users\\learner\\Agent 新手村\\产品 包";
    expect(resolveStaticPath(winRoot, "/dist/index.html", win32).safe).toBe(true);
    expect(resolveStaticPath(winRoot, "/dist/%2e%2e/%2e%2e/Windows/System32/config", win32).safe).toBe(false);
    expect(resolveStaticPath(winRoot, "/C:/outside/secret.txt", win32).safe).toBe(false);
    expect(resolveStaticPath(winRoot, "/dist/missing.js", win32).safe).toBe(true);
  });

  it("requires the product identity, HTML 200, and marker before startup passes", () => {
    const good = { statusCode: 200, headers: { "content-type": "text/html; charset=utf-8", "x-agent-village-server": "phase34-offline" }, body: '<main data-app="agent-village-phase32"></main>' };
    expect(isProductResponse(good)).toBe(true);
    expect(isProductResponse({ ...good, statusCode: 404 })).toBe(false);
    expect(isProductResponse({ ...good, headers: { ...good.headers, "content-type": "text/plain" } })).toBe(false);
    expect(isProductResponse({ ...good, headers: { ...good.headers, "x-agent-village-server": "other-process" } })).toBe(false);
    expect(productCommandMatches("node tools/serve-dist.mjs --host 127.0.0.1 --port 4317", { port: 4317 })).toBe(true);
    expect(productCommandMatches("python -m http.server 4317", { port: 4317 })).toBe(false);
  });

  it("keeps 36 required units and three optional units independent", async () => {
    const optional = new Set(["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"]);
    expect(COURSE_UNITS).toHaveLength(39);
    expect(PHASE32_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED")).toHaveLength(36);
    expect(PHASE32_STATUS_MATRIX.filter(row => row.status === "OPTIONAL").map(row => row.unitId).sort()).toEqual([...optional].sort());
    const allUnits = new Set(COURSE_UNITS.map(unit => unit.unitId));
    for (const world of WORLD_REGISTRY) {
      expect(new Set([...world.requiredUnitIds, ...world.optionalUnitIds])).toEqual(new Set(world.unitIds));
      expect(world.requiredUnitIds.every(unitId => allUnits.has(unitId))).toBe(true);
      expect(world.optionalUnitIds.every(unitId => allUnits.has(unitId))).toBe(true);
      expect(world.requiredUnitIds.some(unitId => world.optionalUnitIds.includes(unitId))).toBe(false);
    }
    expect(WORLD_REGISTRY.reduce((count, world) => count + world.requiredUnitIds.length, 0)).toBe(36);
    expect(WORLD_REGISTRY.reduce((count, world) => count + world.optionalUnitIds.length, 0)).toBe(3);
    expect(validateCourseSchema(COURSE_UNITS, [])).toMatchObject({ valid: true });

    const order = [];
    const visit = unitId => {
      if (order.includes(unitId)) return;
      const unit = COURSE_UNITS.find(item => item.unitId === unitId);
      unit.prerequisites.forEach(visit);
      order.push(unitId);
    };
    COURSE_UNITS.forEach(unit => visit(unit.unitId));
    const required = new Set(PHASE32_STATUS_MATRIX.filter(row => row.status === "PLAYABLE_AND_VALIDATED").map(row => row.unitId));
    const store = new ProgressStore(new MemoryRepository());
    for (const unitId of order.filter(id => required.has(id))) {
      await store.recordEvent({ id: `phase341-required-${unitId}`, unitId, kind: "completion", evidence: { runId: `run-${unitId}`, taskId: `task-${unitId}`, valid: true, independent: false } });
    }
    const snapshot = await store.snapshot();
    expect([...required].every(unitId => ["COMPLETED", "MASTERED"].includes(snapshot.states[unitId]))).toBe(true);
    expect(snapshot.states.m2_c_elective).not.toBe("COMPLETED");
    expect(snapshot.achievements).not.toContain("exploration:all-optional-units");
    for (const unitId of order.filter(id => optional.has(id))) {
      await store.recordEvent({ id: `phase341-optional-${unitId}`, unitId, kind: "completion", evidence: { runId: `run-${unitId}`, taskId: `task-${unitId}`, valid: true, independent: false } });
    }
    expect((await store.snapshot()).achievements).toContain("exploration:all-optional-units");
  });

  it("classifies legacy artwork without promoting it to available final art", () => {
    const summary = assetRecoverySummary();
    expect(ASSET_REGISTRY).toBe(MANAGED_ASSET_REGISTRY);
    expect(summary.total).toBe(172);
    expect(summary.byRecoveryClass).toMatchObject({ placeholder: 108, low_res_preview: 63, recreate_after_approval: 1 });
    expect(summary.availableLegacyAssets).toBe(0);
    expect(MANAGED_ASSET_REGISTRY.every(asset => asset.visualState === "MISSING" && asset.packagedState === "NOT_PACKAGED")).toBe(true);
    expect(VECTOR_VISUAL_SLOT_MANIFEST).toHaveLength(22);
    expect(VECTOR_VISUAL_SLOT_MANIFEST.every(slot => slot.status === "VECTOR_PROTOTYPE")).toBe(true);
  });

  it("keeps MockProvider request and semantic hashes independent of run identity", async () => {
    const fixtureHash = await hashFixtureSet(DEFAULT_FIXTURES);
    const input = { goal: "整理资料", sources: DEFAULT_FIXTURES, outputSchema: [...REQUIRED_OUTPUT_FIELDS], constraints: ["标记未知项"], format: "brief" };
    const firstRequest = await PromptBuilder.build(input, fixtureHash, "mock-provider-v1");
    const secondRequest = await PromptBuilder.build({ ...input }, fixtureHash, "mock-provider-v1");
    expect(firstRequest.readablePrompt).toBe(secondRequest.readablePrompt);
    expect(firstRequest.requestHash).toBe(secondRequest.requestHash);
    const provider = new MockProvider("mock-provider-v1");
    const first = await provider.run(firstRequest.request, "run-one");
    const second = await provider.run(secondRequest.request, "run-two");
    expect(first.requestHash).toBe(second.requestHash);
    expect(first.semanticOutputHash).toBe(second.semanticOutputHash);
    expect(first.runId).not.toBe(second.runId);
    const missing = await provider.run({ ...firstRequest.request, output_schema: undefined }, "run-missing");
    expect(missing.errorCode).toBe("OUTPUT_SCHEMA_MISSING");
    expect(LEGACY_COMPLETION_POLICIES.length).toBeGreaterThan(0);
  });
});
