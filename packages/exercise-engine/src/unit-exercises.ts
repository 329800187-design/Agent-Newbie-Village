import type { ExerciseDefinition } from "./types";
import { CORE_UNIT_IDS } from "../../course-schema/src/phase31-curriculum";
import { ExerciseEngine } from "./engine";

export interface CoreExerciseInput {
  answer: string;
  evidence?: string;
  repair?: string;
}

export interface CoreExerciseOutput {
  unitId: string;
  exerciseId: string;
  accepted: boolean;
  artifactType: string;
  normalizedAnswer: string;
}

export interface CoreExerciseDefinition extends ExerciseDefinition<CoreExerciseInput, CoreExerciseOutput> {
  unitId: string;
  requiredEvidence: string;
  validInput: CoreExerciseInput;
}

interface ExerciseSeed {
  evidence: string;
  artifactType: string;
  validAnswer: string;
}

const SEEDS: Record<string, ExerciseSeed> = {
  m0_ai_boundary: { evidence: "source-boundary", artifactType: "claim-audit", validAnswer: "保留来源支持的事实，并把未知项标记为待确认。" },
  m0_privacy: { evidence: "privacy-minimization", artifactType: "privacy-decision-log", validAnswer: "只保留任务所需字段并先脱敏。" },
  m0_agent_map: { evidence: "agent-boundary", artifactType: "agent-boundary-map", validAnswer: "模型决定，工具执行，验证器检查，artifact 保存证据。" },
  m0_prompt_context: { evidence: "output-contract", artifactType: "prompt-run-evidence", validAnswer: "目标、资料、约束、output_schema 和 format 一起构成请求。" },
  m0_verify: { evidence: "source-review", artifactType: "source-review", validAnswer: "每个事实分别回查来源，冲突项退回并保留未知项。" },
  m1_terminal: { evidence: "path-evidence", artifactType: "terminal-transcript", validAnswer: "用 pwd 核对当前目录，用相对和绝对路径读取同一文件。" },
  m1_files: { evidence: "file-boundary", artifactType: "file-layout-check", validAnswer: "源资料、draft 和 out 文件分开，源文件保持原文。" },
  m1_git: { evidence: "version-diff", artifactType: "change-record", validAnswer: "先保存基线，再查看差异，必要时回滚到基线。" },
  m1_artifact: { evidence: "artifact-hash", artifactType: "artifact-manifest", validAnswer: "用 runId、semantic hash 和 file hash 关联导出作品。" },
  m2_state: { evidence: "state-transition", artifactType: "state-table", validAnswer: "状态由当前输入和事件重新计算，清空结构后回到未就绪。" },
  m2_control_flow: { evidence: "branch-order", artifactType: "branch-test-table", validAnswer: "先检查资料，再检查结构，最后才进入生成分支。" },
  m2_function_io: { evidence: "function-contract", artifactType: "function-call-log", validAnswer: "函数对成功和错误都返回可检查的结构。" },
  m2_trace: { evidence: "trace-repair", artifactType: "execution-trace", validAnswer: "按 runId 关联失败、诊断、修复和重试成功。" },
  m3_python_basics: { evidence: "python-type", artifactType: "python-variable-check", validAnswer: "金额使用数字类型，文本使用字符串类型。" },
  m3_data_json: { evidence: "json-contract", artifactType: "json-contract", validAnswer: "JSON 使用双引号并包含 id、amount、source。" },
  m3_python_control_flow: { evidence: "control-flow", artifactType: "control-flow-trace", validAnswer: "循环跳过坏记录并继续统计有效记录。" },
  m3_tool_function: { evidence: "function-output", artifactType: "function-contract", validAnswer: "clean_record 对正常和错误输入都返回结构化结果。" },
  m3_script: { evidence: "script-boundary", artifactType: "script-run-plan", validAnswer: "读取、清洗、统计、写出按顺序执行且不覆盖输入。" },
  m3_runtime: { evidence: "runtime-status", artifactType: "runtime-record", validAnswer: "先判断 status，再读取 stdout、stderr 和输出完整性。" },
  m3_debug: { evidence: "debug-evidence", artifactType: "debug-repair-log", validAnswer: "先复现并记录行号，再做最小修改和回归。" },
  m3_http_api: { evidence: "api-contract", artifactType: "api-contract", validAnswer: "同时检查请求字段、响应状态码和响应 JSON。" },
  m4_agent_model: { evidence: "agent-config", artifactType: "agent-config", validAnswer: "配置目标、输入输出 schema、max steps 和失败策略。" },
  m4_tool_call: { evidence: "tool-schema", artifactType: "tool-call-log", validAnswer: "先发现工具，再按 schema 生成合法参数。" },
  m4_loop: { evidence: "bounded-loop", artifactType: "agent-step-trace", validAnswer: "完成条件和 maxSteps 同时存在，超限时停止。" },
  m4_memory_rag: { evidence: "context-source", artifactType: "context-source-map", validAnswer: "记忆和检索片段标记来源、时间和确认状态。" },
  m4_agent_trace: { evidence: "trace-node", artifactType: "trace-inspection", validAnswer: "只根据可观察事件定位第一个失败节点。" },
  m4_agent_artifact: { evidence: "agent-manifest", artifactType: "agent-artifact-manifest", validAnswer: "manifest 列出配置、工具、轨迹和最终报告。" },
  m5_skill: { evidence: "skill-contract", artifactType: "skill-md", validAnswer: "SKILL.md 有 frontmatter、触发条件、流程、工具和安全边界。" },
  m5_workflow: { evidence: "workflow-graph", artifactType: "workflow-json", validAnswer: "从 START 可到达 OUTPUT，节点和连线通过结构校验。" },
  m5_executor_choice: { evidence: "executor-tradeoff", artifactType: "executor-decision", validAnswer: "固定步骤优先 Workflow，开放工具选择才使用 Agent。" },
};

function isInput(value: unknown): value is CoreExerciseInput {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && typeof (value as Record<string, unknown>).answer === "string";
}

function makeDefinition(unitId: string): CoreExerciseDefinition {
  const seed = SEEDS[unitId];
  if (!seed) throw new Error(`Missing Phase 3.1 exercise seed: ${unitId}`);
  const exerciseId = `phase31-${unitId}`;
  return {
    unitId,
    exerciseId,
    type: "guided-repair",
    inputSchema: { accepts: isInput },
    outputSchema: { accepts: (value: unknown): value is CoreExerciseOutput => value !== null && typeof value === "object" && (value as CoreExerciseOutput).accepted === true },
    initialState: { status: "READY" },
    async validate(input) {
      const normalized = input.answer.trim().replace(/\s+/g, " ");
      if (!normalized.includes(seed.evidence) || !input.evidence?.includes(seed.evidence)) {
        return { valid: false, errorCode: "REPAIR_REQUIRED", details: { unitId, expectedField: "evidence" } };
      }
      return { valid: true, output: { unitId, exerciseId, accepted: true, artifactType: seed.artifactType, normalizedAnswer: normalized } };
    },
    evidence: state => state.attempts,
    hint: () => "检查失败证据中的字段、顺序和来源；提示只给方向，不显示完整答案。",
    maxRetries: 2,
    completionRule: state => state.attempts.some(attempt => attempt.valid),
    requiredEvidence: seed.evidence,
    validInput: { answer: `${seed.validAnswer} evidence=${seed.evidence}`, evidence: seed.evidence, repair: "完成一次最小修复后重试" },
  };
}

export const CORE_UNIT_EXERCISES: Record<string, CoreExerciseDefinition> = Object.fromEntries(
  CORE_UNIT_IDS.map(unitId => [unitId, makeDefinition(unitId)])
);

export function createCoreExerciseEngine() {
  const engine = new ExerciseEngine<CoreExerciseOutput>();
  for (const definition of Object.values(CORE_UNIT_EXERCISES)) engine.register(definition);
  return engine;
}
