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

export interface GraduationValidation {
  valid: boolean;
  failures: string[];
  checked: string[];
}

/**
 * Graduation is a separate product gate. A unit completion event is only a
 * learning milestone; it cannot imply that the integrated project is ready.
 */
export class GraduationValidator {
  validate(evidence: GraduationEvidence): GraduationValidation {
    const failures: string[] = [];
    const checked = [
      "CORE_UNIT_COMPLETION",
      "QUALITY_CONTROL",
      "PROJECT_REQUIREMENTS",
      "PROJECT_BUILD",
      "AGENT_EXECUTION",
      "WORKFLOW_EXECUTION",
      "EVALS",
      "APPROVAL_EVIDENCE",
      "ARTIFACT_FILES",
      "ARTIFACT_HASH",
      "PROJECT_IMPORT",
      "INDEPENDENT_UAT",
    ];
    const completed = new Set(evidence.completedUnitIds);
    if (!Array.isArray(evidence.requiredUnitIds) || evidence.requiredUnitIds.length === 0 ||
      evidence.requiredUnitIds.some(id => !completed.has(id))) failures.push("CORE_UNIT_COMPLETION");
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
    if (evidence.independentUatPassed !== true) failures.push("INDEPENDENT_UAT");
    return { valid: failures.length === 0, failures, checked };
  }
}
