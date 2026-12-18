import { LEGACY_MAPPINGS } from "./mapping";
import type { CourseManifest, LevelManifest, UnitManifest, WorldManifest } from "./content-loader";
import { PHASE32_LESSON_REGISTRY } from "./phase32-lessons";
import { PHASE301_COURSE_UNITS } from "./phase301-curriculum";
import { PHASE302_CURRICULUM_VERSION } from "./phase302-teaching-quality";
import { WORLD_REGISTRY } from "./world-registry";
import type { LegacyCompletionPolicy } from "./types";
import { createContentLoader, type ContentLoader } from "./content-loader";

export type Phase32Track = "PLAYABLE_AND_VALIDATED" | "OPTIONAL";

export interface Phase32StatusRow {
  unitId: string;
  track: Phase32Track;
  status: Phase32Track;
  exerciseId: string;
  validatorId: string | null;
  artifactType: string;
}

export const OPTIONAL_UNIT_IDS = ["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"] as const;
const optional = new Set<string>(OPTIONAL_UNIT_IDS);

function level(worldId: string, index: number, unitId: string, title: string): LevelManifest {
  return { levelId: `${worldId}-level-${index + 1}`, title, unitIds: [unitId] };
}

const levelTitles: Record<string, string> = {
  m0_ai_boundary: "边界之门", m0_prompt_context: "契约之桥", m0_verify: "证据台", m0_privacy: "隐私栅栏", m0_agent_map: "责任地图",
  m1_terminal: "路径小径", m1_files: "文件屋", m1_git: "差异坡", m1_artifact: "作品仓",
  m2_state: "状态池", m2_control_flow: "分支林", m2_function_io: "函数桥", m2_trace: "轨迹塔", m2_c_elective: "边界矿井",
  m3_python_basics: "变量花圃", m3_data_json: "JSON 温室", m3_python_control_flow: "循环藤", m3_tool_function: "工具花", m3_script: "脚本田",
  m3_runtime: "运行台", m3_debug: "调试泉", m3_http_api: "接口门",
  m4_agent_model: "配置台", m4_tool_call: "工具市集", m4_loop: "循环闸", m4_memory_rag: "记忆库", m4_agent_trace: "轨迹塔", m4_agent_artifact: "作品炉",
  m5_skill: "Skill 书房", m5_workflow: "连线台", m5_executor_choice: "执行器岔路", m5_mcp: "协议井", m5_multi_agent_elective: "协作台",
  m6_eval_trace: "评价台", m6_guardrail_approval: "审批门", m6_runtime_ops: "恢复站",
  m7_capstone_brief: "需求厅", m7_capstone_build: "构建场", m7_capstone_uat: "毕业门",
};

const chapterTitles: Record<string, string> = {
  "ai-camp": "目标与边界", "black-window-village": "终端与作品", "code-forest": "程序结构", "c-language-mine": "安全边界",
  "python-garden": "Python 基础", "runtime-workshop": "运行与调试", "agent-workshop": "Agent 核心", "workflow-factory": "编排与毕业",
};

function makeWorlds(): { worlds: WorldManifest[]; levels: LevelManifest[] } {
  const levels: LevelManifest[] = [];
  const worlds = WORLD_REGISTRY.map(world => {
    const worldLevels = world.unitIds.map((unitId, index) => {
      const next = level(world.worldId, index, unitId, levelTitles[unitId] ?? unitId);
      levels.push(next);
      return next.levelId;
    });
    return {
      worldId: world.worldId,
      title: world.title,
      description: world.objective,
      chapters: [{ chapterId: `${world.worldId}-chapter-1`, title: chapterTitles[world.worldId], levelIds: worldLevels }],
    } satisfies WorldManifest;
  });
  return { worlds, levels };
}

const { worlds, levels } = makeWorlds();

const unitManifest: UnitManifest[] = PHASE301_COURSE_UNITS.map(unit => ({
  unitId: unit.unitId,
  title: levelTitles[unit.unitId] ?? unit.unitId,
  lessonIds: [`phase32-${unit.unitId}`],
  prerequisites: [...unit.prerequisites],
}));

export const PHASE32_COURSE_MANIFEST: CourseManifest = {
  courseId: "agent-newbie-village-3.0.2",
  contentVersion: PHASE302_CURRICULUM_VERSION,
  worlds,
  levels,
  units: unitManifest,
  lessons: [...PHASE32_LESSON_REGISTRY],
};

export const PHASE32_STATUS_MATRIX: readonly Phase32StatusRow[] = PHASE301_COURSE_UNITS.map(unit => {
  const lesson = PHASE32_LESSON_REGISTRY.find(item => item.unitId === unit.unitId);
  if (!lesson) throw new Error(`PHASE32_LESSON_MISSING:${unit.unitId}`);
  const isOptional = optional.has(unit.unitId);
  return {
    unitId: unit.unitId,
    track: isOptional ? "OPTIONAL" : "PLAYABLE_AND_VALIDATED",
    status: isOptional ? "OPTIONAL" : "PLAYABLE_AND_VALIDATED",
    exerciseId: lesson.operation.exerciseId,
    validatorId: isOptional ? null : `phase32-validator:${unit.unitId}`,
    artifactType: lesson.artifact.type,
  } satisfies Phase32StatusRow;
});

export function createPhase32ContentLoader(): ContentLoader {
  return createContentLoader(PHASE32_COURSE_MANIFEST, { unitRegistry: PHASE301_COURSE_UNITS, legacyMappings: LEGACY_MAPPINGS });
}

export const PHASE32_LEGACY_COMPLETION_POLICIES: readonly LegacyCompletionPolicy[] = [
  "history_plus_artifact_validation", "history_only_revalidate", "split_history_no_unlock", "boss_history_revalidate",
  "optional_history_no_mainline", "elective_history_no_mainline",
];
