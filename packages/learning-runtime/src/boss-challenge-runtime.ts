import { PHASE5_BOSS_CHALLENGES, phase5BossChallenge, type Phase5BossWorldId } from "../../course-schema/src/phase5-boss-challenges";
import { sha256Json } from "./canonical";
import type { LabValue } from "./agent-types";

export interface BossChallengeInput extends Record<string, unknown> {
  challengeId?: unknown;
  scenario?: unknown;
  independentInput?: unknown;
}

export interface BossCheck { id: string; passed: boolean; detail: string }

export interface BossChallengeResult {
  valid: boolean;
  worldId: Phase5BossWorldId;
  runId: string;
  requestHash: string;
  semanticOutputHash: string;
  artifactHash?: string;
  errorCode?: string;
  checks: BossCheck[];
  artifact?: { type: string; content: LabValue };
}

function record(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === "object" && !Array.isArray(value); }
function text(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function list(value: unknown, min = 1): value is unknown[] { return Array.isArray(value) && value.length >= min; }
function nonNegativeNumber(value: unknown): boolean { return typeof value === "number" && Number.isFinite(value) && value >= 0; }

function check(id: string, passed: boolean, detail: string): BossCheck { return { id, passed, detail }; }

function worldChecks(worldId: Phase5BossWorldId, input: BossChallengeInput): BossCheck[] {
  switch (worldId) {
    case "ai-camp":
      return [
        check("TASK", text(input.task), "任务目标非空"),
        check("STEPS", list(input.steps, 3), "至少三步可执行计划"),
        check("SOURCES", list(input.sources), "至少一条资料来源"),
        check("ACCEPTANCE", list(input.acceptanceCriteria, 2), "至少两个可观察验收标准"),
        check("VERIFICATION", text(input.verification), "验证动作非空"),
      ];
    case "black-window-village": {
      const commands = Array.isArray(input.commands) ? input.commands.map(String).map(item => item.trim()) : [];
      return [
        check("COMMANDS", ["pwd", "ls"].every(command => commands.includes(command)) && commands.some(command => command.startsWith("cat ")), "包含观察路径、目录和读取命令"),
        check("FILES", record(input.files) && Object.keys(input.files).length > 0, "至少一个文件操作结果"),
        check("OUTPUTS", list(input.outputs), "命令输出被记录"),
        check("PATH_REPAIRED", input.repairedPath === true, "路径错误经过修复"),
        check("VERIFICATION", text(input.verification), "文件读回验证非空"),
      ];
    }
    case "code-forest":
      return [
        check("CODE", text(input.code) && (input.code.includes("=") || input.code.includes("def ")), "提交了可阅读的 Python 代码"),
        check("CHANGED_LINE", typeof input.changedLine === "number" && input.changedLine > 0, "修改行号可定位"),
        check("INPUT", record(input.input), "运行输入已记录"),
        check("OUTPUT", text(input.output), "运行输出非空"),
        check("VALIDATION", text(input.validation), "结果验证非空"),
      ];
    case "c-language-mine":
      return [
        check("ERROR", text(input.errorType) && typeof input.errorLine === "number" && input.errorLine > 0, "错误类型和行号都被观察"),
        check("OBSERVATION", text(input.observation), "根因观察记录非空"),
        check("REPAIR", text(input.repairCode), "修复代码非空"),
        check("RETRY", text(input.retryOutput), "重试输出非空"),
        check("VERIFICATION", text(input.verification), "修复验证非空"),
      ];
    case "python-garden":
      return [
        check("ROWS", list(input.rows, 2), "提交了变化后的输入行"),
        check("CLEANED", list(input.cleanedRows), "清洗结果非空"),
        check("DUPLICATES", nonNegativeNumber(input.removedDuplicates), "重复记录处理有数量证据"),
        check("NULL_POLICY", text(input.nullPolicy), "空值策略非空"),
        check("VALIDATION", text(input.validation), "清洗结果验证非空"),
      ];
    case "runtime-workshop":
      return [
        check("ENVIRONMENT", record(input.environment) && Object.keys(input.environment).length > 0, "环境/依赖观察非空"),
        check("OBSERVED_ERROR", text(input.observedError), "原始错误被记录"),
        check("REPAIR", text(input.repair), "修复动作非空"),
        check("RERUN", input.rerunStatus === "completed", "成功重跑状态"),
        check("RESPONSE", record(input.response) && (input.response.status === 200 || input.response.ok === true), "响应可验证"),
        check("EVIDENCE", text(input.evidence), "运行证据非空"),
      ];
    case "agent-workshop": {
      const config = record(input.config) ? input.config : {};
      return [
        check("CONFIG", text(config.goal) && list(config.tools) && list(config.permissions), "目标、工具、权限均已配置"),
        check("APPROVAL", input.approved === true, "用户批准动作已记录"),
        check("TRACE", list(input.trace, 2), "Agent 轨迹至少两步"),
        check("MEMORY", text(input.memory) || record(input.memory), "记忆范围/内容非空"),
        check("OUTPUT", text(input.output) || record(input.output), "Agent 输出非空"),
      ];
    }
    case "workflow-factory": {
      const graph = record(input.graph) ? input.graph : {};
      return [
        check("GRAPH", list(graph.nodes, 4), "Workflow 至少四个节点"),
        check("TRACE", list(input.trace, 4), "执行轨迹非空"),
        check("BRANCH", text(input.branch), "分支配置非空"),
        check("RECOVERY", text(input.recovery), "失败恢复非空"),
        check("VALIDATION", text(input.validation), "最终验证非空"),
      ];
    }
  }
}

export async function validateBossChallenge(worldId: string, input: BossChallengeInput, context: { runId?: string; timestamp?: string } = {}): Promise<BossChallengeResult> {
  const spec = phase5BossChallenge(worldId);
  if (!spec) throw new Error(`PHASE5_BOSS_NOT_FOUND:${worldId}`);
  const normalizedWorld = spec.worldId;
  const requestHash = await sha256Json({ worldId: normalizedWorld, input });
  const identityChecks = [
    check("CHALLENGE_ID", input.challengeId === `phase5-boss-${normalizedWorld}`, "挑战 ID 属于当前 Boss"),
    check("INDEPENDENT_INPUT", input.independentInput === true, "输入明确标记为独立挑战"),
    check("SCENARIO", text(input.scenario) && input.scenario !== spec.trainingScenarioId, "场景不同于训练样例"),
  ];
  const checks = [...identityChecks, ...worldChecks(normalizedWorld, input)];
  const valid = checks.every(item => item.passed);
  const runId = context.runId ?? `boss-${normalizedWorld}-${requestHash.slice(0, 12)}`;
  const semanticOutputHash = await sha256Json({ worldId: normalizedWorld, accepted: valid, checks: checks.map(item => ({ id: item.id, passed: item.passed })), artifactType: spec.artifactType });
  if (!valid) return { valid: false, worldId: normalizedWorld, runId, requestHash, semanticOutputHash, errorCode: checks.find(item => !item.passed)?.id ?? "BOSS_VALIDATION_FAILED", checks };
  const artifactContent = { worldId: normalizedWorld, challengeId: input.challengeId, scenario: input.scenario, checks, requestHash, semanticOutputHash, timestamp: context.timestamp ?? new Date().toISOString() };
  const artifactHash = await sha256Json(artifactContent, ["timestamp"]);
  return { valid: true, worldId: normalizedWorld, runId, requestHash, semanticOutputHash, artifactHash, checks, artifact: { type: spec.artifactType, content: artifactContent as unknown as LabValue } };
}

export const PHASE5_BOSS_WORLD_COUNT = PHASE5_BOSS_CHALLENGES.length;
