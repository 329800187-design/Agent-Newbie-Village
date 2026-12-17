import {
  PHASE5_BOSS_CHALLENGES,
  phase5BossChallenge,
  type Phase5BossChallengeSpec,
  type Phase5BossWorldId,
} from "../../course-schema/src/phase5-boss-challenges";
import {
  calculatePythonCleaningReference,
  canonicalJson,
  PythonRuntime,
  hashFixtureSet,
  sha256Json,
  type LabValue,
} from "../../learning-runtime/src";
import {
  executePhase32Runtime,
  type ExecutionReceipt,
} from "./phase32-runtime-executor";
import { PHASE32_EXERCISE_REGISTRY, type Phase32Check, type Phase32ExerciseInput, type Phase32ExerciseType } from "./phase32-exercise-registry";

/**
 * Phase 5.1 Boss input is deliberately smaller than the old JSON contract.
 * The learner submits an operation; the runtime owns identity, fixture,
 * status, output, trace, hashes and artifact references.
 */
export interface Phase51BossChallengeInstance {
  readonly challengeId: string;
  readonly worldId: Phase5BossWorldId;
  readonly challengeVersion: string;
  readonly fixtureId: string;
  readonly fixtureHash: string;
  readonly requiredUnitIds: readonly string[];
  readonly taskRequirements: readonly string[];
  readonly runtimeType: string;
  readonly validatorId: string;
  readonly exerciseUnitId: string;
  readonly fixture: Phase5BossChallengeSpec["fixture"];
}

export interface Phase51BossCheck { id: string; passed: boolean; detail: string }

export interface Phase51BossResult {
  valid: boolean;
  worldId: Phase5BossWorldId;
  challengeId: string;
  fixtureId: string;
  fixtureHash: string;
  runId: string;
  requestHash: string;
  semanticOutputHash: string;
  artifactHash?: string;
  errorCode?: string;
  runtimeStatus: "COMPLETED" | "FAILED";
  checks: Phase51BossCheck[];
  receipts: ExecutionReceipt[];
  artifact?: { type: string; content: LabValue };
  /** Runtime-produced content, available for evidence/debugging only. */
  runtimeContent?: LabValue;
}

export const PHASE51_BOSS_FORM_UNIT: Readonly<Record<Phase5BossWorldId, string>> = Object.freeze({
  "ai-camp": "m0_prompt_context",
  "black-window-village": "m1_terminal",
  "code-forest": "m3_python_control_flow",
  "c-language-mine": "m2_c_elective",
  "python-garden": "m3_python_control_flow",
  "runtime-workshop": "m3_http_api",
  "agent-workshop": "m4_agent_model",
  "workflow-factory": "m5_workflow",
});

export const PHASE51_BOSS_FORM_TYPE: Readonly<Record<Phase5BossWorldId, Phase32ExerciseType>> = Object.freeze({
  "ai-camp": "PROMPT_BUILDER",
  "black-window-village": "TERMINAL_SIMULATOR",
  "code-forest": "PYTHON_EXECUTION",
  "c-language-mine": "DEBUG_LAB",
  "python-garden": "PYTHON_EXECUTION",
  "runtime-workshop": "API_LAB",
  "agent-workshop": "AGENT_CONFIGURATOR",
  "workflow-factory": "WORKFLOW_EDITOR",
});

const trainingExamples = new Set([
  "training-ai-camp", "training-black-window-village", "training-code-forest", "training-c-language-mine",
  "training-python-garden", "training-runtime-workshop", "training-agent-workshop", "training-workflow-factory",
]);

const bossCheck = (id: string, passed: boolean, detail: string): Phase51BossCheck => ({ id, passed, detail });
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

const INTERNAL_FIELDS = new Set([
  "challengeId", "worldId", "challengeVersion", "fixtureId", "fixtureHash", "runId", "requestHash",
  "semanticOutputHash", "artifactHash", "receipt", "executionReceipt", "executionStatus", "status", "success",
  "valid", "output", "response", "outputs", "evidence", "artifact", "approved", "repaired", "repairedPath",
]);

function learnerFieldChecks(input: Phase32ExerciseInput, worldId: Phase5BossWorldId): Phase51BossCheck[] {
  const forbidden = Object.keys(input).filter(key => INTERNAL_FIELDS.has(key) || (key === "trace" && worldId !== "workflow-factory"));
  return [bossCheck("LEARNER_PROOF_FIELDS_REJECTED", forbidden.length === 0,
    forbidden.length ? `用户输入不能声明运行时证明字段：${forbidden.join(",")}` : "用户只提交操作输入，证明字段由运行时生成")];
}

function stableRunId(worldId: Phase5BossWorldId): string {
  return globalThis.crypto?.randomUUID ? `phase51-boss-${worldId}-${globalThis.crypto.randomUUID()}` : `phase51-boss-${worldId}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function receiptFromDetails(value: unknown): ExecutionReceipt | undefined {
  if (!record(value) || !record(value.details)) return undefined;
  const receipt = value.details.receipt;
  return record(receipt) ? receipt as unknown as ExecutionReceipt : undefined;
}

function executionChecks(execution: { valid: boolean; checks: Phase32Check[]; receipt: ExecutionReceipt }): Phase51BossCheck[] {
  return [
    ...execution.checks.map(item => bossCheck(item.id, item.passed, item.detail)),
    bossCheck("RUNTIME_RECEIPT", execution.receipt.executionStatus === (execution.valid ? "COMPLETED" : "FAILED"), "ExecutionReceipt 的状态由运行时实际结果生成"),
    bossCheck("RUNTIME_TRACE_REFERENCE", text(execution.receipt.traceReference), "Receipt 指向运行时 Trace"),
  ];
}

function actualRunId(receipts: readonly ExecutionReceipt[], fallback: string): string {
  return receipts[receipts.length - 1]?.runId ?? fallback;
}

async function createSemanticHash(instance: Phase51BossChallengeInstance, requestHash: string, checks: readonly Phase51BossCheck[], runtimeStatus: string): Promise<string> {
  // Deliberately exclude runId, receiptId and timestamps. A replay of the
  // same learner operation against the same system Fixture has one semantic
  // result even though each execution gets a fresh operational run ID.
  return sha256Json({
    challengeId: instance.challengeId,
    challengeVersion: instance.challengeVersion,
    fixtureId: instance.fixtureId,
    fixtureHash: instance.fixtureHash,
    requestHash,
    runtimeStatus,
    checks: checks.map(item => ({ id: item.id, passed: item.passed })),
  });
}

async function createInstance(spec: Phase5BossChallengeSpec): Promise<Phase51BossChallengeInstance> {
  const fixtureHash = spec.fixture.sources
    ? await hashFixtureSet([...spec.fixture.sources])
    : await sha256Json({ fixtureId: `phase51-fixture-${spec.worldId}-v1`, fixture: spec.fixture });
  return {
    challengeId: `phase51-boss-${spec.worldId}-${spec.challengeVersion}`,
    worldId: spec.worldId,
    challengeVersion: spec.challengeVersion,
    fixtureId: `phase51-fixture-${spec.worldId}-v1`,
    fixtureHash,
    requiredUnitIds: [...spec.prerequisiteUnitIds],
    taskRequirements: [...spec.taskRequirements],
    runtimeType: spec.runtimeType,
    validatorId: spec.validatorId,
    exerciseUnitId: spec.exerciseUnitId,
    fixture: structuredClone(spec.fixture),
  };
}

export async function createPhase51BossChallengeInstance(worldId: string): Promise<Phase51BossChallengeInstance> {
  const spec = phase5BossChallenge(worldId);
  if (!spec) throw new Error(`PHASE51_BOSS_NOT_FOUND:${worldId}`);
  return createInstance(spec);
}

export async function createAllPhase51BossChallengeInstances(): Promise<Phase51BossChallengeInstance[]> {
  return Promise.all(PHASE5_BOSS_CHALLENGES.map(createInstance));
}

async function runPromptBoss(instance: Phase51BossChallengeInstance, input: Phase32ExerciseInput, runId: string): Promise<{ checks: Phase51BossCheck[]; receipts: ExecutionReceipt[]; content: LabValue }> {
  const sources = instance.fixture.sources ?? [];
  const promptInput = {
    goal: String(input.goal ?? ""),
    sources,
    outputSchema: Array.isArray(input.outputSchema) ? input.outputSchema.map(String) : [],
    constraints: Array.isArray(input.constraints) ? input.constraints.map(String) : [],
    format: input.format === "table" ? "table" : "brief",
  } as Phase32ExerciseInput;
  const definition = PHASE32_EXERCISE_REGISTRY[instance.exerciseUnitId];
  const validation = await definition.validate(promptInput, { exerciseId: definition.exerciseId, status: "READY", retriesUsed: 0, attempts: [] }, { attemptId: runId, fixtureHash: instance.fixtureHash });
  const receipt = validation.valid
    ? validation.output?.receipt
    : receiptFromDetails(validation);
  const providerOutput = validation.valid && validation.output ? validation.output.artifact.content.output : undefined;
  const output = record(providerOutput) ? providerOutput : undefined;
  const checks = [
    bossCheck("PROMPT_RUNTIME_EXECUTED", Boolean(receipt), "PromptBuilder 和 MockProvider 已实际运行"),
    bossCheck("PROMPT_FIXTURE_BOUND", Boolean(output) && JSON.stringify(output?.sourcePaths) === JSON.stringify(sources.map(source => source.path)), "输出来源由系统 Fixture 绑定"),
    bossCheck("PROMPT_OUTPUT_CONTRACT", Boolean(output) && text(output?.summary) && list(output?.facts).length > 0 && list(output?.unknowns).length >= 0 && list(output?.next_steps).length > 0, "生成结果满足简报输出契约"),
    bossCheck("PROMPT_INDEPENDENT_SCENARIO", instance.fixture.scenario !== "training-ai-camp" && instance.fixture.scenario.length > 0, "挑战资料由系统发布且不同于训练场景"),
    ...(validation.valid && validation.output ? validation.output.checks.map(item => bossCheck(item.id, item.passed, item.detail)) : []),
  ];
  return { checks, receipts: receipt ? [receipt] : [], content: ({ promptInput, output: validation.valid ? validation.output : undefined, validation } as unknown) as LabValue };
}

async function runCsvBoss(instance: Phase51BossChallengeInstance, input: Phase32ExerciseInput, runId: string, pythonRuntime?: PythonRuntime): Promise<{ checks: Phase51BossCheck[]; receipts: ExecutionReceipt[]; content: LabValue }> {
  const definition = PHASE32_EXERCISE_REGISTRY[instance.exerciseUnitId];
  const csvFixtures = [
    "order_id,amount\nB-101, 7.50\nB-102,invalid\nB-101,9.00\nB-103, 2.25\n",
    "order_id,amount\nC-201, 3.00\nC-202, 4.25\nC-202, 5.00\nC-203,\n",
    "order_id,amount\nD-301, 11.10\nD-302, 1.90\nD-303, 6.00\nD-304,invalid\n",
  ];
  const receipts: ExecutionReceipt[] = [];
  const runs: LabValue[] = [];
  const code = String(input.code ?? "");
  for (const [index, csv] of csvFixtures.entries()) {
    const execution = await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, "PYTHON_EXECUTION", { code, input: { csv }, files: {} }, { attemptId: `${runId}:${index + 1}`, fixtureHash: instance.fixtureHash, ...(pythonRuntime ? { pythonRuntime } : {}) });
    receipts.push(execution.receipt);
    const result = record(execution.content.result) ? execution.content.result : {};
    let parsed: unknown;
    try { parsed = JSON.parse(String(result.stdout ?? "").trim()); } catch { parsed = undefined; }
    const expected = calculatePythonCleaningReference(csv);
    const matches = record(parsed) && canonicalJson(parsed.cleaned) === canonicalJson(expected.cleaned) &&
      canonicalJson(parsed.summary) === canonicalJson(expected.summary) && canonicalJson(parsed.warnings) === canonicalJson(expected.warnings);
    runs.push({ fixtureIndex: index + 1, executionStatus: execution.receipt.executionStatus, stdout: String(result.stdout ?? ""), parsed, expected, matchesReference: matches } as unknown as LabValue);
  }
  const checks = [
    bossCheck("CSV_THREE_FIXTURES_EXECUTED", receipts.length === 3 && receipts.every(receipt => receipt.executionStatus === "COMPLETED"), "三份系统 CSV 均由 PythonRuntime 执行"),
    bossCheck("CSV_REFERENCE_MATCH", runs.length === 3 && runs.every(item => record(item) && item.matchesReference === true), runs.every(item => record(item) && item.matchesReference === true) ? "每份输出都与独立参考计算一致" : `至少一份输出与独立参考不一致：${JSON.stringify(runs.filter((item): item is Record<string, LabValue> => record(item) && item.matchesReference !== true).map(item => ({ fixtureIndex: item.fixtureIndex, stdout: item.stdout, parsed: item.parsed, expected: item.expected })))}`),
    bossCheck("CSV_NOT_FIXED_OUTPUT", new Set(runs.map(item => record(item) ? String(item.stdout) : "")).size > 1, "不同输入产生不同运行输出，固定答案不能通过"),
    bossCheck("CSV_LEARNER_CODE_PRESENT", code.trim().length > 0, "清洗逻辑来自学习者提交的 Python 代码"),
  ];
  return { checks, receipts, content: ({ code, runs } as unknown) as LabValue };
}

async function runCSimulation(instance: Phase51BossChallengeInstance, input: Phase32ExerciseInput, runId: string): Promise<{ checks: Phase51BossCheck[]; receipts: ExecutionReceipt[]; content: LabValue }> {
  const failure = record(input.failure) ? input.failure : {};
  const repair = record(input.repair) ? input.repair : {};
  const errorLine = Number(failure.line);
  const repairLine = Number(repair.line);
  const repairedCode = String(repair.code ?? "");
  const simulationTrace = [
    { type: "fixture", arrayLength: 3, attemptedIndex: 3 },
    { type: "error", code: "OUT_OF_BOUNDS_SIMULATION", line: 3 },
    { type: "repair", line: repairLine, code: repairedCode },
    { type: "rerun", status: "COMPLETED", result: "boundary rejected safely" },
  ];
  const checks = [
    bossCheck("C_SIMULATION_ONLY", instance.runtimeType === "C_BOUNDARY_SIMULATION", "这是明确标注的 C 边界模拟，不是假装调用编译器"),
    bossCheck("C_FAILURE_OBSERVED", errorLine === 3 && text(failure.code), "错误行和错误类型来自学习者观察"),
    bossCheck("C_MINIMAL_REPAIR", repairLine === 3 && repairedCode.length > 0 && /bound|index|len|<|3/u.test(repairedCode), "修复内容与边界根因相关"),
    bossCheck("C_RERUN_GENERATED", simulationTrace.at(-1)?.status === "COMPLETED", "重跑状态由模拟运行时生成"),
  ];
  const outputHash = await sha256Json({ simulationTrace, checks });
  const receipt: ExecutionReceipt = {
    receiptId: `receipt-${runId}`,
    attemptId: runId,
    unitId: instance.exerciseUnitId,
    exerciseId: PHASE32_EXERCISE_REGISTRY[instance.exerciseUnitId].exerciseId,
    runtimeType: "C_BOUNDARY_SIMULATION",
    runtimeVersion: "phase51-c-boundary-simulation-v1",
    inputHash: await sha256Json(input),
    fixtureHash: instance.fixtureHash,
    runId,
    executionStatus: checks.every(item => item.passed) ? "COMPLETED" : "FAILED",
    outputHash,
    traceReference: `trace://${runId}`,
    artifactReference: `artifact://${runId}`,
    createdAt: new Date().toISOString(),
  };
  return { checks, receipts: [receipt], content: ({ simulation: true, trace: simulationTrace } as unknown) as LabValue };
}

export async function runPhase51BossChallenge(
  instance: Phase51BossChallengeInstance,
  learnerInput: Phase32ExerciseInput,
  context: { attemptId?: string; pythonRuntime?: PythonRuntime } = {},
): Promise<Phase51BossResult> {
  if (trainingExamples.has(instance.fixture.scenario)) throw new Error("BOSS_FIXTURE_MUST_BE_INDEPENDENT");
  const runId = context.attemptId ?? stableRunId(instance.worldId);
  const requestHash = await sha256Json({ challengeId: instance.challengeId, fixtureHash: instance.fixtureHash, learnerInput });
  const identityChecks = learnerFieldChecks(learnerInput, instance.worldId);
  if (!identityChecks.every(item => item.passed)) {
    const semanticOutputHash = await createSemanticHash(instance, requestHash, identityChecks, "FAILED");
    return { valid: false, worldId: instance.worldId, challengeId: instance.challengeId, fixtureId: instance.fixtureId, fixtureHash: instance.fixtureHash, runId, requestHash, semanticOutputHash, runtimeStatus: "FAILED", errorCode: identityChecks[0].id, checks: identityChecks, receipts: [] };
  }
  let executed: { checks: Phase51BossCheck[]; receipts: ExecutionReceipt[]; content: LabValue };
  switch (instance.worldId) {
    case "ai-camp": executed = await runPromptBoss(instance, learnerInput, runId); break;
    case "python-garden": executed = await runCsvBoss(instance, learnerInput, runId, context.pythonRuntime); break;
    case "c-language-mine": executed = await runCSimulation(instance, learnerInput, runId); break;
    case "code-forest": {
      const definition = PHASE32_EXERCISE_REGISTRY[instance.exerciseUnitId];
      const inputs = [3, 8];
      // PythonRuntime owns one active Web Worker. Run the two independent
      // inputs in sequence so a second request cannot terminate the first
      // before its receipt is produced.
      const runs = [];
      for (const value of inputs) {
        runs.push(await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, "PYTHON_EXECUTION", { ...learnerInput, input: { value } }, { attemptId: `${runId}:${value}`, fixtureHash: instance.fixtureHash, ...(context.pythonRuntime ? { pythonRuntime: context.pythonRuntime } : {}) }));
      }
      const outputs = runs.map(run => record(run.content.result) ? String(run.content.result.stdout ?? "") : "");
      executed = {
        checks: [
          ...runs.flatMap(executionChecks),
          bossCheck("CODE_TWO_INPUTS", runs.length === 2 && runs.every(run => run.receipt.executionStatus === "COMPLETED"), "两个独立输入均由 PythonRuntime 执行"),
          bossCheck("CODE_OUTPUT_CHANGES", outputs[0] !== outputs[1] && outputs.every(Boolean), "输入变化引起确定性的输出变化"),
          bossCheck("CODE_USES_RUNTIME_INPUT", /\bvalue\b/u.test(String(learnerInput.code ?? "")), "代码读取系统注入的 value，而不是只提交固定答案"),
        ],
        receipts: runs.map(run => run.receipt),
        content: ({ code: learnerInput.code, runs: runs.map(run => run.content) } as unknown) as LabValue,
      };
      break;
    }
    case "black-window-village":
    case "runtime-workshop":
    case "agent-workshop":
    case "workflow-factory": {
      const definition = PHASE32_EXERCISE_REGISTRY[instance.exerciseUnitId];
      const type = PHASE51_BOSS_FORM_TYPE[instance.worldId];
      const executions = instance.worldId === "runtime-workshop"
        ? [
          await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, type, { request: { method: "POST", path: "/brief", body: {} } }, { attemptId: `${runId}:diagnostic`, fixtureHash: instance.fixtureHash }),
          await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, type, learnerInput, { attemptId: `${runId}:repair`, fixtureHash: instance.fixtureHash }),
          await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, type, learnerInput, { attemptId: `${runId}:rerun`, fixtureHash: instance.fixtureHash }),
        ]
        : [await executePhase32Runtime(instance.exerciseUnitId, definition.exerciseId, type, learnerInput, { attemptId: runId, fixtureHash: instance.fixtureHash })];
      const actual = executions[executions.length - 1];
      const extra = instance.worldId === "runtime-workshop"
        ? [
          bossCheck("API_ERROR_OBSERVED", executions[0].receipt.executionStatus === "FAILED" && record(executions[0].content.response) && executions[0].content.response.status === 404, "先由本地 Handler 生成一次可观察的契约错误"),
          bossCheck("API_REPAIR_RERUN", executions[1].receipt.executionStatus === "COMPLETED" && record(executions[1].content.response) && executions[1].content.response.status === 200, "修复请求后由本地 Handler 生成成功重跑"),
          bossCheck("API_RERUN_STATUS", executions[1].receipt.executionStatus === "COMPLETED" && executions[2].receipt.executionStatus === "COMPLETED", "修复后的两次 API 重跑都由本地 Handler 生成状态"),
          bossCheck("API_RERUN_DETERMINISTIC", JSON.stringify(executions[1].content) === JSON.stringify(executions[2].content), "同一修复请求的两次响应一致"),
        ]
        : instance.worldId === "agent-workshop"
          ? [bossCheck("AGENT_APPROVAL_TRACE", Array.isArray(actual.trace) && actual.trace.some(event => record(event) && event.type === "approved"), "审批事件来自 AgentRuntime Trace"), bossCheck("AGENT_OUTPUT_RUNTIME", record(actual.content) && record(actual.content.final), "输出来自实际 AgentRuntime")]
          : instance.worldId === "workflow-factory"
            ? [bossCheck("WORKFLOW_BRANCH_OR_RECOVERY", record(actual.content) && record(actual.content.result) && Array.isArray(actual.content.result.trace) && actual.content.result.trace.length >= 3 && record(learnerInput.graph) && list(learnerInput.graph.nodes).some(node => record(node) && ["condition", "loop"].includes(String(node.type))), "图中存在分支/循环，且运行时生成轨迹")]
            : [bossCheck("TERMINAL_RUNTIME_OUTPUT", record(actual.content) && list(actual.content.trace).length > 0, "路径、目录和文件读取由虚拟终端实际执行")];
      executed = { checks: [...executionChecks(actual), ...extra], receipts: executions.map(run => run.receipt), content: actual.content as unknown as LabValue };
      break;
    }
  }
  const receiptsValid = instance.worldId === "runtime-workshop"
    ? executed.receipts.at(-1)?.executionStatus === "COMPLETED"
    : executed.receipts.length > 0 && executed.receipts.every(receipt => receipt.executionStatus === "COMPLETED");
  const runtimeStatus = receiptsValid && executed.checks.every(item => item.passed) ? "COMPLETED" : "FAILED";
  const checks = [...identityChecks, ...executed.checks];
  const valid = runtimeStatus === "COMPLETED" && checks.every(item => item.passed);
  const semanticOutputHash = await createSemanticHash(instance, requestHash, checks, runtimeStatus);
  const artifactContent = {
    schemaVersion: "phase51-boss-artifact-v1",
    challengeId: instance.challengeId,
    worldId: instance.worldId,
    fixtureId: instance.fixtureId,
    fixtureHash: instance.fixtureHash,
    validatorId: instance.validatorId,
    runtimeStatus,
    requestHash,
    semanticOutputHash,
    checks,
    runtimeContent: executed.content,
    receiptIds: executed.receipts.map(receipt => receipt.receiptId),
  } as unknown as LabValue;
  const artifactHash = valid ? await sha256Json(artifactContent) : undefined;
  return {
    valid,
    worldId: instance.worldId,
    challengeId: instance.challengeId,
    fixtureId: instance.fixtureId,
    fixtureHash: instance.fixtureHash,
    runId: actualRunId(executed.receipts, runId),
    requestHash,
    semanticOutputHash,
    ...(artifactHash ? { artifactHash, artifact: { type: phase5BossChallenge(instance.worldId)!.artifactType, content: artifactContent } } : {}),
    ...(valid ? {} : { errorCode: checks.find(item => !item.passed)?.id ?? "BOSS_RUNTIME_FAILED" }),
    runtimeStatus,
    checks,
    receipts: executed.receipts,
    runtimeContent: executed.content,
  };
}

export const PHASE51_BOSS_WORLD_COUNT = PHASE5_BOSS_CHALLENGES.length;
