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

export type GuidedProjectStatus = "DRAFT" | "FAILED" | "VALIDATED";

export interface ProjectDraft {
  projectId: "work-brief" | "python-cleaning" | "local-agent";
  status: GuidedProjectStatus;
  config: Record<string, LabValue>;
  inputs: Record<string, LabValue>;
  lastFailureCode?: string;
  lastArtifactHash?: string;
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
  bundleHash: string;
}

export function createProjectDraft(projectId: ProjectDraft["projectId"]): ProjectDraft {
  if (projectId === "work-brief") return {
    projectId, status: "DRAFT",
    config: { goal: "", outputSchema: [], constraints: [], format: "brief" },
    inputs: { sources: DEFAULT_FIXTURES.map(source => ({ ...source })) },
  };
  if (projectId === "python-cleaning") return {
    projectId, status: "DRAFT", config: { source: PYTHON_CLEANING_SOURCE }, inputs: { inputCsv: PYTHON_CLEANING_FIXTURE },
  };
  return {
    projectId, status: "DRAFT", config: { topic: "", allowedTools: ["read_fixture", "extract_fields", "write_artifact"] },
    inputs: { task: "从本地资料提取主题和优先级" },
  };
}

export async function runProjectDraft(draft: ProjectDraft, runtime?: PythonRuntime): Promise<ProjectWorkspaceRun> {
  const next = structuredClone(draft);
  let result: ProjectRun;
  if (draft.projectId === "work-brief") {
    const sources = Array.isArray(draft.inputs.sources) ? draft.inputs.sources : [];
    result = await runWorkBriefProject({
      goal: String(draft.config.goal ?? ""), sources: sources as Array<{ path: string; content: string }>,
      outputSchema: Array.isArray(draft.config.outputSchema) ? draft.config.outputSchema.map(String) : [],
      constraints: Array.isArray(draft.config.constraints) ? draft.config.constraints.map(String) : [],
      format: draft.config.format === "table" ? "table" : "brief",
    });
  } else if (draft.projectId === "python-cleaning") {
    if (!runtime) throw new Error("PYTHON_RUNTIME_REQUIRED");
    result = await runPythonCleaningProject(runtime, { source: String(draft.config.source ?? ""), inputCsv: String(draft.inputs.inputCsv ?? "") });
  } else {
    const allowedTools = Array.isArray(draft.config.allowedTools) ? draft.config.allowedTools.map(String) : [];
    result = await runLocalAgentProject({ topic: String(draft.config.topic ?? ""), allowedTools });
  }
  next.status = result.status === "COMPLETED" ? "VALIDATED" : "FAILED";
  next.lastFailureCode = result.failureCode;
  next.lastArtifactHash = result.artifactHash;
  return { draft: next, result };
}

export async function exportProjectBundle(run: ProjectWorkspaceRun): Promise<ProjectExportBundle> {
  if (run.draft.status !== "VALIDATED") throw new Error("PROJECT_NOT_VALIDATED");
  const hashes = await computeArtifactHashes(run.result.files);
  const payload = { schemaVersion: "phase32-project-bundle-v1" as const, draft: run.draft, files: run.result.files, fileHashes: hashes.fileHashes, resultStatus: run.result.status };
  return { ...payload, bundleHash: await sha256Json(payload) };
}

export async function importProjectBundle(raw: string): Promise<ProjectWorkspaceRun> {
  const bundle = JSON.parse(raw) as ProjectExportBundle;
  if (bundle.schemaVersion !== "phase32-project-bundle-v1" || !bundle.draft || !bundle.files || !bundle.fileHashes || !bundle.bundleHash) throw new Error("PROJECT_BUNDLE_INVALID");
  const hashes = await computeArtifactHashes(bundle.files);
  if (JSON.stringify(hashes.fileHashes) !== JSON.stringify(bundle.fileHashes)) throw new Error("PROJECT_FILE_HASH_MISMATCH");
  const payload = { schemaVersion: bundle.schemaVersion, draft: bundle.draft, files: bundle.files, fileHashes: bundle.fileHashes, resultStatus: bundle.resultStatus };
  if (await sha256Json(payload) !== bundle.bundleHash) throw new Error("PROJECT_BUNDLE_HASH_MISMATCH");
  const result: ProjectRun = { projectId: bundle.draft.projectId, status: bundle.resultStatus, files: bundle.files, trace: [], artifactHash: bundle.draft.lastArtifactHash };
  return { draft: structuredClone(bundle.draft), result };
}

export function repairWorkBriefDraft(draft: ProjectDraft): ProjectDraft {
  if (draft.projectId !== "work-brief") throw new Error("PROJECT_TYPE_MISMATCH");
  return { ...structuredClone(draft), config: { ...draft.config, goal: draft.config.goal || "整理工作资料并生成结构化简报", outputSchema: [...REQUIRED_OUTPUT_FIELDS], constraints: ["只使用资料事实", "未知项必须标记"], format: (draft.config.format as PromptFormat) || "brief" } };
}
