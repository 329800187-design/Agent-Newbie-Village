import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  PHASE324_PRODUCT_VERSION,
  PHASE324_PROGRESS_MIGRATION_KEY,
  PHASE324_RELEASE_VERSION,
  PHASE324_THEME_ID,
  migratePhase324Settings,
} from "../packages/course-schema/src/phase324-product";
import { createEmptySave, PROTOTYPE_SAVE_SCHEMA_VERSION } from "../packages/learning-runtime/src/save-system";
import { WARM_THEME_BASE, WARM_THEME_OVERRIDES } from "../apps/learner/src/design-tokens";

const ROOT = path.resolve(__dirname, "..");

describe("Agent 新手村 3.2.4 product governance", () => {
  it("publishes the warm theme contract and preserves reduced-motion support", () => {
    expect(PHASE324_RELEASE_VERSION).toBe("3.2.4");
    expect(PHASE324_PRODUCT_VERSION).toBe("agent-village-3.2.4-product-v1");
    expect(PHASE324_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.2.4");
    for (const token of ["--color-cream", "--color-oatmeal", "--color-ivory", "--color-terracotta", "--color-honey", "--color-sage", "--color-coffee"]) {
      expect(WARM_THEME_BASE).toContain(token);
    }
    expect(WARM_THEME_OVERRIDES).toContain(".product-nav");
    expect(WARM_THEME_BASE).toContain("prefers-reduced-motion");
  });

  it("migrates only the retired theme value and keeps unrelated settings", () => {
    const settings: Record<string, unknown> = { theme: "village-night", reducedMotion: true, custom: "keep" };
    const result = migratePhase324Settings(settings);
    expect(result.changed).toBe(true);
    expect(settings).toEqual({ theme: PHASE324_THEME_ID, reducedMotion: true, custom: "keep" });
    expect(migratePhase324Settings(settings).changed).toBe(false);
  });

  it("does not seed a test profile or progress in a new save", () => {
    const save = createEmptySave("local-profile");
    expect(save.schemaVersion).toBe(PROTOTYPE_SAVE_SCHEMA_VERSION);
    expect(save.profile).toEqual({ profileId: "local-profile", displayName: "新手学习者" });
    expect(save.courseProgress).toEqual({});
    expect(save.unitProgress).toEqual({});
    expect(save.attempts).toEqual([]);
    expect(save.settings.theme).toBe(PHASE324_THEME_ID);
  });

  it("uses an explicit production whitelist that excludes test evidence and caches", () => {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, "apps/desktop/electron-builder.phase324.json"), "utf8")) as { files: string[] };
    expect(config.files).toEqual(expect.arrayContaining(["apps/desktop/main.mjs", "apps/desktop/preload.cjs", "dist/learner/**/*", "package.json"]));
    for (const forbidden of ["tests", "TestEvidence", "reports", ".cache", ".runtime", "node_modules"]) {
      expect(config.files.some(item => item === forbidden || item === `**/${forbidden}/**`)).toBe(false);
    }
    expect(config.files).toEqual(expect.arrayContaining([`!**/tests/**`, `!**/TestEvidence/**`, `!**/reports/**`, `!**/.cache/**`, `!**/.runtime/**`, `!**/node_modules/**`]));
  });

  it("writes new runtime drafts under the 3.2.4 namespace and keeps old keys as read compatibility", () => {
    const shell = fs.readFileSync(path.join(ROOT, "apps/learner/src/phase32-shell.ts"), "utf8");
    expect(shell).toContain('repository.put("phase324-agent-config/current"');
    expect(shell).toContain('repository.put("workflow-draft/phase324"');
    expect(shell).toContain('repository.get("phase323-agent-config/current")');
    expect(shell).toContain('repository.get("workflow-draft/phase323")');
    expect(shell).toContain('repository.get("workflow-draft/phase32")');
    expect(shell).not.toContain('repository.put("workflow-draft/phase32"');
  });
});
