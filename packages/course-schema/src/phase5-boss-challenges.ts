import { WORLD_REGISTRY } from "./world-registry";

export type Phase5BossWorldId =
  | "ai-camp"
  | "black-window-village"
  | "code-forest"
  | "c-language-mine"
  | "python-garden"
  | "runtime-workshop"
  | "agent-workshop"
  | "workflow-factory";

export interface Phase5BossChallengeSpec {
  readonly worldId: Phase5BossWorldId;
  readonly title: string;
  readonly objective: string;
  readonly ability: string;
  readonly inputFields: readonly string[];
  readonly acceptanceCriteria: readonly string[];
  readonly artifactType: string;
  readonly prerequisiteUnitIds: readonly string[];
  readonly trainingScenarioId: string;
}

const byWorld = new Map(WORLD_REGISTRY.map(world => [world.worldId, world]));

function spec(worldId: Phase5BossWorldId, title: string, objective: string, ability: string, inputFields: string[], acceptanceCriteria: string[], artifactType: string): Phase5BossChallengeSpec {
  const world = byWorld.get(worldId);
  if (!world) throw new Error(`PHASE5_BOSS_WORLD_MISSING:${worldId}`);
  return {
    worldId, title, objective, ability, inputFields: [...new Set(["independentInput", ...inputFields])], acceptanceCriteria, artifactType,
    prerequisiteUnitIds: [...(world.requiredUnitIds.length ? world.requiredUnitIds : world.optionalUnitIds)],
    trainingScenarioId: `training-${worldId}`,
  };
}

export const PHASE5_BOSS_CHALLENGES: readonly Phase5BossChallengeSpec[] = [
  spec("ai-camp", "目标资料守卫", "把一项真实 AI 使用任务拆成可执行、可核验的计划。", "任务拆解与证据判断", ["challengeId", "scenario", "task", "steps", "sources", "acceptanceCriteria", "verification"], ["步骤可执行", "资料来源明确", "验收标准可观察"], "boss-w1-task-plan"),
  spec("black-window-village", "命令路径守门人", "在虚拟文件系统中完成目录、文件和命令操作，并修复一次路径错误。", "终端与文件操作", ["challengeId", "scenario", "commands", "files", "outputs", "repairedPath", "verification"], ["命令顺序可观察", "目标文件读回正确", "路径错误被修复"], "boss-w2-terminal-transcript"),
  spec("code-forest", "逻辑迷雾守林人", "阅读并修改一段新 Python 代码，让输入变化产生可验证输出。", "代码阅读、修改与运行", ["challengeId", "scenario", "code", "changedLine", "input", "output", "validation"], ["修改点可定位", "输入输出对应", "结果被验证"], "boss-w3-code-change"),
  spec("c-language-mine", "内存边界哨兵", "根据真实报错定位根因，完成最小修复并重新验证程序。", "错误观察与最小修复", ["challengeId", "scenario", "errorType", "errorLine", "observation", "repairCode", "retryOutput", "verification"], ["报错证据保留", "根因与修复匹配", "重跑结果通过"], "boss-w4-debug-repair"),
  spec("python-garden", "数据污染园丁", "清洗一份不同于训练样例的表格并验证输出质量。", "Python 数据清洗", ["challengeId", "scenario", "rows", "cleanedRows", "removedDuplicates", "nullPolicy", "validation"], ["输入有变化", "空值/重复处理明确", "清洗结果可复核"], "boss-w5-cleaning-report"),
  spec("runtime-workshop", "运行时故障守卫", "排查环境或 API 运行故障，记录观察、修复和成功重跑。", "运行时与接口排错", ["challengeId", "scenario", "environment", "observedError", "repair", "rerunStatus", "response", "evidence"], ["环境证据明确", "错误有因果链", "重跑成功且响应可验"], "boss-w6-runtime-recovery"),
  spec("agent-workshop", "权限工具守卫", "配置一个有工具权限、记忆范围和执行轨迹的本地 Agent。", "Agent 配置与权限", ["challengeId", "scenario", "config", "approved", "trace", "memory", "output"], ["权限显式", "批准动作留证", "轨迹与输出关联"], "boss-w7-agent-receipt"),
  spec("workflow-factory", "终极验收总管", "设计包含节点、分支、失败恢复和验证的可交付 Workflow。", "Workflow 编排与验收", ["challengeId", "scenario", "graph", "trace", "branch", "recovery", "validation"], ["图可执行", "分支和恢复存在", "最终验证可观察"], "boss-w8-workflow-acceptance"),
];

export function phase5BossChallenge(worldId: string): Phase5BossChallengeSpec | undefined {
  return PHASE5_BOSS_CHALLENGES.find(item => item.worldId === worldId);
}
