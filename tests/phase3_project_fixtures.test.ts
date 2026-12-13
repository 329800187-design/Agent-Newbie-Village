import { TECH_REFERENCE_REGISTRY } from "../packages/course-schema/src/tech-reference-registry";
import workBriefManifest from "../apps/learner/public/projects/work-brief/manifest.json";
import pythonCleaningManifest from "../apps/learner/public/projects/python-cleaning/manifest.json";
import localAgentManifest from "../apps/learner/public/projects/local-agent/manifest.json";

const PROJECT_IDS = ["work-brief", "python-cleaning", "local-agent"] as const;
const MANIFESTS = [workBriefManifest, pythonCleaningManifest, localAgentManifest];

type ProjectManifest = {
  schemaVersion: string;
  projectId: string;
  title: string;
  lessonUnitIds: string[];
  inputData: { files: Array<{ path: string; role: string }> };
  workflow: { deterministic: boolean; offlineOnly: boolean; steps: Array<{ id: string; action: string }> };
  intentionalFailure: {
    id: string;
    trigger: string;
    expectedStatus: string;
    expectedErrorCode: string;
    visibleEvidence: string[];
  };
  repairPath: { steps: string[]; successEvidence: string[] };
  validationRule: { id: string; checks: string[]; successState: string };
  exportManifest: { schemaVersion: string; format: string; files: string[]; artifactType: string };
};

describe("Phase 3 practical project fixtures", () => {
  it("ships three deterministic offline project manifests with all learning stages", () => {
    const manifests = MANIFESTS as ProjectManifest[];
    const projectIds = manifests.map((manifest) => manifest.projectId);
    expect(projectIds).toEqual([...PROJECT_IDS]);

    for (const manifest of manifests) {
      const projectId = manifest.projectId;
      expect(manifest.schemaVersion).toBe("phase3-project-v1");
      expect(manifest.title.trim()).not.toBe("");
      expect(manifest.lessonUnitIds.length).toBeGreaterThan(0);
      expect(manifest.inputData.files.length).toBeGreaterThan(0);
      expect(manifest.workflow.deterministic).toBe(true);
      expect(manifest.workflow.steps.length).toBeGreaterThan(0);

      for (const input of manifest.inputData.files) {
        expect(input.role.trim()).not.toBe("");
        expect(input.path).not.toMatch(/^([/\\]|[A-Za-z]:)/);
        expect(input.path.split(/[\\/]/)).not.toContain("..");
      }

      expect(manifest.intentionalFailure.id).not.toBe("");
      expect(manifest.intentionalFailure.trigger).not.toBe("");
      expect(manifest.intentionalFailure.expectedStatus).toBe("FAILED");
      expect(manifest.intentionalFailure.expectedErrorCode).not.toBe("");
      expect(manifest.intentionalFailure.visibleEvidence.length).toBeGreaterThan(0);
      expect(manifest.repairPath.steps.length).toBeGreaterThan(0);
      expect(manifest.repairPath.successEvidence.length).toBeGreaterThan(0);
      expect(manifest.validationRule.id).not.toBe("");
      expect(manifest.validationRule.checks.length).toBeGreaterThan(0);
      expect(manifest.validationRule.successState).not.toBe("");
      expect(manifest.exportManifest.schemaVersion).toBe("phase3-project-export-v1");
      expect(manifest.exportManifest.format).toBe("offline-files");
      expect(manifest.exportManifest.artifactType).not.toBe("");
      expect(manifest.exportManifest.files.length).toBeGreaterThan(0);
      for (const output of manifest.exportManifest.files) {
        expect(output).not.toMatch(/^([/\\]|[A-Za-z]:)/);
        expect(output.split(/[\\/]/)).not.toContain("..");
      }
    }
  });

  it("keeps project workflows and input files local with no runtime network dependency", () => {
    for (const manifest of MANIFESTS as ProjectManifest[]) {
      expect(manifest.workflow.steps.every((step) => step.id && step.action)).toBe(true);
      expect(manifest.workflow.offlineOnly).toBe(true);
      expect(JSON.stringify(manifest)).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket)\s*\(/);
      expect(JSON.stringify(manifest)).not.toMatch(/https?:\/\//);
    }
  });

  it("binds repair evidence to the exported trace path and names the invalid-row repair", () => {
    const localAgent = localAgentManifest as ProjectManifest;
    const traceStep = localAgent.workflow.steps.find((step) => step.id === "evaluate-trace") as { input?: string } | undefined;
    expect(traceStep?.input).toBe("exports/execution_trace.json");

    const pythonCleaning = pythonCleaningManifest as ProjectManifest;
    expect(pythonCleaning.repairPath.steps.some((step) => /non[- ]numeric|reject|quarantine/i.test(step))).toBe(true);
    expect(pythonCleaning.repairPath.successEvidence.some((step) => /non[- ]numeric|reject|quarantine/i.test(step))).toBe(true);
  });

  it("records official references as metadata only and keeps the registry complete", () => {
    expect(TECH_REFERENCE_REGISTRY.length).toBeGreaterThanOrEqual(6);
    expect(new Set(TECH_REFERENCE_REGISTRY.map((entry) => entry.id)).size)
      .toBe(TECH_REFERENCE_REGISTRY.length);

    for (const entry of TECH_REFERENCE_REGISTRY) {
      expect(entry.officialUrl).toMatch(/^https:\/\//);
      expect(entry.version.trim()).not.toBe("");
      expect(entry.verifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.stableConcepts.length).toBeGreaterThan(0);
      expect(entry.license.trim()).not.toBe("");
      expect(["ACTIVE", "OPTIONAL_NOT_BUNDLED", "MAINTENANCE"]).toContain(entry.lifecycleStatus);
      expect(entry.runtimeDependency).toBe(false);
      expect(entry.officialUrl).not.toMatch(/\.(?:js|mjs)(?:[?#]|$)/);
    }
  });
});

describe("project fixture paths", () => {
  it("do not escape their project directory", () => {
    for (const manifest of MANIFESTS as ProjectManifest[]) {
      for (const item of [...manifest.inputData.files.map((file) => file.path), ...manifest.exportManifest.files]) {
        expect(item).not.toMatch(/^\.\.(?:[\\/]|$)/);
      }
    }
  });
});
