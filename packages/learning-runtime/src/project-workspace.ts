import { computeArtifactHashes, sha256Json } from "./canonical";
import { DEFAULT_FIXTURES } from "./fixtures";
import { REQUIRED_OUTPUT_FIELDS } from "./prompt-builder";
import { PythonRuntime } from "./python-runtime";
import {
  PYTHON_CLEANING_FIXTURE,
  PYTHON_CLEANING_SOURCE,
  runLocalAgentProject,
  runPythonCleaningProject,
  runWorkBriefProject,
  type ProjectRun,
} from "./project-runtime";
import type { LabValue } from "./agent-types";
import type { PromptFormat } from "./types";
import type { PrototypeRepository } from "./indexeddb-storage";

export type GuidedProjectStatus = "DRAFT" | "FAILED" | "VALIDATED";

export type ProjectIndependentVerificationStatus = "PENDING" | "PASSED" | "FAILED";

export interface ProjectIndependentVerification {
  status: ProjectIndependentVerificationStatus;
  challengeId: string;
  verifiedAt?: string;
  projectRevision?: string;
  projectConfigHash?: string;
  inputFixtureHash?: string;
  artifactHash?: string;
  resultStatus?: "FAILED" | "COMPLETED";
  failureCode?: string;
}

export interface ProjectDraft {
  projectId: "work-brief" | "python-cleaning" | "local-agent";
  status: GuidedProjectStatus;
  config: Record<string, LabValue>;
  inputs: Record<string, LabValue>;
  /** Blank learner-authored material used for the second, independent run. */
  independentChallenge?: Record<string, LabValue>;
  /** Set only after the runtime has executed the independent challenge. */
  independentVerification?: ProjectIndependentVerification;
  lastFailureCode?: string;
  lastArtifactHash?: string;
  updatedAt?: string;
}

export interface ProjectWorkspaceRun {
  draft: ProjectDraft;
  result: ProjectRun;
}

export interface ProjectExportBundle {
  schemaVersion: "phase32-project-bundle-v1";
  draft: ProjectDraft;
  files: Record<string, string>;
  fileHashes: Record<string, string>;
  resultStatus: ProjectRun["status"];
  projectRevision?: string;
  projectConfigHash?: string;
  inputFixtureHash?: string;
  artifactHash?: string;
  agentRunId?: string;
  workflowRunId?: string;
  evalRunId?: string;
  approvalReceiptId?: string;
  independentVerification?: ProjectIndependentVerification;
  bundleHash: string;
}

export interface StoredProjectWorkspace {
  schemaVersion: "phase32-project-workspace-v1";
  projectId: ProjectDraft["projectId"];
  draft: ProjectDraft;
  run?: ProjectWorkspaceRun;
  independentRun?: ProjectWorkspaceRun;
  bundle?: ProjectExportBundle;
  updatedAt: string;
}

export function createProjectDraft(projectId: ProjectDraft["projectId"]): ProjectDraft {
  if (projectId === "work-brief") return {
    projectId, status: "DRAFT",
    config: { goal: "", outputSchema: [], constraints: [], format: "brief" },
    inputs: { sources: DEFAULT_FIXTURES.map(source => ({ ...source })) },
    independentChallenge: { goal: "", sources: [], format: "brief" },
    independentVerification: { status: "PENDING", challengeId: "work-brief-independent" },
  };
  if (projectId === "python-cleaning") return {
    projectId, status: "DRAFT", config: { source: PYTHON_CLEANING_SOURCE }, inputs: { inputCsv: PYTHON_CLEANING_FIXTURE },
    independentChallenge: { inputCsv: "" },
    independentVerification: { status: "PENDING", challengeId: "python-cleaning-independent" },
  };
  return {
    projectId, status: "DRAFT", config: { topic: "", allowedTools: ["read_fixture", "extract_fields", "write_artifact"] },
    inputs: { task: "从本地资料提取主题和优先级" },
    independentChallenge: { topic: "", task: "" },
    independentVerification: { status: "PENDING", challengeId: "local-agent-independent" },
  };
}

export async function saveProjectWorkspace(repository: PrototypeRepository, workspace: Omit<StoredProjectWorkspace, "schemaVersion" | "updatedAt"> & { updatedAt?: string }): Promise<StoredProjectWorkspace> {
  const saved: StoredProjectWorkspace = {
    schemaVersion: "phase32-project-workspace-v1",
    projectId: workspace.projectId,
    draft: { ...structuredClone(workspace.draft), updatedAt: workspace.updatedAt ?? new Date().toISOString() },
    ...(workspace.run ? { run: structuredClone(workspace.run) } : {}),
    ...(workspace.independentRun ? { independentRun: structuredClone(workspace.independentRun) } : {}),
    ...(workspace.bundle ? { bundle: structuredClone(workspace.bundle) } : {}),
    updatedAt: workspace.updatedAt ?? new Date().toISOString(),
  };
  // Runtime traces intentionally contain optional diagnostic fields. Normalize
  // the persistence boundary to JSON so undefined optional fields cannot make
  // IndexedDB reject an otherwise valid project draft/run.
  const persisted = JSON.parse(JSON.stringify(saved)) as StoredProjectWorkspace;
  await repository.put(`project-workspace/${persisted.projectId}`, persisted as unknown as LabValue);
  return persisted;
}

export async function loadProjectWorkspaces(repository: PrototypeRepository): Promise<Partial<Record<ProjectDraft["projectId"], StoredProjectWorkspace>>> {
  const rows = await repository.transaction(tx => tx.entries("project-workspace/"));
  return Object.fromEntries(rows.map(([, value]) => {
    const workspace = value as unknown as StoredProjectWorkspace;
    if (workspace.schemaVersion !== "phase32-project-workspace-v1") throw new Error("PROJECT_WORKSPACE_SCHEMA_INVALID");
    return [workspace.projectId, structuredClone(workspace)];
  })) as Partial<Record<ProjectDraft["projectId"], StoredProjectWorkspace>>;
}

export async function runProjectDraft(draft: ProjectDraft, runtime?: PythonRuntime): Promise<ProjectWorkspaceRun> {
  const next = structuredClone(draft);
  const projectRevision = await sha256Json({ projectId: draft.projectId, config: draft.config, inputs: draft.inputs });
  const runId = `${draft.projectId}-${projectRevision.slice(0, 16)}`;
  let result: ProjectRun;
  if (draft.projectId === "work-brief") {
    const sources = Array.isArray(draft.inputs.sources) ? draft.inputs.sources : [];
    result = await runWorkBriefProject({
      goal: String(draft.config.goal ?? ""), sources: sources as Array<{ path: string; content: string }>,
      outputSchema: Array.isArray(draft.config.outputSchema) ? draft.config.outputSchema.map(String) : [],
      constraints: Array.isArray(draft.config.constraints) ? draft.config.constraints.map(String) : [],
      format: draft.config.format === "table" ? "table" : "brief",
      runId,
    });
  } else if (draft.projectId === "python-cleaning") {
    if (!runtime) throw new Error("PYTHON_RUNTIME_REQUIRED");
    result = await runPythonCleaningProject(runtime, { source: String(draft.config.source ?? ""), inputCsv: String(draft.inputs.inputCsv ?? ""), runId });
  } else {
    const allowedTools = Array.isArray(draft.config.allowedTools) ? draft.config.allowedTools.map(String) : [];
    result = await runLocalAgentProject({ topic: String(draft.config.topic ?? ""), task: String(draft.inputs.task ?? ""), allowedTools, runId });
  }
  result.projectRevision = projectRevision;
  next.status = result.status === "COMPLETED" ? "VALIDATED" : "FAILED";
  next.lastFailureCode = result.failureCode;
  next.lastArtifactHash = result.artifactHash;
  return { draft: next, result };
}

export async function verifyProjectDraftIndependently(
  baseline: ProjectWorkspaceRun,
  challengeDraft: ProjectDraft,
  runtime?: PythonRuntime,
): Promise<{ baseline: ProjectWorkspaceRun; independent: ProjectWorkspaceRun; verification: ProjectIndependentVerification }> {
  const challenge = await runProjectDraft({
    ...structuredClone(challengeDraft),
    status: "DRAFT",
    independentVerification: undefined,
    lastFailureCode: undefined,
    lastArtifactHash: undefined,
  }, runtime);
  const verification: ProjectIndependentVerification = {
    status: challenge.result.status === "COMPLETED" ? "PASSED" : "FAILED",
    challengeId: challengeDraft.independentVerification?.challengeId ?? `${challengeDraft.projectId}-independent`,
    verifiedAt: new Date().toISOString(),
    projectRevision: challenge.result.projectRevision,
    projectConfigHash: challenge.result.projectConfigHash,
    inputFixtureHash: challenge.result.inputFixtureHash,
    artifactHash: challenge.result.artifactHash,
    resultStatus: challenge.result.status,
    failureCode: challenge.result.failureCode,
  };
  return {
    baseline: { ...baseline, draft: { ...structuredClone(baseline.draft), independentVerification: verification } },
    independent: challenge,
    verification,
  };
}

export async function exportProjectBundle(run: ProjectWorkspaceRun, independentRun?: ProjectWorkspaceRun): Promise<ProjectExportBundle> {
  if (run.draft.status !== "VALIDATED") throw new Error("PROJECT_NOT_VALIDATED");
  if (run.result.status !== "COMPLETED") throw new Error("PROJECT_RESULT_NOT_COMPLETED");
  if (run.draft.independentVerification?.status !== "PASSED") throw new Error("PROJECT_INDEPENDENT_VERIFICATION_REQUIRED");
  const independentFiles = independentRun?.result.status === "COMPLETED"
    ? Object.fromEntries(Object.entries(independentRun.result.files).map(([name, content]) => [`independent/${name}`, content]))
    : {};
  const files = {
    ...run.result.files,
    ...independentFiles,
    "independent-verification.json": JSON.stringify(run.draft.independentVerification, null, 2),
  };
  const hashes = await computeArtifactHashes(files);
  const payload = { schemaVersion: "phase32-project-bundle-v1" as const, draft: run.draft, files, fileHashes: hashes.fileHashes, resultStatus: run.result.status, projectRevision: run.result.projectRevision, projectConfigHash: run.result.projectConfigHash, inputFixtureHash: run.result.inputFixtureHash, artifactHash: run.result.artifactHash, agentRunId: run.result.agentRunId, workflowRunId: run.result.workflowRunId, evalRunId: run.result.evalRunId, approvalReceiptId: run.result.approvalReceiptId, independentVerification: run.draft.independentVerification };
  return { ...payload, bundleHash: await sha256Json(payload) };
}

export async function importProjectBundle(raw: string): Promise<ProjectWorkspaceRun> {
  const bundle = JSON.parse(raw) as ProjectExportBundle;
  if (bundle.schemaVersion !== "phase32-project-bundle-v1" || !bundle.draft || !bundle.files || !bundle.fileHashes || !bundle.bundleHash) throw new Error("PROJECT_BUNDLE_INVALID");
  const hashes = await computeArtifactHashes(bundle.files);
  if (JSON.stringify(hashes.fileHashes) !== JSON.stringify(bundle.fileHashes)) throw new Error("PROJECT_FILE_HASH_MISMATCH");
  if (bundle.independentVerification?.status === "PASSED") {
    const evidence = typeof bundle.files["independent-verification.json"] === "string" ? JSON.parse(bundle.files["independent-verification.json"]) as ProjectIndependentVerification : undefined;
    if (!evidence || JSON.stringify(evidence) !== JSON.stringify(bundle.independentVerification)) throw new Error("PROJECT_INDEPENDENT_EVIDENCE_INVALID");
  }
  const payload = { schemaVersion: bundle.schemaVersion, draft: bundle.draft, files: bundle.files, fileHashes: bundle.fileHashes, resultStatus: bundle.resultStatus, projectRevision: bundle.projectRevision, projectConfigHash: bundle.projectConfigHash, inputFixtureHash: bundle.inputFixtureHash, artifactHash: bundle.artifactHash, agentRunId: bundle.agentRunId, workflowRunId: bundle.workflowRunId, evalRunId: bundle.evalRunId, approvalReceiptId: bundle.approvalReceiptId, independentVerification: bundle.independentVerification };
  if (await sha256Json(payload) !== bundle.bundleHash) throw new Error("PROJECT_BUNDLE_HASH_MISMATCH");
  const manifest = typeof bundle.files["artifact-manifest.json"] === "string" ? JSON.parse(bundle.files["artifact-manifest.json"]) as Record<string, unknown> : undefined;
  if (!manifest || manifest.projectId !== bundle.draft.projectId || typeof manifest.artifactHash !== "string" || (bundle.artifactHash && manifest.artifactHash !== bundle.artifactHash)) throw new Error("PROJECT_ARTIFACT_MANIFEST_INVALID");
  const importVerificationId = await sha256Json({ bundleHash: bundle.bundleHash, fileHashes: bundle.fileHashes, artifactHash: manifest.artifactHash });
  const projectFiles = Object.fromEntries(Object.entries(bundle.files).filter(([path]) => path !== "independent-verification.json" && !path.startsWith("independent/")));
  const result: ProjectRun = { projectId: bundle.draft.projectId, status: bundle.resultStatus, files: projectFiles, trace: [{ step: "import_verification", importVerificationId, bundleHash: bundle.bundleHash }], projectRevision: bundle.projectRevision, projectConfigHash: bundle.projectConfigHash, inputFixtureHash: bundle.inputFixtureHash, agentRunId: bundle.agentRunId, workflowRunId: bundle.workflowRunId, evalRunId: bundle.evalRunId, approvalReceiptId: bundle.approvalReceiptId, artifactHash: String(manifest.artifactHash) };
  result.importVerificationId = importVerificationId;
  return { draft: structuredClone(bundle.draft), result };
}

export function repairWorkBriefDraft(draft: ProjectDraft): ProjectDraft {
  if (draft.projectId !== "work-brief") throw new Error("PROJECT_TYPE_MISMATCH");
  return { ...structuredClone(draft), config: { ...draft.config, goal: draft.config.goal || "整理工作资料并生成结构化简报", outputSchema: [...REQUIRED_OUTPUT_FIELDS], constraints: ["只使用资料事实", "未知项必须标记"], format: (draft.config.format as PromptFormat) || "brief" } };
}
