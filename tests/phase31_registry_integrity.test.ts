import { assetRecoverySummary, COURSE_UNITS, MANAGED_ASSET_REGISTRY, TECH_REFERENCE_REGISTRY } from "../packages/course-schema/src";

describe("Phase 3.1 registries", () => {
  it("keeps the course and asset registries machine-readable", () => {
    expect(COURSE_UNITS).toHaveLength(39);
    expect(MANAGED_ASSET_REGISTRY.length).toBeGreaterThan(0);
    for (const asset of MANAGED_ASSET_REGISTRY) {
      expect(asset.assetId).toBeTruthy();
      expect(asset.path).toMatch(/\.png$/);
      expect(asset.category).toBeTruthy();
      expect(asset.format).toBe("png");
      expect(asset.source).toBe("LEGACY_ASSET_MANIFEST");
      expect(asset.license).toBe("UNVERIFIED");
    }
    expect(assetRecoverySummary().status).toBe("NOT_RUN");
  });

  it("keeps technology references metadata-only and compatible with Phase 3", () => {
    const required = ["prompt-engineering", "python", "http-api", "rag", "memory", "tool-calling", "agent-runtime", "workflow", "mcp", "skill", "harness", "guardrails", "checkpoint-resume", "observability", "evals", "deployment-security"];
    const ids = new Set(TECH_REFERENCE_REGISTRY.map(entry => entry.id));
    for (const id of required) expect(ids.has(id), id).toBe(true);
    for (const entry of TECH_REFERENCE_REGISTRY) {
      expect(entry.officialUrl).toMatch(/^https:\/\//);
      expect(entry.officialDocumentation).toMatch(/^https:\/\//);
      expect(entry.verifiedDate).toBe(entry.verifiedAt);
      expect(entry.stableConcepts.length).toBeGreaterThan(0);
      expect(entry.relatedUnits.length).toBeGreaterThan(0);
      expect(entry.runtimeDependency).toBe(false);
    }
  });
});
