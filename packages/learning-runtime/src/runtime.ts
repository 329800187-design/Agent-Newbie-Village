import { computeArtifactHashes, sha256Text } from "./canonical";
import { hashFixtureSet } from "./fixtures";
import { MockProvider, validateProviderResult } from "./mock-provider";
import { PromptBuilder, REQUIRED_OUTPUT_FIELDS } from "./prompt-builder";
import { browserStorage, MemoryStorage } from "./storage";
import type {
  ArtifactBundle,
  ArtifactManifest,
  PromptInput,
  ProviderResult,
  RepairRecord,
  RunRecord,
  RuntimeState,
  StorageLike,
  ValidatorResult,
} from "./types";

export const PROTOTYPE_STORAGE_KEY = "agent-village-phase2-prototype-v1";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function initialState(): RuntimeState {
  return {
    schemaVersion: "phase2-prototype-v1",
    attemptId: newId("attempt"),
    scenarioId: "work-brief-structured-summary",
    status: "IN_PROGRESS",
    exposedPrerequisites: [],
    formalMastery: {},
    runs: [],
    repairs: [],
    completion: { prototypeCompleted: false, rewardCount: 0 },
    prototypeProgress: { currentUnitId: "m0_prompt_context", completedUnitIds: [] },
  };
}

export class LearningRuntime {
  private state: RuntimeState;
  private readonly storage?: StorageLike;
  private readonly provider: MockProvider;

  constructor(options: { storage?: StorageLike; providerVersion?: string } = {}) {
    this.storage = options.storage ?? browserStorage();
    this.provider = new MockProvider(options.providerVersion ?? "mock-provider-v1");
    this.state = this.loadState();
  }

  getState(): RuntimeState {
    return clone(this.state);
  }

  exposePrerequisites(unitIds: string[]): void {
    const next = clone(this.state);
    next.exposedPrerequisites = [...new Set([...next.exposedPrerequisites, ...unitIds])];
    this.persist(next);
    this.state = next;
  }

  async run(input: PromptInput, options: { injectMissingSchema?: boolean } = {}) {
    const fixtureHash = await hashFixtureSet(input.sources);
    const built = await PromptBuilder.build(input, fixtureHash, this.provider.providerVersion);
    const request = options.injectMissingSchema ? { ...built.request, output_schema: undefined } : built.request;
    const provider = await this.provider.run(request, newId("run"));
    const validator = validateProviderResult(provider);
    const previousFailed = this.state.runs.at(-1);
    const next = clone(this.state);
    const record: RunRecord = {
      runId: provider.runId,
      createdAt: nowIso(),
      request,
      readablePrompt: built.readablePrompt,
      provider,
      validator,
      errorCode: provider.errorCode,
      evidence: { requestHash: provider.requestHash, semanticOutputHash: provider.semanticOutputHash, errorCode: provider.errorCode },
      diagnosis: provider.errorCode === "OUTPUT_SCHEMA_MISSING"
        ? { code: "output-contract-missing", message: "目标存在，但输出结构没有提供。" }
        : undefined,
    };
    next.runs.push(record);
    if (previousFailed?.provider.errorCode === "OUTPUT_SCHEMA_MISSING" && validator.valid && input.outputSchema.length > 0) {
      const repair: RepairRecord = { repairId: newId("repair"), fromRunId: previousFailed.runId, action: "add_output_schema", createdAt: nowIso() };
      next.repairs.push(repair);
    }
    next.status = validator.valid ? "IN_PROGRESS" : "FAILED";
    this.persist(next);
    this.state = next;
    return { ...record, validator };
  }

  async exportArtifacts(runId: string): Promise<ArtifactBundle> {
    const run = this.state.runs.find((candidate) => candidate.runId === runId);
    if (!run) throw new Error("RUN_NOT_FOUND");
    const semanticOutputHash = run.provider.semanticOutputHash;
    const trace = {
      schemaVersion: "phase2-trace-v1",
      scenario: this.state.scenarioId,
      provider: "MockProvider",
      providerVersion: run.provider.providerVersion,
      runId,
      requestHash: run.provider.requestHash,
      semanticOutputHash,
      artifactHash: "PENDING",
      steps: this.state.runs.map((item) => ({ runId: item.runId, status: item.provider.status, errorCode: item.provider.errorCode, validator: item.validator })),
      diagnosis: this.state.runs.filter((item) => item.diagnosis).map((item) => item.diagnosis),
      repairs: this.state.repairs,
      validator: run.validator,
      elapsed_seconds: 0,
      stage_durations: {},
      blocking_points: run.provider.errorCode ? [run.provider.errorCode] : [],
    };
    const output = run.provider.output;
    const prompt = `${run.readablePrompt}\n\n版本：${run.provider.providerVersion}\n生成时间：${run.createdAt}\n`;
    const brief = output
      ? [`# 结构化简报`, `\n## 摘要\n${output.summary}`, `\n## 事实\n${output.facts.map((fact) => `- ${fact}`).join("\n")}`, `\n## 未知项\n${output.unknowns.map((item) => `- ${item}`).join("\n") || "- 无"}`, `\n## 下一步\n${output.next_steps.map((item) => `- ${item}`).join("\n")}`, `\n来源：${output.sourcePaths.join("、")}`, `runId：${runId}`, `requestHash：${run.provider.requestHash}`, `semanticOutputHash：${semanticOutputHash}`].join("\n")
      : `# 结构化简报\n\n本次运行未通过验证。\n错误：${run.provider.errorCode ?? "UNKNOWN"}\nrunId：${runId}`;
    const baseFiles: Record<string, string> = {
      "prompt.md": prompt,
      "work_brief.md": brief,
      "execution_trace.json": JSON.stringify(trace, null, 2) + "\n",
    };
    const hashes = await computeArtifactHashes(baseFiles);
    trace.artifactHash = hashes.artifactContentHash;
    baseFiles["execution_trace.json"] = JSON.stringify(trace, null, 2) + "\n";
    const finalHashes = await computeArtifactHashes(baseFiles);
    const manifest: ArtifactManifest = {
      schemaVersion: "phase2-artifact-manifest-v1",
      scenario: this.state.scenarioId,
      runId,
      requestHash: run.provider.requestHash,
      semanticOutputHash,
      artifactContentHash: finalHashes.artifactContentHash,
      artifactHash: finalHashes.artifactContentHash,
      bundleHash: finalHashes.bundleHash,
      artifactFileHashes: finalHashes.fileHashes,
      hashExclusions: ["runId", "timestamp", "createdAt", "elapsed_seconds", "stage_durations", "artifactHash", "artifact-manifest.json"],
    };
    const files: Record<string, string> = { ...baseFiles, "artifact-manifest.json": JSON.stringify(manifest, null, 2) + "\n" };
    const fileHashes: Record<string, string> = {};
    for (const path of Object.keys(files).sort()) fileHashes[path] = await sha256Text(files[path]);
    return { files, manifest, fileHashes };
  }

  async submitCompletion(runId: string): Promise<{ rewardGranted: boolean }> {
    if (this.state.completion.prototypeCompleted) return { rewardGranted: false };
    const run = this.state.runs.find((candidate) => candidate.runId === runId);
    if (!run || !run.validator.valid) throw new Error("VALIDATION_REQUIRED");
    const next = clone(this.state);
    next.status = "COMPLETED";
    next.completion = { prototypeCompleted: true, rewardCount: 1, completedRunId: runId };
    next.prototypeProgress = { currentUnitId: "m2_trace", completedUnitIds: ["m0_prompt_context", "m1_artifact", "m2_trace"] };
    this.persist(next);
    this.state = next;
    return { rewardGranted: true };
  }

  private loadState(): RuntimeState {
    const raw = this.storage?.getItem(PROTOTYPE_STORAGE_KEY);
    if (!raw) return initialState();
    try {
      return JSON.parse(raw) as RuntimeState;
    } catch {
      return initialState();
    }
  }

  private persist(state: RuntimeState): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(PROTOTYPE_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      throw new Error(`SAVE_FAILED: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

export { MemoryStorage };
