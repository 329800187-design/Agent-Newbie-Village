import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PHASE4_ASSET_REGISTRY,
  PHASE4_CHARACTER_REGISTRY,
  PHASE4_FILE_METADATA,
  PHASE4_WORLD_ART_REGISTRY,
  PHASE4_WORLD_LAYOUT,
  PHASE4_WORLD_ROUTE,
  phase4BossPath,
  phase4CharacterActionPath,
  phase4TerrainPath,
} from "../packages/course-schema/src";
import { WORLD_REGISTRY } from "../packages/course-schema/src/world-registry";

const publicRoot = join(process.cwd(), "apps/learner/public");
const localPath = path => join(publicRoot, path.replace(/^\/+/, ""));

describe("Phase 4.0.1 real visual assets", () => {
  it("keeps eight distinct actions per character with real hashes", () => {
    for (const character of PHASE4_CHARACTER_REGISTRY) {
      expect(character.actions).toHaveLength(8);
      const hashes = character.actions.map(action => {
        const path = phase4CharacterActionPath(character.characterId, action.actionId);
        const file = localPath(path);
        expect(existsSync(file), path).toBe(true);
        const metadata = PHASE4_FILE_METADATA[path];
        expect(metadata?.hasAlpha, path).toBe(true);
        expect(metadata?.sha256).toBe(createHash("sha256").update(readFileSync(file)).digest("hex"));
        return metadata?.sha256;
      });
      expect(new Set(hashes).size).toBe(8);
      expect(new Set(character.actions.map(action => PHASE4_ASSET_REGISTRY.find(asset => asset.assetId === action.assetId)?.path)).size).toBe(8);
    }
  });

  it("keeps one real Boss and three real terrain components for every world", () => {
    expect(PHASE4_WORLD_ART_REGISTRY).toHaveLength(8);
    for (const world of PHASE4_WORLD_ART_REGISTRY) {
      const bossPath = phase4BossPath(world);
      expect(existsSync(localPath(bossPath)), bossPath).toBe(true);
      expect(PHASE4_FILE_METADATA[bossPath]?.hasAlpha, bossPath).toBe(true);
      expect(world.terrainSet).toHaveLength(3);
      for (const terrainId of world.terrainSet) {
        const terrainPath = phase4TerrainPath(world, terrainId);
        expect(existsSync(localPath(terrainPath)), terrainPath).toBe(true);
        expect(PHASE4_FILE_METADATA[terrainPath]?.hasAlpha, terrainPath).toBe(true);
        expect(statSync(localPath(terrainPath)).size).toBeGreaterThan(1024);
      }
    }
    expect(PHASE4_ASSET_REGISTRY.filter(asset => asset.category === "boss")).toHaveLength(8);
    expect(PHASE4_ASSET_REGISTRY.filter(asset => asset.category === "terrain")).toHaveLength(24);
  });

  it("uses actual generated metadata for every registered raster", () => {
    for (const asset of PHASE4_ASSET_REGISTRY.filter(item => item.format === "png" || item.format === "webp")) {
      const metadata = PHASE4_FILE_METADATA[asset.path];
      expect(metadata, asset.path).toBeTruthy();
      expect(asset.fileSizeBytes, asset.path).toBe(metadata.fileSizeBytes);
      expect(asset.sha256, asset.path).toBe(metadata.sha256);
      expect(asset.width, asset.path).toBe(metadata.width);
      expect(asset.height, asset.path).toBe(metadata.height);
      expect(asset.visualStatus).not.toBe("MISSING");
    }
  });

  it("defines a connected spatial route and binds all 39 course units", () => {
    expect(PHASE4_WORLD_LAYOUT).toHaveLength(8);
    expect(new Set(PHASE4_WORLD_LAYOUT.map(item => `${item.x}:${item.y}`)).size).toBe(8);
    expect(PHASE4_WORLD_ROUTE).toHaveLength(8);
    expect(PHASE4_WORLD_ROUTE).toEqual(WORLD_REGISTRY.map(world => world.worldId));
    expect(new Set(WORLD_REGISTRY.flatMap(world => world.unitIds)).size).toBe(39);
    expect(WORLD_REGISTRY.flatMap(world => world.unitIds)).toHaveLength(39);
    expect(WORLD_REGISTRY.flatMap(world => world.unitIds).every(unitId => WORLD_REGISTRY.some(world => world.unitIds.includes(unitId)))).toBe(true);
  });
});
