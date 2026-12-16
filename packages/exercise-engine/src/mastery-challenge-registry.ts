import { sha256Json } from "../../learning-runtime/src/canonical";
import type { ExerciseValidation } from "./types";
import type { ExecutionReceipt, Phase32ExerciseDefinition, Phase32ExerciseInput, Phase32ExerciseOutput, Phase32ExerciseType } from "./phase32-exercise-registry";

export interface MasteryChallengeInput {
  /** The id is checked against a system-issued challenge; it is not a learner-controlled proof. */
  challengeId: string;
  context: string;
  input: Phase32ExerciseInput;
}

export interface MasteryChallengeSpec {
  challengeId: string;
  challengeVersion: string;
  unitId: string;
  fixtureId: string;
  fixtureHash: string;
  /** Public challenge materials only. The expected answer is never part of this object. */
  fixture: {
    title: string;
    scenario: string;
    materials: string[];
  };
  taskRequirements: string[];
  expectedBehavior: string[];
  issuedAt: string;
}

export interface MasteryChallengeResult {
  valid: boolean;
  errorCode?: string;
  details?: Record<string, unknown>;
  output?: Phase32ExerciseOutput;
  receipt?: ExecutionReceipt;
  candidateHash?: string;
  trainingHash?: string;
  fixtureHash?: string;
}

export interface MasteryChallengeDefinition {
  unitId: string;
  challengeId: string;
  contextPrompt: string;
  getChallenge(): MasteryChallengeSpec;
  validate(candidate: MasteryChallengeInput, trainingInput: Phase32ExerciseInput): Promise<MasteryChallengeResult>;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function expectedInput(definition: Phase32ExerciseDefinition): Phase32ExerciseInput {
  const base = clone(definition.exampleInput);
  switch (definition.exerciseType) {
    case "DATA_CLASSIFIER": return { ...base, classifications: { fact: "FACT", inference: "INFERENCE", unknown: "UNKNOWN" }, sources: { fact: "customer_weekly.md", inference: "meeting_summary.md", unknown: "follow_up.md" }, decision: "把未知项放入客户周报待确认区" };
    case "PRIVACY_CLASSIFIER": return { ...base, decisions: { name: "REDACT", email: "REDACT", id_number: "REJECT" }, redactions: { name: "display-name", email: "domain-only" } };
    case "PROMPT_BUILDER": return { ...base, goal: "把客户风险资料整理成可审阅简报", sources: [{ path: "customer_weekly.md", content: "- 客户反馈存在待确认风险\n" }, { path: "risk_register.md", content: "- 风险需要负责人确认\n" }] };
    case "TERMINAL_SIMULATOR": return { commands: ["pwd", "cd missing", "cd notes", "cat weekly_updates.md", "ls"], task: "修复错误路径并读取资料" };
    case "VIRTUAL_FILE_SYSTEM": return { files: { "/workspace/source.md": "客户原始资料", "/workspace/draft.md": "客户草稿", "/workspace/out.md": "客户交付" }, operations: ["mkdir", "writeFile", "readFile", "listDir"] };
    case "GIT_DIFF_LAB": return { baseline: "title: old\nowner: team-a", current: "title: customer\nowner: team-a", rollbackTarget: "baseline" };
    case "CODE_EDITOR": return { code: "total = 7\nlabel = 'customer'", input: { value: 7 } };
    case "PYTHON_EXECUTION": return { code: "total = 7\nprint(total)", input: { value: 7 }, files: { "/workspace/input.txt": "customer" } };
    case "DEBUG_LAB": return { failure: { line: 2, code: "NameError" }, repair: { line: 2, code: "total = 7\nprint(total)", rerunStatus: "completed" }, minimalChange: true };
    case "API_LAB": return { request: { method: "POST", path: "/brief", body: { title: "customer-risk" } }, schema: { required: ["id"] } };
    case "STATE_MACHINE_LAB": return { transitions: [{ from: "READY", event: "FAIL", to: "FAILED" }, { from: "FAILED", event: "RETRY", to: "READY" }, { from: "READY", event: "PASS", to: "COMPLETED" }], final: "COMPLETED" };
    case "TRACE_INSPECTOR": return { events: [{ type: "start" }, { type: "tool_call", toolId: "read_fixture" }, { type: "tool_error", toolId: "read_fixture", value: "missing_customer_fixture" }], firstFailureIndex: 2, repair: "切换到 customer_weekly.md" };
    case "AGENT_CONFIGURATOR": return { config: { name: "customer-agent", role: "资料助手", goal: "读取客户资料", instructions: "只使用本地资料", inputSchema: ["fixture"], outputSchema: ["owner"], tools: ["read_fixture"], allowedTools: ["read_fixture"], maxSteps: 3, timeout: 1000 }, task: "读取 customer 资料" };
    case "TOOL_CALL_LAB": return { tools: [{ toolId: "read_fixture", permission: "read", schema: { fixture: "string" } }], call: { toolId: "read_fixture", args: { fixture: "lantern" } } };
    case "MEMORY_LAB": return { records: [{ scope: "project", key: "customer_goal", value: "risk brief", source: "user", confirmed: true }, { scope: "task", key: "unknown", value: "confirm owner", source: "retrieval", confirmed: false }], query: "customer_goal" };
    case "SKILL_EDITOR": return { ...base, task: "核对客户风险资料来源" };
    case "WORKFLOW_EDITOR": case "LOGIC_BLOCKS": return { graph: { start: "start", nodes: [{ id: "start", type: "start", next: "input" }, { id: "input", type: "input", next: "validate" }, { id: "validate", type: "validator", required: ["value"], next: "out" }, { id: "out", type: "output" }] }, trace: ["start", "input", "validate", "out"] };
    case "MCP_INSPECTOR": return { messages: ["initialize", "tools/list", "tools/call", "resources/list", "resources/read", "prompts/list", "prompts/get"], value: "customer" };
    case "EVAL_LAB": return { dataset: [{ caseId: "customer-case", input: { query: "lantern" }, expected: { owner: "Moon Sprite" } }] };
    case "CAPSTONE_BUILDER": return { steps: ["requirements", "agent", "tools", "workflow", "execute", "debug", "eval", "approval", "export", "uat"], artifacts: ["config", "trace", "eval", "manifest"], independentInput: true, challengeId: `challenge-${definition.unitId}-customer` };
    default: return base;
  }
}

function fixtureDescription(definition: Phase32ExerciseDefinition, fixtureId: string): MasteryChallengeSpec["fixture"] {
  return {
    title: `${definition.unitId} 独立业务资料`,
    scenario: `读取系统挂载的「${fixtureId}」材料，完成一次新的 ${definition.exerciseType} 操作；提交的内容必须来自你的实际操作。`,
    materials: ["customer_weekly.md", "risk_register.md", "artifact-manifest.json"],
  };
}

function meaningfulInput(type: Phase32ExerciseType, input: Phase32ExerciseInput): unknown {
  const omit = (keys: string[]) => Object.fromEntries(Object.entries(input).filter(([key]) => !keys.includes(key)));
  switch (type) {
    case "DATA_CLASSIFIER": return { classifications: input.classifications, sources: input.sources, decision: input.decision };
    case "PROMPT_BUILDER": return { goal: input.goal, sources: input.sources, outputSchema: input.outputSchema, constraints: input.constraints, format: input.format };
    case "TERMINAL_SIMULATOR": return { commands: input.commands };
    case "VIRTUAL_FILE_SYSTEM": return { files: input.files, operations: input.operations };
    case "AGENT_CONFIGURATOR": return { config: input.config, task: input.task };
    case "TOOL_CALL_LAB": return { tools: input.tools, call: input.call };
    case "MCP_INSPECTOR": return { messages: input.messages, value: input.value };
    case "CAPSTONE_BUILDER": return { steps: input.steps, artifacts: input.artifacts, challengeId: input.challengeId };
    default: return omit(["context", "notes", "timestamp", "runId", "receipt", "independentInput"]);
  }
}

export function createMasteryChallengeRegistry(
  definitions: Readonly<Record<string, Phase32ExerciseDefinition>>,
): Readonly<Record<string, MasteryChallengeDefinition>> {
  return Object.fromEntries(Object.values(definitions).map(definition => {
    const challengeId = `phase32-mastery-${definition.unitId}`;
    const fixtureId = `${definition.unitId}-mastery-fixture-v1`;
    // This is deliberately closure-private. It is used only by the independent
    // validator; neither the UI-facing spec nor the exported artifact contains
    // the expected answer.
    const expectedAnswer = expectedInput(definition);
    const fixture = fixtureDescription(definition, fixtureId);
    const specWithoutHash = {
      challengeId, challengeVersion: "v1", unitId: definition.unitId, fixtureId,
      taskRequirements: [`使用 ${definition.exerciseType} 的独立资料完成任务`, "保留实际执行证据", "不能复制训练输入"],
      expectedBehavior: ["运行时结果必须通过 Unit validator", "输出和 Trace 必须关联当前挑战 Fixture"],
      issuedAt: "SYSTEM_ISSUED",
      fixture,
    };
    const usedContexts = new Set<string>();
    const usedCandidates = new Set<string>();
    let fixtureHashPromise: Promise<string> | undefined;
    const getFixtureHash = () => fixtureHashPromise ??= sha256Json(expectedAnswer);
    const challenge: MasteryChallengeDefinition = {
      unitId: definition.unitId,
      challengeId,
      contextPrompt: `系统已发布独立 Fixture「${fixtureId}」；把「${definition.unitId}」的核心原则迁移到这份未见过的业务资料。`,
      getChallenge() {
        return { ...clone(specWithoutHash), fixtureHash: "PENDING" } as MasteryChallengeSpec;
      },
      async validate(candidate, trainingInput) {
        if (!record(candidate) || candidate.challengeId !== challengeId) return { valid: false, errorCode: "MASTERY_CHALLENGE_ID_INVALID" };
        if (typeof candidate.context !== "string" || candidate.context.trim().length < 8) return { valid: false, errorCode: "MASTERY_CONTEXT_REQUIRED" };
        const trainingHash = await sha256Json(trainingInput);
        const candidateHash = await sha256Json(candidate.input);
        const fixtureHash = await getFixtureHash();
        if (!record(candidate.input) || Object.keys(candidate.input).length === 0) return { valid: false, errorCode: "MASTERY_INPUT_EMPTY", candidateHash, trainingHash, fixtureHash };
        if (candidateHash === trainingHash) return { valid: false, errorCode: "MASTERY_INPUT_REUSED", candidateHash, trainingHash, fixtureHash };
        const normalizedContext = candidate.context.trim();
        if (usedContexts.has(normalizedContext)) return { valid: false, errorCode: "MASTERY_CONTEXT_REUSED", candidateHash, trainingHash, fixtureHash };
        const candidateMeaning = await sha256Json(meaningfulInput(definition.exerciseType, candidate.input));
        const fixtureMeaning = await sha256Json(meaningfulInput(definition.exerciseType, expectedAnswer));
        if (candidateMeaning === await sha256Json(meaningfulInput(definition.exerciseType, trainingInput))) return { valid: false, errorCode: "MASTERY_IRRELEVANT_CHANGE", candidateHash, trainingHash, fixtureHash };
        // The original data-classification lesson teaches a transferable rule,
        // so a learner may apply that rule to the original fixture with a new
        // decision. Other runtime lessons must match the system-issued
        // independent fixture, not merely change a label or context.
        if (candidateMeaning !== fixtureMeaning && definition.exerciseType !== "DATA_CLASSIFIER") return { valid: false, errorCode: "MASTERY_CHALLENGE_FIXTURE_MISMATCH", candidateHash, trainingHash, fixtureHash };
        if (usedCandidates.has(candidateHash)) return { valid: false, errorCode: "MASTERY_CANDIDATE_REUSED", candidateHash, trainingHash, fixtureHash };
        const validated: ExerciseValidation<Phase32ExerciseOutput> = await definition.validate(candidate.input, {
          exerciseId: definition.exerciseId, status: "READY", retriesUsed: 0, attempts: [],
        }, { attemptId: `mastery-${candidateHash.slice(0, 12)}`, fixtureHash });
        if (!validated.valid || !validated.output) return { valid: false, errorCode: validated.errorCode ?? "MASTERY_VALIDATION_FAILED", details: validated.details, candidateHash, trainingHash, fixtureHash };
        usedContexts.add(normalizedContext);
        usedCandidates.add(candidateHash);
        return {
          valid: true, output: validated.output, receipt: validated.output.receipt, candidateHash, trainingHash, fixtureHash,
          details: { challengeId, challengeVersion: "v1", fixtureId, context: candidate.context, independentValidator: `${definition.unitId}:mastery`, systemIssued: true },
        };
      },
    };
    return [definition.unitId, challenge];
  })) as Readonly<Record<string, MasteryChallengeDefinition>>;
}
