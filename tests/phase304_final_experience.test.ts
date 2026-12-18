import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  PHASE301_COURSE_UNITS,
  PHASE304_CURRICULUM_VERSION,
  PHASE304_EXPERIENCE_SURFACES,
  PHASE304_PROGRESS_MIGRATION_KEY,
  PHASE32_COURSE_MANIFEST,
  validatePhase304Release,
} from "../packages/course-schema/src";

const ROOT = path.resolve(__dirname, "..");

describe("Agent 新手村 3.0.4 final desktop experience", () => {
  it("publishes a versioned release contract for every observable learning surface", () => {
    expect(PHASE304_CURRICULUM_VERSION).toBe("agent-village-3.0.4-curriculum-v1");
    expect(PHASE304_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.0.4");
    expect(validatePhase304Release()).toEqual({ valid: true, errors: [] });
    expect(PHASE304_EXPERIENCE_SURFACES.map(surface => surface.id)).toEqual([
      "first-stage", "agent-studio", "workflow-studio", "projects", "save-restore",
    ]);
    for (const surface of PHASE304_EXPERIENCE_SURFACES) {
      expect(surface.learnerAction, surface.id).toBeTruthy();
      expect(surface.evidence, surface.id).toBeTruthy();
      expect(surface.boundary, surface.id).toBeTruthy();
    }
  });

  it("keeps the existing 39-unit, eight-world course addressable after the release migration", () => {
    expect(PHASE32_COURSE_MANIFEST.courseId).toBe("agent-newbie-village-3.0.4");
    expect(PHASE32_COURSE_MANIFEST.contentVersion).toBe(PHASE304_CURRICULUM_VERSION);
    expect(PHASE301_COURSE_UNITS).toHaveLength(39);
    expect(PHASE32_COURSE_MANIFEST.worlds).toHaveLength(8);
    expect(PHASE32_COURSE_MANIFEST.units).toHaveLength(39);
  });

  it("renders the release identity and evidence panel in the desktop learner shell", () => {
    const index = fs.readFileSync(path.join(ROOT, "apps/learner/index.html"), "utf8");
    const shell = fs.readFileSync(path.join(ROOT, "apps/learner/src/phase32-shell.ts"), "utf8");
    expect(index).toContain("Agent 新手村 3.0.4 · 最终体验版");
    expect(index).toContain('content="agent-village-3.0.4"');
    expect(shell).toContain("PHASE304_PROGRESS_MIGRATION_KEY");
    expect(shell).toContain("PHASE304_EXPERIENCE_SURFACES");
    expect(shell).toContain('data-testid="experience-status"');
    expect(shell).toContain("Agent Studio");
    expect(shell).toContain("Workflow Studio");
  });
});
