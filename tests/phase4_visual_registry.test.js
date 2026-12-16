import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PHASE4_ANIMATION_REGISTRY,
  PHASE4_ASSET_REGISTRY,
  PHASE4_CHARACTER_REGISTRY,
  PHASE4_VISUAL_SLOT_MANIFEST,
  PHASE4_WORLD_ART_REGISTRY,
  phase4WorldMapPath,
  phase4WorldPath,
} from "../packages/course-schema/src";

const publicRoot = join(process.cwd(), "apps/learner/public");

describe("Phase 4 visual contract", () => {
  it("keeps the eight worlds and two complete character action registries", () => {
    expect(PHASE4_WORLD_ART_REGISTRY).toHaveLength(8);
    expect(PHASE4_CHARACTER_REGISTRY).toHaveLength(2);
    const expectedActions = {
      peipei: ["idle", "walk", "think", "explain", "encourage", "celebrate", "confused", "pointing"],
      xiaohei: ["idle", "walk", "observe", "warning", "think", "challenge", "celebrate", "sleep"],
    };
    for (const character of PHASE4_CHARACTER_REGISTRY) {
      expect(character.actions).toHaveLength(8);
      expect(character.actions.map(action => action.actionId.replace(`${character.characterId}_`, "")).sort()).toEqual(expectedActions[character.characterId].sort());
    }
  });

  it("keeps every formal raster slot backed by a local file", () => {
    const rasterAssets = PHASE4_ASSET_REGISTRY.filter(asset => asset.format === "png" || asset.format === "webp");
    expect(rasterAssets.length).toBeGreaterThan(0);
    for (const asset of rasterAssets) {
      const file = join(publicRoot, asset.path.replace(/^\/+/, ""));
      expect(existsSync(file), asset.path).toBe(true);
      expect(statSync(file).size, asset.path).toBeGreaterThan(1024);
    }
    expect(PHASE4_VISUAL_SLOT_MANIFEST).toHaveLength(PHASE4_ASSET_REGISTRY.length);
  });

  it("keeps main world art and map backgrounds as distinct local slots", () => {
    for (const world of PHASE4_WORLD_ART_REGISTRY) {
      expect(phase4WorldPath(world)).not.toBe(phase4WorldMapPath(world));
      expect(existsSync(join(publicRoot, phase4WorldPath(world).replace(/^\/+/, "")))).toBe(true);
      expect(existsSync(join(publicRoot, phase4WorldMapPath(world).replace(/^\/+/, "")))).toBe(true);
    }
  });

  it("declares a reduced-motion strategy for every interactive animation", () => {
    expect(PHASE4_ANIMATION_REGISTRY.length).toBeGreaterThanOrEqual(3);
    for (const animation of PHASE4_ANIMATION_REGISTRY) expect(animation.reducedMotion).toBeTruthy();
  });
});
