/**
 * Phase 4 visual contract.
 *
 * This registry deliberately sits beside the course schema rather than inside
 * a view component.  The learner shell can consume it without creating a
 * second curriculum: world ids and unit ids remain owned by world-registry.
 */

export type Phase4VisualStatus = "MASTER" | "VECTOR_PROTOTYPE" | "DERIVED";
export type Phase4AssetSource = "PHASE4_IMAGEGEN" | "PHASE3_VECTOR" | "PHASE4_DERIVED_CROP";

export interface Phase4AssetRecord {
  readonly assetId: string;
  readonly category: "character" | "character_action" | "world_main_visual" | "world_map_background" | "boss" | "completion" | "terrain" | "texture" | "animation";
  readonly worldId?: string;
  readonly characterId?: "peipei" | "xiaohei";
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: string;
  readonly format: "png" | "webp" | "svg" | "css";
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
  readonly bossVisualId: string;
  readonly completionVisualId: string;
  readonly light: string;
  readonly narrative: string;
}

const PEIPEI_MASTER = "phase4-character-peipei-master";
const XIAOHEI_MASTER = "phase4-character-xiaohei-master";

export const PHASE4_CHARACTER_REGISTRY: readonly Phase4CharacterMaster[] = [
  {
    characterId: "peipei",
    name: "培培",
    role: "陪伴、教学、引导与鼓励",
    masterAssetId: PEIPEI_MASTER,
    proportions: { headToBody: "1:2.6", silhouette: "hood + compass + satchel", accent: "copper compass and amber light" },
    actions: [
      { actionId: "peipei_idle", characterId: "peipei", label: "待机", assetId: PEIPEI_MASTER, motionClass: "is-idle", expression: "安心观察", usage: ["home", "map", "lesson"] },
      { actionId: "peipei_walk", characterId: "peipei", label: "行走", assetId: PEIPEI_MASTER, motionClass: "is-walk", expression: "向前探索", usage: ["map"] },
      { actionId: "peipei_think", characterId: "peipei", label: "思考", assetId: PEIPEI_MASTER, motionClass: "is-think", expression: "整理线索", usage: ["lesson"] },
      { actionId: "peipei_explain", characterId: "peipei", label: "讲解", assetId: PEIPEI_MASTER, motionClass: "is-explain", expression: "指向关键概念", usage: ["lesson"] },
      { actionId: "peipei_encourage", characterId: "peipei", label: "鼓励", assetId: PEIPEI_MASTER, motionClass: "is-encourage", expression: "保持节奏", usage: ["home", "lesson"] },
      { actionId: "peipei_celebrate", characterId: "peipei", label: "庆祝", assetId: PEIPEI_MASTER, motionClass: "is-celebrate", expression: "完成一站", usage: ["map", "achievement"] },
      { actionId: "peipei_confused", characterId: "peipei", label: "困惑", assetId: PEIPEI_MASTER, motionClass: "is-confused", expression: "发现证据缺口", usage: ["lesson"] },
      { actionId: "peipei_pointing", characterId: "peipei", label: "指引", assetId: PEIPEI_MASTER, motionClass: "is-pointing", expression: "指出下一步", usage: ["home", "map", "lesson"] },
    ],
  },
  {
    characterId: "xiaohei",
    name: "小黑",
    role: "观察、提醒、挑战与错误反馈",
    masterAssetId: XIAOHEI_MASTER,
    proportions: { headToBody: "1:2.4", silhouette: "ears + scarf + lantern", accent: "cobalt scarf and warm lantern" },
    actions: [
      { actionId: "xiaohei_idle", characterId: "xiaohei", label: "待机", assetId: XIAOHEI_MASTER, motionClass: "is-idle", expression: "守住边界", usage: ["home", "map", "lesson"] },
      { actionId: "xiaohei_walk", characterId: "xiaohei", label: "行走", assetId: XIAOHEI_MASTER, motionClass: "is-walk", expression: "巡查路线", usage: ["map"] },
      { actionId: "xiaohei_observe", characterId: "xiaohei", label: "观察", assetId: XIAOHEI_MASTER, motionClass: "is-observe", expression: "读取证据", usage: ["map", "lesson"] },
      { actionId: "xiaohei_warning", characterId: "xiaohei", label: "警示", assetId: XIAOHEI_MASTER, motionClass: "is-warning", expression: "发现风险", usage: ["lesson"] },
      { actionId: "xiaohei_think", characterId: "xiaohei", label: "思考", assetId: XIAOHEI_MASTER, motionClass: "is-think", expression: "追踪差异", usage: ["lesson"] },
      { actionId: "xiaohei_challenge", characterId: "xiaohei", label: "挑战", assetId: XIAOHEI_MASTER, motionClass: "is-challenge", expression: "提出独立验证", usage: ["lesson", "achievement"] },
      { actionId: "xiaohei_celebrate", characterId: "xiaohei", label: "庆祝", assetId: XIAOHEI_MASTER, motionClass: "is-celebrate", expression: "证据闭环", usage: ["map", "achievement"] },
      { actionId: "xiaohei_sleep", characterId: "xiaohei", label: "休息", assetId: XIAOHEI_MASTER, motionClass: "is-sleep", expression: "等待下一次运行", usage: ["home"] },
    ],
  },
];

const WORLD_ART: Array<Omit<Phase4WorldArtRecord, "worldNumber"> & { worldNumber: number }> = [
  { worldId: "ai-camp", worldNumber: 1, title: "AI 启蒙营", shortTitle: "启蒙营", visualTheme: "sunrise-meadow", mainVisualAssetId: "phase4-world-ai-camp-main", mapBackgroundAssetId: "phase4-world-ai-camp-map", terrainSet: ["meadow", "compass-stone", "canvas-camp"], bossVisualId: "phase4-boss-ai-camp", completionVisualId: "phase4-completion-ai-camp", light: "sunrise gold", narrative: "从目标、资料和边界出发，把第一次想法带上路。" },
  { worldId: "black-window-village", worldNumber: 2, title: "黑窗口村", shortTitle: "黑窗口村", visualTheme: "lantern-cliff", mainVisualAssetId: "phase4-world-black-window-village-main", mapBackgroundAssetId: "phase4-world-black-window-village-map", terrainSet: ["slate-roof", "bridge", "archive-lane"], bossVisualId: "phase4-boss-black-window-village", completionVisualId: "phase4-completion-black-window-village", light: "blue hour amber", narrative: "在黑窗口里观察路径、差异和一份资料如何变成作品。" },
  { worldId: "code-forest", worldNumber: 3, title: "代码森林", shortTitle: "代码森林", visualTheme: "bioluminescent-forest", mainVisualAssetId: "phase4-world-code-forest-main", mapBackgroundAssetId: "phase4-world-code-forest-map", terrainSet: ["root-bridge", "memory-leaf", "logic-grove"], bossVisualId: "phase4-boss-code-forest", completionVisualId: "phase4-completion-code-forest", light: "cyan moonlight", narrative: "沿着发光的轨迹，理解状态、函数和每一步为何发生。" },
  { worldId: "c-language-mine", worldNumber: 4, title: "C 语言矿山", shortTitle: "C 语言矿山", visualTheme: "copper-quarry", mainVisualAssetId: "phase4-world-c-language-mine-main", mapBackgroundAssetId: "phase4-world-c-language-mine-map", terrainSet: ["ore-terrace", "mine-rail", "stone-arch"], bossVisualId: "phase4-boss-c-language-mine", completionVisualId: "phase4-completion-c-language-mine", light: "copper afternoon", narrative: "把边界和所有权看得更清楚，再决定哪一条路安全。" },
  { worldId: "python-garden", worldNumber: 5, title: "Python 花园", shortTitle: "Python 花园", visualTheme: "glass-garden", mainVisualAssetId: "phase4-world-python-garden-main", mapBackgroundAssetId: "phase4-world-python-garden-map", terrainSet: ["greenhouse", "water-channel", "terrace-bed"], bossVisualId: "phase4-boss-python-garden", completionVisualId: "phase4-completion-python-garden", light: "garden daylight", narrative: "从小样例开始，让输入、输出和脚本在花园里长出秩序。" },
  { worldId: "runtime-workshop", worldNumber: 6, title: "环境工坊", shortTitle: "环境工坊", visualTheme: "brass-cavern", mainVisualAssetId: "phase4-world-runtime-workshop-main", mapBackgroundAssetId: "phase4-world-runtime-workshop-map", terrainSet: ["cable-bridge", "crystal-tube", "brass-engine"], bossVisualId: "phase4-boss-runtime-workshop", completionVisualId: "phase4-completion-runtime-workshop", light: "cyan brass", narrative: "让运行时、响应和错误回到可观察的现实里。" },
  { worldId: "agent-workshop", worldNumber: 7, title: "智能体工坊", shortTitle: "智能体工坊", visualTheme: "cloud-workshop", mainVisualAssetId: "phase4-world-agent-workshop-main", mapBackgroundAssetId: "phase4-world-agent-workshop-map", terrainSet: ["skybridge", "tool-bench", "paper-drone"], bossVisualId: "phase4-boss-agent-workshop", completionVisualId: "phase4-completion-agent-workshop", light: "highland daylight", narrative: "把工具、权限、记忆和轨迹编排成一个能解释的伙伴。" },
  { worldId: "workflow-factory", worldNumber: 8, title: "工作流工场", shortTitle: "工作流工场", visualTheme: "coastal-factory", mainVisualAssetId: "phase4-world-workflow-factory-main", mapBackgroundAssetId: "phase4-world-workflow-factory-map", terrainSet: ["conveyor-route", "copper-gate", "graduation-arch"], bossVisualId: "phase4-boss-workflow-factory", completionVisualId: "phase4-completion-workflow-factory", light: "graduation sunrise", narrative: "把需求、构建、评估和验收接成一条真正能带走的路线。" },
];

export const PHASE4_WORLD_ART_REGISTRY: readonly Phase4WorldArtRecord[] = WORLD_ART;

const worldPath = (world: Phase4WorldArtRecord, variant: "main" | "map"): string => variant === "map"
  ? `/art/worlds/world-${String(world.worldNumber).padStart(2, "0")}-${world.worldId}-map.webp`
  : `/art/worlds/world-${String(world.worldNumber).padStart(2, "0")}-${world.worldId}.webp`;

const worldAsset = (world: Phase4WorldArtRecord, category: Phase4AssetRecord["category"], suffix: string, slot: string, variant: "main" | "map"): Phase4AssetRecord => ({
  assetId: `${world.worldId}-${suffix}`,
  category,
  worldId: world.worldId,
  width: variant === "map" ? 1200 : 1672,
  height: variant === "map" ? 720 : 941,
  aspectRatio: variant === "map" ? "5:3" : "16:9",
  format: "webp",
  path: worldPath(world, variant),
  source: variant === "map" ? "PHASE4_DERIVED_CROP" : "PHASE4_IMAGEGEN",
  license: "INTERNAL_GENERATED",
  visualStatus: variant === "map" ? "DERIVED" : "MASTER",
  usageSlot: slot,
});

export const PHASE4_ASSET_REGISTRY: readonly Phase4AssetRecord[] = [
  ...PHASE4_CHARACTER_REGISTRY.flatMap(character => [
    { assetId: character.masterAssetId, category: "character" as const, characterId: character.characterId, width: 1200, height: 1350, aspectRatio: "8:9", format: "png" as const, path: `/art/characters/${character.characterId}-master.png`, source: "PHASE4_IMAGEGEN" as const, license: "INTERNAL_GENERATED" as const, visualStatus: "MASTER" as const, usageSlot: `character:${character.characterId}:master` },
    ...character.actions.map(action => ({ assetId: action.actionId, category: "character_action" as const, characterId: character.characterId, width: 1200, height: 1350, aspectRatio: "8:9", format: "png" as const, path: `/art/characters/${character.characterId}-master.png`, source: "PHASE4_IMAGEGEN" as const, license: "INTERNAL_GENERATED" as const, visualStatus: "MASTER" as const, usageSlot: `character:${character.characterId}:action:${action.actionId}` })),
  ]),
  ...PHASE4_WORLD_ART_REGISTRY.flatMap(world => [
    worldAsset(world, "world_main_visual", "main", `world:${world.worldId}:main`, "main"),
    worldAsset(world, "world_map_background", "map", `world:${world.worldId}:map`, "map"),
    { assetId: world.bossVisualId, category: "boss" as const, worldId: world.worldId, width: 1600, height: 960, aspectRatio: "5:3", format: "css" as const, path: "/art/phase4-scene-effects.css", source: "PHASE4_DERIVED_CROP" as const, license: "INTERNAL_CODE" as const, visualStatus: "DERIVED" as const, usageSlot: `world:${world.worldId}:boss` },
    { assetId: world.completionVisualId, category: "completion" as const, worldId: world.worldId, width: 1600, height: 960, aspectRatio: "5:3", format: "css" as const, path: "/art/phase4-scene-effects.css", source: "PHASE4_DERIVED_CROP" as const, license: "INTERNAL_CODE" as const, visualStatus: "DERIVED" as const, usageSlot: `world:${world.worldId}:completion` },
    ...world.terrainSet.map(terrain => ({ assetId: `${world.worldId}-${terrain}`, category: "terrain" as const, worldId: world.worldId, width: 320, height: 220, aspectRatio: "8:5", format: "css" as const, path: "/art/phase4-scene-effects.css", source: "PHASE4_DERIVED_CROP" as const, license: "INTERNAL_CODE" as const, visualStatus: "DERIVED" as const, usageSlot: `world:${world.worldId}:terrain:${terrain}` })),
  ]),
];

export const PHASE4_TEXTURE_REGISTRY = PHASE4_WORLD_ART_REGISTRY.flatMap(world => world.terrainSet.map(textureId => ({ textureId: `${world.worldId}-${textureId}`, worldId: world.worldId, source: "CSS_LAYERED_MATERIAL" as const, status: "DERIVED" as const })));

export const PHASE4_ANIMATION_REGISTRY = [
  { animationId: "character-idle-breath", target: "character", durationMs: 2800, reducedMotion: "fade-only" },
  { animationId: "map-route-unlock", target: "map-route", durationMs: 700, reducedMotion: "instant" },
  { animationId: "node-activate", target: "map-node", durationMs: 420, reducedMotion: "instant" },
  { animationId: "experience-rise", target: "progress", durationMs: 650, reducedMotion: "fade-only" },
] as const;

export const PHASE4_VISUAL_SLOT_MANIFEST = PHASE4_ASSET_REGISTRY.map(asset => ({
  assetId: asset.assetId,
  category: asset.category,
  worldId: asset.worldId ?? null,
  characterId: asset.characterId ?? null,
  usageSlot: asset.usageSlot,
  path: asset.path,
  visualStatus: asset.visualStatus,
  license: asset.license,
}));

export function phase4WorldAsset(worldId: string): Phase4WorldArtRecord | undefined {
  return PHASE4_WORLD_ART_REGISTRY.find(world => world.worldId === worldId);
}

export function phase4WorldPath(world: Phase4WorldArtRecord): string {
  return worldPath(world, "main");
}

export function phase4WorldMapPath(world: Phase4WorldArtRecord): string {
  return worldPath(world, "map");
}

export function phase4Character(characterId: "peipei" | "xiaohei"): Phase4CharacterMaster {
  return PHASE4_CHARACTER_REGISTRY.find(character => character.characterId === characterId)!;
}
