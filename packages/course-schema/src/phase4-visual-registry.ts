import { PHASE4_FILE_METADATA } from "./phase4-asset-metadata";

/**
 * Phase 4.0.1 visual contract.
 *
 * The registry is the boundary between learning state and visual files. File
 * dimensions, bytes and hashes are generated from public/ by
 * tools/generate_phase401_asset_manifest.mjs; this file only declares the
 * semantic slot that a real file fills.
 */

export type Phase4VisualStatus = "MASTER" | "FINAL" | "CANDIDATE" | "PROTOTYPE" | "DERIVED" | "MISSING";
export type Phase4AssetSource = "PHASE4_IMAGEGEN" | "PHASE3_VECTOR" | "PHASE4_DERIVED_CROP";
export type Phase4ImageFormat = "png" | "webp" | "svg" | "css";

export interface Phase4AssetRecord {
  readonly assetId: string;
  readonly category: "character" | "character_action" | "world_main_visual" | "world_map_background" | "boss" | "completion" | "terrain" | "texture" | "animation";
  readonly worldId?: string;
  readonly characterId?: "peipei" | "xiaohei";
  readonly width: number | null;
  readonly height: number | null;
  readonly aspectRatio: string | null;
  readonly format: Phase4ImageFormat;
  readonly hasAlpha: boolean | null;
  readonly fileSizeBytes: number;
  readonly sha256: string;
  readonly path: string;
  readonly source: Phase4AssetSource;
  readonly license: "INTERNAL_GENERATED" | "INTERNAL_CODE";
  readonly visualStatus: Phase4VisualStatus;
  readonly usageSlot: string;
}

export interface Phase4CharacterAction {
  readonly actionId: string;
  readonly characterId: "peipei" | "xiaohei";
  readonly label: string;
  readonly assetId: string;
  readonly motionClass: string;
  readonly expression: string;
  readonly usage: readonly ("map" | "lesson" | "achievement" | "home")[];
}

export interface Phase4CharacterMaster {
  readonly characterId: "peipei" | "xiaohei";
  readonly name: string;
  readonly role: string;
  readonly masterAssetId: string;
  readonly proportions: { readonly headToBody: string; readonly silhouette: string; readonly accent: string };
  readonly actions: readonly Phase4CharacterAction[];
}

export interface Phase4WorldArtRecord {
  readonly worldId: string;
  readonly worldNumber: number;
  readonly title: string;
  readonly shortTitle: string;
  readonly visualTheme: string;
  readonly mainVisualAssetId: string;
  readonly mapBackgroundAssetId: string;
  readonly terrainSet: readonly string[];
  readonly terrainFiles: Readonly<Record<string, string>>;
  readonly bossVisualId: string;
  readonly bossFile: string;
  readonly bossName: string;
  readonly bossRole: string;
  readonly completionVisualId: string;
  readonly light: string;
  readonly narrative: string;
}

export interface Phase4WorldMapLayout {
  readonly worldId: string;
  readonly routeOrder: number;
  readonly x: number;
  readonly y: number;
  readonly mobileTop: number;
  readonly entryLabel: string;
  readonly finishLabel: string;
}

const PEIPEI_MASTER = "phase4-character-peipei-master";
const XIAOHEI_MASTER = "phase4-character-xiaohei-master";

const action = (
  characterId: "peipei" | "xiaohei",
  actionName: string,
  label: string,
  expression: string,
  usage: readonly ("map" | "lesson" | "achievement" | "home")[],
): Phase4CharacterAction => ({
  actionId: `${characterId}_${actionName}`,
  characterId,
  label,
  assetId: `${characterId}_${actionName}`,
  motionClass: `is-${actionName}`,
  expression,
  usage,
});

export const PHASE4_CHARACTER_REGISTRY: readonly Phase4CharacterMaster[] = [
  {
    characterId: "peipei",
    name: "培培",
    role: "陪伴、教学、引导与鼓励",
    masterAssetId: PEIPEI_MASTER,
    proportions: { headToBody: "1:2.6", silhouette: "hood + compass + satchel", accent: "copper compass and amber light" },
    actions: [
      action("peipei", "idle", "待机", "安心观察", ["home", "map", "lesson"]),
      action("peipei", "walk", "行走", "向前探索", ["map"]),
      action("peipei", "think", "思考", "整理线索", ["lesson"]),
      action("peipei", "explain", "讲解", "指向关键概念", ["lesson"]),
      action("peipei", "encourage", "鼓励", "保持节奏", ["home", "lesson"]),
      action("peipei", "celebrate", "庆祝", "完成一站", ["map", "achievement"]),
      action("peipei", "confused", "困惑", "发现证据缺口", ["lesson"]),
      action("peipei", "pointing", "指引", "指出下一步", ["home", "map", "lesson"]),
    ],
  },
  {
    characterId: "xiaohei",
    name: "小黑",
    role: "观察、提醒、挑战与错误反馈",
    masterAssetId: XIAOHEI_MASTER,
    proportions: { headToBody: "1:2.4", silhouette: "ears + scarf + lantern", accent: "cobalt scarf and warm lantern" },
    actions: [
      action("xiaohei", "idle", "待机", "守住边界", ["home", "map", "lesson"]),
      action("xiaohei", "walk", "行走", "巡查路线", ["map"]),
      action("xiaohei", "observe", "观察", "读取证据", ["map", "lesson"]),
      action("xiaohei", "warning", "警示", "发现风险", ["lesson"]),
      action("xiaohei", "think", "思考", "追踪差异", ["lesson"]),
      action("xiaohei", "challenge", "挑战", "提出独立验证", ["lesson", "achievement"]),
      action("xiaohei", "celebrate", "庆祝", "证据闭环", ["map", "achievement"]),
      action("xiaohei", "sleep", "休息", "等待下一次运行", ["home"]),
    ],
  },
];

const WORLD_ART: readonly Phase4WorldArtRecord[] = [
  { worldId: "ai-camp", worldNumber: 1, title: "AI 启蒙营", shortTitle: "启蒙营", visualTheme: "sunrise-meadow", mainVisualAssetId: "phase4-world-ai-camp-main", mapBackgroundAssetId: "phase4-world-ai-camp-map", terrainSet: ["meadow", "compass-stone", "canvas-camp"], terrainFiles: { meadow: "world-01-ai-camp-meadow.png", "compass-stone": "world-01-ai-camp-compass-lantern.png", "canvas-camp": "world-01-ai-camp-canvas-camp.png" }, bossVisualId: "phase4-boss-ai-camp", bossFile: "world-01-ai-camp-goal-data-warden.png", bossName: "目标资料守卫", bossRole: "守住目标、来源与边界", completionVisualId: "phase4-completion-ai-camp", light: "sunrise gold", narrative: "从目标、资料和边界出发，把第一次想法带上路。" },
  { worldId: "black-window-village", worldNumber: 2, title: "黑窗口村", shortTitle: "黑窗口村", visualTheme: "lantern-cliff", mainVisualAssetId: "phase4-world-black-window-village-main", mapBackgroundAssetId: "phase4-world-black-window-village-map", terrainSet: ["slate-roof", "bridge", "archive-lane"], terrainFiles: { "slate-roof": "world-02-black-window-village-slate-roof.png", bridge: "world-02-black-window-village-bridge.png", "archive-lane": "world-02-black-window-village-archive-lane.png" }, bossVisualId: "phase4-boss-black-window-village", bossFile: "world-02-black-window-command-path-guardian.png", bossName: "命令路径守门人", bossRole: "守住命令、路径与可观察输出", completionVisualId: "phase4-completion-black-window-village", light: "blue hour amber", narrative: "在黑窗口里观察路径、差异和一份资料如何变成作品。" },
  { worldId: "code-forest", worldNumber: 3, title: "代码森林", shortTitle: "代码森林", visualTheme: "bioluminescent-forest", mainVisualAssetId: "phase4-world-code-forest-main", mapBackgroundAssetId: "phase4-world-code-forest-map", terrainSet: ["root-bridge", "memory-leaf", "logic-grove"], terrainFiles: { "root-bridge": "world-03-code-forest-root-bridge.png", "memory-leaf": "world-03-code-forest-memory-leaf.png", "logic-grove": "world-03-code-forest-logic-grove.png" }, bossVisualId: "phase4-boss-code-forest", bossFile: "world-03-code-forest-logic-mist-keeper.png", bossName: "逻辑迷雾守林人", bossRole: "守住状态、函数与逻辑轨迹", completionVisualId: "phase4-completion-code-forest", light: "cyan moonlight", narrative: "沿着发光的轨迹，理解状态、函数和每一步为何发生。" },
  { worldId: "c-language-mine", worldNumber: 4, title: "C 语言矿山", shortTitle: "C 语言矿山", visualTheme: "copper-quarry", mainVisualAssetId: "phase4-world-c-language-mine-main", mapBackgroundAssetId: "phase4-world-c-language-mine-map", terrainSet: ["ore-terrace", "mine-rail", "stone-arch"], terrainFiles: { "ore-terrace": "world-04-c-language-mine-ore-terrace.png", "mine-rail": "world-04-c-language-mine-mine-rail.png", "stone-arch": "world-04-c-language-mine-stone-arch.png" }, bossVisualId: "phase4-boss-c-language-mine", bossFile: "world-04-c-language-memory-boundary-sentinel.png", bossName: "内存边界哨兵", bossRole: "守住边界、所有权与生命周期", completionVisualId: "phase4-completion-c-language-mine", light: "copper afternoon", narrative: "把边界和所有权看得更清楚，再决定哪一条路安全。" },
  { worldId: "python-garden", worldNumber: 5, title: "Python 花园", shortTitle: "Python 花园", visualTheme: "glass-garden", mainVisualAssetId: "phase4-world-python-garden-main", mapBackgroundAssetId: "phase4-world-python-garden-map", terrainSet: ["greenhouse", "water-channel", "terrace-bed"], terrainFiles: { greenhouse: "world-05-python-garden-greenhouse.png", "water-channel": "world-05-python-garden-water-channel.png", "terrace-bed": "world-05-python-garden-terrace-bed.png" }, bossVisualId: "phase4-boss-python-garden", bossFile: "world-05-python-garden-data-contamination-warden.png", bossName: "数据污染园丁", bossRole: "守住输入清洁、结构与可复现样例", completionVisualId: "phase4-completion-python-garden", light: "garden daylight", narrative: "从小样例开始，让输入、输出和脚本在花园里长出秩序。" },
  { worldId: "runtime-workshop", worldNumber: 6, title: "环境工坊", shortTitle: "环境工坊", visualTheme: "brass-cavern", mainVisualAssetId: "phase4-world-runtime-workshop-main", mapBackgroundAssetId: "phase4-world-runtime-workshop-map", terrainSet: ["cable-bridge", "crystal-tube", "brass-engine"], terrainFiles: { "cable-bridge": "world-06-runtime-workshop-cable-bridge.png", "crystal-tube": "world-06-runtime-workshop-crystal-tube.png", "brass-engine": "world-06-runtime-workshop-brass-engine.png" }, bossVisualId: "phase4-boss-runtime-workshop", bossFile: "world-06-runtime-workshop-runtime-fault-warden.png", bossName: "运行时故障守卫", bossRole: "守住响应、错误与环境证据", completionVisualId: "phase4-completion-runtime-workshop", light: "cyan brass", narrative: "让运行时、响应和错误回到可观察的现实里。" },
  { worldId: "agent-workshop", worldNumber: 7, title: "智能体工坊", shortTitle: "智能体工坊", visualTheme: "cloud-workshop", mainVisualAssetId: "phase4-world-agent-workshop-main", mapBackgroundAssetId: "phase4-world-agent-workshop-map", terrainSet: ["skybridge", "tool-bench", "paper-drone"], terrainFiles: { skybridge: "world-07-agent-workshop-skybridge.png", "tool-bench": "world-07-agent-workshop-tool-bench.png", "paper-drone": "world-07-agent-workshop-paper-drone.png" }, bossVisualId: "phase4-boss-agent-workshop", bossFile: "world-07-agent-workshop-permission-tool-warden.png", bossName: "权限工具守卫", bossRole: "守住工具、权限、记忆与轨迹", completionVisualId: "phase4-completion-agent-workshop", light: "highland daylight", narrative: "把工具、权限、记忆和轨迹编排成一个能解释的伙伴。" },
  { worldId: "workflow-factory", worldNumber: 8, title: "工作流工场", shortTitle: "工作流工场", visualTheme: "coastal-factory", mainVisualAssetId: "phase4-world-workflow-factory-main", mapBackgroundAssetId: "phase4-world-workflow-factory-map", terrainSet: ["conveyor-route", "copper-gate", "graduation-arch"], terrainFiles: { "conveyor-route": "world-08-workflow-factory-conveyor-route.png", "copper-gate": "world-08-workflow-factory-copper-gate.png", "graduation-arch": "world-08-workflow-factory-graduation-arch.png" }, bossVisualId: "phase4-boss-workflow-factory", bossFile: "world-08-workflow-factory-validation-ultimate-warden.png", bossName: "终极验收总管", bossRole: "守住验证、交付与毕业证据", completionVisualId: "phase4-completion-workflow-factory", light: "graduation sunrise", narrative: "把需求、构建、评估和验收接成一条真正能带走的路线。" },
];

export const PHASE4_WORLD_ART_REGISTRY: readonly Phase4WorldArtRecord[] = WORLD_ART;

export const PHASE4_WORLD_LAYOUT: readonly Phase4WorldMapLayout[] = [
  { worldId: "ai-camp", routeOrder: 1, x: 9, y: 20, mobileTop: 7, entryLabel: "入口营地", finishLabel: "资料守门" },
  { worldId: "black-window-village", routeOrder: 2, x: 24, y: 12, mobileTop: 19, entryLabel: "命令小径", finishLabel: "路径守门" },
  { worldId: "code-forest", routeOrder: 3, x: 40, y: 27, mobileTop: 31, entryLabel: "逻辑林口", finishLabel: "迷雾守门" },
  { worldId: "c-language-mine", routeOrder: 4, x: 57, y: 15, mobileTop: 43, entryLabel: "矿山入口", finishLabel: "边界守门" },
  { worldId: "python-garden", routeOrder: 5, x: 74, y: 29, mobileTop: 55, entryLabel: "花园水渠", finishLabel: "污染守门" },
  { worldId: "runtime-workshop", routeOrder: 6, x: 88, y: 18, mobileTop: 67, entryLabel: "工坊电桥", finishLabel: "故障守门" },
  { worldId: "agent-workshop", routeOrder: 7, x: 71, y: 64, mobileTop: 79, entryLabel: "云端工坊", finishLabel: "权限守门" },
  { worldId: "workflow-factory", routeOrder: 8, x: 44, y: 83, mobileTop: 91, entryLabel: "毕业航线", finishLabel: "终极验收" },
];

export const PHASE4_WORLD_ROUTE = [...PHASE4_WORLD_LAYOUT].sort((a: Phase4WorldMapLayout, b: Phase4WorldMapLayout) => a.routeOrder - b.routeOrder).map((item: Phase4WorldMapLayout) => item.worldId);

const worldPath = (world: Phase4WorldArtRecord, variant: "main" | "map"): string => variant === "map"
  ? `/art/worlds/world-${String(world.worldNumber).padStart(2, "0")}-${world.worldId}-map.webp`
  : `/art/worlds/world-${String(world.worldNumber).padStart(2, "0")}-${world.worldId}.webp`;

export function phase4WorldPath(world: Phase4WorldArtRecord): string {
  return worldPath(world, "main");
}

export function phase4WorldMapPath(world: Phase4WorldArtRecord): string {
  return worldPath(world, "map");
}

export function phase4CharacterActionPath(characterId: "peipei" | "xiaohei", actionId: string): string {
  const actionName = actionId.replace(`${characterId}_`, "");
  return `/art/characters/actions/${characterId}/${characterId}-${actionName}.png`;
}

export function phase4CharacterMasterPath(characterId: "peipei" | "xiaohei"): string {
  return `/art/characters/${characterId}-master.png`;
}

export function phase4BossPath(world: Phase4WorldArtRecord): string {
  return `/art/bosses/${world.bossFile}`;
}

export function phase4TerrainPath(world: Phase4WorldArtRecord, terrainId: string): string {
  const file = world.terrainFiles[terrainId];
  if (!file) throw new Error(`PHASE4_TERRAIN_MISSING:${world.worldId}:${terrainId}`);
  return `/art/terrain/${file}`;
}

function assetFromFile(input: Omit<Phase4AssetRecord, "width" | "height" | "aspectRatio" | "format" | "hasAlpha" | "fileSizeBytes" | "sha256" | "visualStatus"> & { path: string; visualStatus?: Phase4VisualStatus }): Phase4AssetRecord {
  const metadata = PHASE4_FILE_METADATA[input.path];
  return {
    ...input,
    width: metadata?.width ?? null,
    height: metadata?.height ?? null,
    aspectRatio: metadata?.aspectRatio ?? null,
    format: (metadata?.format ?? "css") as Phase4ImageFormat,
    hasAlpha: metadata?.hasAlpha ?? null,
    fileSizeBytes: metadata?.fileSizeBytes ?? 0,
    sha256: metadata?.sha256 ?? "MISSING",
    visualStatus: input.visualStatus ?? (metadata ? "FINAL" : "MISSING"),
  };

}

const masterAsset = (character: Phase4CharacterMaster): Phase4AssetRecord => assetFromFile({
  assetId: character.masterAssetId,
  category: "character",
  characterId: character.characterId,
  path: phase4CharacterMasterPath(character.characterId),
  source: "PHASE4_IMAGEGEN",
  license: "INTERNAL_GENERATED",
  visualStatus: "MASTER",
  usageSlot: `character:${character.characterId}:master`,
});

const actionAsset = (character: Phase4CharacterMaster, item: Phase4CharacterAction): Phase4AssetRecord => assetFromFile({
  assetId: item.assetId,
  category: "character_action",
  characterId: character.characterId,
  path: phase4CharacterActionPath(character.characterId, item.actionId),
  source: "PHASE4_IMAGEGEN",
  license: "INTERNAL_GENERATED",
  visualStatus: "FINAL",
  usageSlot: `character:${character.characterId}:action:${item.actionId}`,
});

const worldAsset = (world: Phase4WorldArtRecord, category: "world_main_visual" | "world_map_background", slot: string, variant: "main" | "map"): Phase4AssetRecord => assetFromFile({
  assetId: variant === "map" ? world.mapBackgroundAssetId : world.mainVisualAssetId,
  category,
  worldId: world.worldId,
  path: worldPath(world, variant),
  source: variant === "map" ? "PHASE4_DERIVED_CROP" : "PHASE4_IMAGEGEN",
  license: "INTERNAL_GENERATED",
  visualStatus: variant === "map" ? "DERIVED" : "MASTER",
  usageSlot: slot,
});

export const PHASE4_ASSET_REGISTRY: readonly Phase4AssetRecord[] = [
  ...PHASE4_CHARACTER_REGISTRY.flatMap(character => [masterAsset(character), ...character.actions.map(item => actionAsset(character, item))]),
  ...PHASE4_WORLD_ART_REGISTRY.flatMap(world => [
    worldAsset(world, "world_main_visual", `world:${world.worldId}:main`, "main"),
    worldAsset(world, "world_map_background", `world:${world.worldId}:map`, "map"),
    assetFromFile({ assetId: world.bossVisualId, category: "boss", worldId: world.worldId, path: phase4BossPath(world), source: "PHASE4_IMAGEGEN", license: "INTERNAL_GENERATED", visualStatus: "FINAL", usageSlot: `world:${world.worldId}:boss` }),
    assetFromFile({ assetId: world.completionVisualId, category: "completion", worldId: world.worldId, path: phase4BossPath(world), source: "PHASE4_DERIVED_CROP", license: "INTERNAL_GENERATED", visualStatus: "DERIVED", usageSlot: `world:${world.worldId}:completion` }),
    ...world.terrainSet.map(terrainId => assetFromFile({ assetId: `${world.worldId}-${terrainId}`, category: "terrain", worldId: world.worldId, path: phase4TerrainPath(world, terrainId), source: "PHASE4_DERIVED_CROP", license: "INTERNAL_GENERATED", visualStatus: "FINAL", usageSlot: `world:${world.worldId}:terrain:${terrainId}` })),
  ]),
];

export const PHASE4_TEXTURE_REGISTRY = PHASE4_ASSET_REGISTRY.filter(asset => asset.category === "terrain").map(asset => ({ textureId: asset.assetId, worldId: asset.worldId!, path: asset.path, source: "PHASE4_GENERATED_TERRAIN" as const, status: asset.visualStatus }));

export const PHASE4_ANIMATION_REGISTRY = [
  { animationId: "character-idle-breath", target: "character", durationMs: 2800, reducedMotion: "fade-only" },
  { animationId: "map-route-unlock", target: "map-route", durationMs: 700, reducedMotion: "instant" },
  { animationId: "node-activate", target: "map-node", durationMs: 420, reducedMotion: "instant" },
  { animationId: "world-parallax-drift", target: "world-scene", durationMs: 9000, reducedMotion: "fade-only" },
  { animationId: "experience-rise", target: "progress", durationMs: 650, reducedMotion: "fade-only" },
] as const;

export const PHASE4_VISUAL_SLOT_MANIFEST = PHASE4_ASSET_REGISTRY.map(asset => ({
  assetId: asset.assetId,
  category: asset.category,
  worldId: asset.worldId ?? null,
  characterId: asset.characterId ?? null,
  usageSlot: asset.usageSlot,
  path: asset.path,
  width: asset.width,
  height: asset.height,
  fileSizeBytes: asset.fileSizeBytes,
  sha256: asset.sha256,
  visualStatus: asset.visualStatus,
  license: asset.license,
}));

export function phase4WorldAsset(worldId: string): Phase4WorldArtRecord | undefined {
  return PHASE4_WORLD_ART_REGISTRY.find(world => world.worldId === worldId);
}

export function phase4Character(characterId: "peipei" | "xiaohei"): Phase4CharacterMaster {
  return PHASE4_CHARACTER_REGISTRY.find(character => character.characterId === characterId)!;
}
