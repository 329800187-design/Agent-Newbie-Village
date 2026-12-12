export type PromptFormat = "brief" | "table";
export type ProviderStatus = "ok" | "contract_error";

export interface FixtureSource {
  path: string;
  content: string;
}

export interface PromptInput {
  goal: string;
  sources: FixtureSource[];
  outputSchema: string[];
  constraints: string[];
  format: PromptFormat;
}

export interface PromptRequest {
  goal: string;
  sources: FixtureSource[];
  output_schema?: string[];
  constraints: string[];
  format: PromptFormat;
  fixtureHash: string;
  providerVersion: string;
}

export interface BuiltPrompt {
  readablePrompt: string;
  request: PromptRequest;
  requestHash: string;
}

export interface SemanticOutput {
  outputFormat: PromptFormat;
  summary: string;
  facts: string[];
  unknowns: string[];
  next_steps: string[];
  sourcePaths: string[];
  constraintsApplied: string[];
  schemaFields: string[];
  table?: Array<{ field: string; value: string }>;
}

export interface ProviderResult {
  status: ProviderStatus;
  runId: string;
  providerVersion: string;
  requestHash: string;
  semanticOutputHash: string;
  output?: SemanticOutput;
  errorCode?: "OUTPUT_SCHEMA_MISSING" | "OUTPUT_SCHEMA_INCOMPLETE";
  missing?: string[];
}

export interface ValidatorResult {
  valid: boolean;
  checks: Record<string, boolean>;
  errorCode?: string;
}

export interface RunRecord {
  runId: string;
  createdAt: string;
  request: PromptRequest;
  readablePrompt: string;
  provider: ProviderResult;
  validator: ValidatorResult;
  errorCode?: string;
  evidence: {
    requestHash: string;
    semanticOutputHash: string;
    errorCode?: string;
  };
  diagnosis?: {
    code: string;
    message: string;
  };
}

export interface RepairRecord {
  repairId: string;
  fromRunId: string;
  action: "add_output_schema";
  createdAt: string;
}

export interface RuntimeState {
  schemaVersion: "phase2-prototype-v1";
  attemptId: string;
  scenarioId: "work-brief-structured-summary";
  status: "IN_PROGRESS" | "FAILED" | "COMPLETED";
  exposedPrerequisites: string[];
  formalMastery: Record<string, boolean>;
  runs: RunRecord[];
  repairs: RepairRecord[];
  completion: {
    prototypeCompleted: boolean;
    rewardCount: number;
    completedRunId?: string;
  };
  prototypeProgress: {
    currentUnitId: "m0_prompt_context" | "m1_artifact" | "m2_trace";
    completedUnitIds: string[];
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ArtifactManifest {
  schemaVersion: "phase2-artifact-manifest-v1";
  scenario: string;
  runId: string;
  requestHash: string;
  semanticOutputHash: string;
  artifactContentHash: string;
  artifactHash: string;
  bundleHash: string;
  artifactFileHashes: Record<string, string>;
  hashExclusions: string[];
}

export interface ArtifactBundle {
  files: Record<string, string>;
  manifest: ArtifactManifest;
  fileHashes: Record<string, string>;
}
