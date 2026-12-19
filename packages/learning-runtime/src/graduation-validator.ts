import { canonicalJson, computeArtifactHashes, sha256Json } from "./canonical";
import type { ProjectWorkspaceRun, StoredProjectWorkspace } from "./project-workspace";
import type { PrototypeRepository } from "./indexeddb-storage";

export interface GraduationEvidence {
  requiredUnitIds: string[];
  completedUnitIds: string[];
  qualityControlPassed: boolean;
  projectRequirementsPassed: boolean;
  projectBuilt: boolean;
  agentExecuted: boolean;
  workflowExecuted: boolean;
  evalsPassed: boolean;
  approvalEvidence: boolean;
  artifactFiles: string[];
  artifactHashVerified: boolean;
  projectImported: boolean;
  independentUatPassed: boolean;
}

export interface GraduationCandidate {
  graduationCandidateId: string;
  projectId: "work-brief" | "python-cleaning" | "local-agent";
  projectRevision: string;
  projectConfigHash: string;
  inputFixtureHash: string;
  agentRunId: string;
  workflowRunId: string;
  evalRunId: string;
  approvalReceiptId: string;
  artifactBundleHash: string;
  importVerificationId: string;
  capstoneChallengeId: string;
  /** Internal course acceptance, deliberately distinct from real-user UAT. */
  acceptanceType?: "CAPSTONE_ACCEPTANCE";
}

export interface GraduationValidation {
  valid: boolean;
  failures: string[];
  checked: string[];
  verificationId?: string;
}

const requiredProjectFiles = ["execution-trace.json", "eval-report.json", "artifact-manifest.json"];

function identifier(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function projectWorkspace(value: unknown): value is StoredProjectWorkspace {
  return Boolean(value && typeof value === "object" && (value as StoredProjectWorkspace).schemaVersion === "phase32-project-workspace-v1");
}

function basicEvidence(evidence: GraduationEvidence): GraduationValidation {
  const failures: string[] = [];
  const checked = [
    "CORE_UNIT_COMPLETION", "QUALITY_CONTROL", "PROJECT_REQUIREMENTS", "PROJECT_BUILD", "AGENT_EXECUTION",
    "WORKFLOW_EXECUTION", "EVALS", "APPROVAL_EVIDENCE", "ARTIFACT_FILES", "ARTIFACT_HASH", "PROJECT_IMPORT", "CAPSTONE_ACCEPTANCE",
  ];
  const completed = new Set(evidence.completedUnitIds);
  if (!Array.isArray(evidence.requiredUnitIds) || evidence.requiredUnitIds.length === 0 || evidence.requiredUnitIds.some(id => !completed.has(id))) failures.push("CORE_UNIT_COMPLETION");
  if (evidence.qualityControlPassed !== true) failures.push("QUALITY_CONTROL");
  if (evidence.projectRequirementsPassed !== true) failures.push("PROJECT_REQUIREMENTS");
  if (evidence.projectBuilt !== true) failures.push("PROJECT_BUILD");
  if (evidence.agentExecuted !== true) failures.push("AGENT_EXECUTION");
  if (evidence.workflowExecuted !== true) failures.push("WORKFLOW_EXECUTION");
  if (evidence.evalsPassed !== true) failures.push("EVALS");
  if (evidence.approvalEvidence !== true) failures.push("APPROVAL_EVIDENCE");
  if (!Array.isArray(evidence.artifactFiles) || evidence.artifactFiles.length === 0) failures.push("ARTIFACT_FILES");
  if (evidence.artifactHashVerified !== true) failures.push("ARTIFACT_HASH");
  if (evidence.projectImported !== true) failures.push("PROJECT_IMPORT");
  if (evidence.independentUatPassed !== true) failures.push("CAPSTONE_ACCEPTANCE", "INDEPENDENT_UAT");
  return { valid: failures.length === 0, failures, checked };
}

/**
 * The old boolean evidence shape remains available for historical unit tests
 * and read-only reports. Product graduation uses validateCandidate(), which
 * binds every identifier to persisted project and artifact data.
 */
export class GraduationValidator {
  validate(evidence: GraduationEvidence): GraduationValidation {
    return basicEvidence(evidence);
  }

  async validateCandidate(candidate: GraduationCandidate, repository: PrototypeRepository): Promise<GraduationValidation> {
    const checked = [
      "CANDIDATE_SCHEMA", "PROJECT_REVISION", "PROJECT_CONFIG", "INPUT_FIXTURE", "AGENT_LINK", "WORKFLOW_LINK",
      "EVAL_LINK", "APPROVAL_LINK", "ARTIFACT_REHASH", "BUNDLE_HASH", "IMPORT_VERIFICATION", "CAPSTONE_ACCEPTANCE",
      "INDEPENDENT_PROJECT",
    ];
    const failures: string[] = [];
    if (!candidate || !identifier(candidate.graduationCandidateId) || !identifier(candidate.projectId) ||
      !identifier(candidate.projectRevision) || !identifier(candidate.projectConfigHash) || !identifier(candidate.inputFixtureHash) ||
      !identifier(candidate.agentRunId) || !identifier(candidate.workflowRunId) || !identifier(candidate.evalRunId) ||
      !identifier(candidate.approvalReceiptId) || !identifier(candidate.artifactBundleHash) || !identifier(candidate.importVerificationId) ||
      !identifier(candidate.capstoneChallengeId)) failures.push("CANDIDATE_SCHEMA");
    const stored = await repository.get(`project-workspace/${candidate?.projectId ?? ""}`);
    if (!projectWorkspace(stored) || !stored.run) {
      failures.push("PROJECT_REVISION", "PROJECT_CONFIG", "INPUT_FIXTURE", "AGENT_LINK", "WORKFLOW_LINK", "EVAL_LINK", "APPROVAL_LINK", "ARTIFACT_REHASH", "BUNDLE_HASH", "IMPORT_VERIFICATION");
      return { valid: false, failures: [...new Set(failures)], checked };
    }
    const run: ProjectWorkspaceRun = stored.run;
    if (run.draft.status !== "VALIDATED" || run.result.status !== "COMPLETED") failures.push("PROJECT_REVISION");
    if (run.result.projectRevision !== candidate.projectRevision || run.draft.lastArtifactHash !== run.result.artifactHash) failures.push("PROJECT_REVISION");
    if (run.result.projectConfigHash !== candidate.projectConfigHash) failures.push("PROJECT_CONFIG");
    if (run.result.inputFixtureHash !== candidate.inputFixtureHash) failures.push("INPUT_FIXTURE");
    if (run.result.agentRunId !== candidate.agentRunId) failures.push("AGENT_LINK");
    if (run.result.workflowRunId !== candidate.workflowRunId) failures.push("WORKFLOW_LINK");
    if (run.result.evalRunId !== candidate.evalRunId) failures.push("EVAL_LINK");
    if (run.result.approvalReceiptId !== candidate.approvalReceiptId) failures.push("APPROVAL_LINK");
    if (run.draft.independentVerification?.status !== "PASSED" || !identifier(run.draft.independentVerification.challengeId) || !identifier(run.draft.independentVerification.artifactHash)) failures.push("INDEPENDENT_PROJECT");
    const files = run.result.files;
    // Project artifacts intentionally exclude artifact-manifest.json from the
    // content hash to avoid a self-reference. Rehash the payload with the same
    // exclusion before comparing the stored manifest.
    const payloadFiles = Object.fromEntries(Object.entries(files).filter(([path]) => path !== "artifact-manifest.json"));
    const hashes = await computeArtifactHashes(payloadFiles);
    const manifest = (() => {
      try { return JSON.parse(files["artifact-manifest.json"] ?? "") as Record<string, unknown>; } catch { return undefined; }
    })();
    if (!requiredProjectFiles.every(path => Object.hasOwn(files, path)) || !manifest ||
      canonicalJson(manifest.fileHashes) !== canonicalJson(hashes.fileHashes) || manifest.projectId !== candidate.projectId ||
      typeof manifest.artifactHash !== "string" || manifest.artifactHash !== run.result.artifactHash) failures.push("ARTIFACT_REHASH");
    if (manifest && manifest.bundleHash !== candidate.artifactBundleHash) failures.push("BUNDLE_HASH");
    if (!stored.bundle || run.result.importVerificationId !== candidate.importVerificationId) failures.push("IMPORT_VERIFICATION");
    if (candidate.acceptanceType !== undefined && candidate.acceptanceType !== "CAPSTONE_ACCEPTANCE") failures.push("CAPSTONE_ACCEPTANCE");
    const verificationId = await sha256Json({ candidate, failures, artifactContentHash: hashes.artifactContentHash, bundleHash: hashes.bundleHash });
    return { valid: failures.length === 0, failures: [...new Set(failures)], checked, verificationId };
  }
}
