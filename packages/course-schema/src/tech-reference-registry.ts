export type TechLifecycleStatus = "ACTIVE" | "OPTIONAL_NOT_BUNDLED" | "MAINTENANCE";

export interface TechReference {
  readonly id: string;
  readonly officialName: string;
  readonly category: string;
  readonly officialDocumentation: string;
  /** Legacy field retained for Phase 3 compatibility. */
  readonly officialUrl: string;
  readonly verifiedAt: string;
  /** Legacy field retained for Phase 3 compatibility. */
  readonly verifiedDate: string;
  readonly version: string;
  readonly stableConcepts: readonly string[];
  readonly implementationNotes: readonly string[];
  readonly license: string;
  readonly lifecycleStatus: TechLifecycleStatus;
  readonly relatedUnits: readonly string[];
  /** Documentation metadata; the registry is not a runtime startup dependency. */
  readonly runtimeDependency: false;
}

const VERIFIED_AT = "2026-12-14";
const CORE_DOCS = {
  prompt: ["prompt contracts", "source grounding", "output schemas"],
  python: ["types", "control flow", "CSV and JSON processing"],
  agent: ["bounded loops", "tool selection", "traceable decisions"],
  workflow: ["explicit graph", "branching", "checkpointable execution"],
  evals: ["exact match", "semantic rules", "trajectory checks"],
} as const;

const TECH_REFERENCE_BASE = [
  {
    id: "prompt-engineering", officialName: "Prompt engineering", category: "learning-concept",
    officialDocumentation: "https://platform.openai.com/docs/guides/prompt-engineering", verifiedAt: VERIFIED_AT, version: "conceptual",
    stableConcepts: CORE_DOCS.prompt, implementationNotes: ["Keep provider-specific syntax behind PromptBuilder."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m0_prompt_context", "m0_verify"], runtimeDependency: false,
  },
  {
    id: "python", officialName: "Python", category: "language",
    officialDocumentation: "https://docs.python.org/3/", verifiedAt: VERIFIED_AT, version: "3.x",
    stableConcepts: CORE_DOCS.python, implementationNotes: ["Learner code runs in a local Pyodide Worker with host access disabled."], license: "PSF-2.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m3_python_basics", "m3_data_json", "m3_script"], runtimeDependency: false,
  },
  {
    id: "json", officialName: "JSON", category: "data-format",
    officialDocumentation: "https://www.json.org/json-en.html", verifiedAt: VERIFIED_AT, version: "RFC 8259",
    stableConcepts: ["objects", "arrays", "string keys", "schema validation"], implementationNotes: ["Use canonical JSON for hashes and evidence comparisons."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m3_data_json", "m1_artifact"], runtimeDependency: false,
  },
  {
    id: "http-api", officialName: "HTTP and Web APIs", category: "protocol",
    officialDocumentation: "https://developer.mozilla.org/en-US/docs/Web/HTTP", verifiedAt: VERIFIED_AT, version: "HTTP Semantics",
    stableConcepts: ["request/response", "status codes", "headers", "JSON payloads"], implementationNotes: ["Phase 3.1 keeps the prototype offline; HTTP is taught as a boundary, not required for startup."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m3_http_api"], runtimeDependency: false,
  },
  {
    id: "rag", officialName: "Retrieval-augmented generation", category: "architecture",
    officialDocumentation: "https://platform.openai.com/docs/guides/retrieval", verifiedAt: VERIFIED_AT, version: "conceptual",
    stableConcepts: ["retrieval sources", "context assembly", "source attribution"], implementationNotes: ["ContextBuilder records the origin of each context part."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m4_memory_rag"], runtimeDependency: false,
  },
  {
    id: "memory", officialName: "Agent memory", category: "architecture",
    officialDocumentation: "https://www.w3.org/TR/IndexedDB/", verifiedAt: VERIFIED_AT, version: "prototype scoped memory",
    stableConcepts: ["scope", "source confidence", "expiry", "retrieval"], implementationNotes: ["Separate session, task and project memory; never treat unconfirmed memory as fact."], license: "W3C Document License",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m4_memory_rag", "m2_state"], runtimeDependency: false,
  },
  {
    id: "tool-calling", officialName: "Tool calling", category: "agent-runtime",
    officialDocumentation: "https://platform.openai.com/docs/guides/function-calling", verifiedAt: VERIFIED_AT, version: "conceptual",
    stableConcepts: ["tool schema", "authorization", "result validation"], implementationNotes: ["ToolRegistry validates input and output before execution."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m4_tool_call", "m4_agent_model"], runtimeDependency: false,
  },
  {
    id: "agent-runtime", officialName: "Agent runtime", category: "runtime",
    officialDocumentation: "https://platform.openai.com/docs/guides/agents", verifiedAt: VERIFIED_AT, version: "local deterministic runtime",
    stableConcepts: CORE_DOCS.agent, implementationNotes: ["DeterministicMockModel is used for learning and regression; no live provider is used."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m4_agent_model", "m4_agent_trace"], runtimeDependency: false,
  },
  {
    id: "workflow", officialName: "Workflow graphs", category: "orchestration",
    officialDocumentation: "https://www.w3.org/TR/statechart/", verifiedAt: VERIFIED_AT, version: "local graph model",
    stableConcepts: CORE_DOCS.workflow, implementationNotes: ["WorkflowEditorModel validates reachability and bounded loops before execution."], license: "W3C Document License",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m5_workflow", "m5_executor_choice"], runtimeDependency: false,
  },
  {
    id: "mcp", officialName: "Model Context Protocol", category: "protocol",
    officialDocumentation: "https://modelcontextprotocol.io/specification/2025-06-18", verifiedAt: VERIFIED_AT, version: "@modelcontextprotocol/sdk 1.32.2",
    stableConcepts: ["initialize", "capabilities", "tools", "resources", "prompts"], implementationNotes: ["The lab uses the official SDK with in-memory transport; no remote MCP server is required."], license: "MIT",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m5_mcp"], runtimeDependency: false,
  },
  {
    id: "skill", officialName: "Instructional Skill contract", category: "configuration",
    officialDocumentation: "https://docs.python.org/3/tutorial/", verifiedAt: VERIFIED_AT, version: "local SKILL.md schema",
    stableConcepts: ["frontmatter", "trigger", "instructions", "safety boundary"], implementationNotes: ["Skill validator checks required sections before export."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m5_skill"], runtimeDependency: false,
  },
  {
    id: "harness", officialName: "Execution harness", category: "reliability",
    officialDocumentation: "https://html.spec.whatwg.org/multipage/workers.html", verifiedAt: VERIFIED_AT, version: "local harness",
    stableConcepts: ["bounded steps", "interrupt", "checkpoint", "resume"], implementationNotes: ["Harness trace and checkpoint are first-class evidence, not hidden control state."], license: "WHATWG Living Standard",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m4_loop", "m6_checkpoint"], runtimeDependency: false,
  },
  {
    id: "guardrails", officialName: "Guardrails and approvals", category: "security",
    officialDocumentation: "https://owasp.org/www-project-top-ten/", verifiedAt: VERIFIED_AT, version: "local policy model",
    stableConcepts: ["least privilege", "approval gates", "fail closed"], implementationNotes: ["Write tools require explicit approval and are never auto-approved by completion."], license: "CC BY-SA 4.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_guardrail_approval", "m6_permission"], runtimeDependency: false,
  },
  {
    id: "checkpoint-resume", officialName: "Checkpoint and resume", category: "reliability",
    officialDocumentation: "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API", verifiedAt: VERIFIED_AT, version: "prototype-v1",
    stableConcepts: ["durable state", "resume boundary", "idempotent migration"], implementationNotes: ["SaveRepository hashes backups and migrates Phase 2 history without destructive overwrite."], license: "CC BY-SA 2.5",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_checkpoint", "m6_save"], runtimeDependency: false,
  },
  {
    id: "observability", officialName: "Execution observability", category: "reliability",
    officialDocumentation: "https://opentelemetry.io/docs/", verifiedAt: VERIFIED_AT, version: "conceptual",
    stableConcepts: ["trace", "event", "evidence", "failure diagnosis"], implementationNotes: ["This offline prototype records local traces and does not send telemetry."], license: "Apache-2.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m2_trace", "m4_agent_trace"], runtimeDependency: false,
  },
  {
    id: "evals", officialName: "Evaluation", category: "quality",
    officialDocumentation: "https://platform.openai.com/docs/guides/evals", verifiedAt: VERIFIED_AT, version: "local evaluation engine",
    stableConcepts: CORE_DOCS.evals, implementationNotes: ["Evaluation is separate from the runtime and can reject a completed-looking trace."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_eval", "m6_harness"], runtimeDependency: false,
  },
  {
    id: "deployment-security", officialName: "Offline deployment and security", category: "deployment",
    officialDocumentation: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP", verifiedAt: VERIFIED_AT, version: "local startup contract",
    stableConcepts: ["local HTTP origin", "offline assets", "least privilege", "no secrets in bundles"], implementationNotes: ["start.command and start.bat refuse to install dependencies or use a CDN."], license: "N/A",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_security", "m7_capstone_uat"], runtimeDependency: false,
  },
  {
    id: "typescript", officialName: "TypeScript", category: "language-tooling",
    officialDocumentation: "https://www.typescriptlang.org/docs/", verifiedAt: VERIFIED_AT, version: "5.9.3",
    stableConcepts: ["strict type checking", "ES modules", "type-only imports"], implementationNotes: ["Shared package interfaces keep learner UI and runtime contracts aligned."], license: "Apache-2.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m1_git", "m3_script"], runtimeDependency: false,
  },
  {
    id: "vite", officialName: "Vite", category: "build-tool",
    officialDocumentation: "https://vite.dev/guide/", verifiedAt: VERIFIED_AT, version: "7.3.7",
    stableConcepts: ["development server", "static asset serving", "production build"], implementationNotes: ["The learner build copies Pyodide assets locally during closeBundle."], license: "MIT",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m3_runtime", "m7_capstone_build"], runtimeDependency: false,
  },
  {
    id: "vitest-playwright", officialName: "Vitest and Playwright", category: "testing",
    officialDocumentation: "https://vitest.dev/guide/", verifiedAt: VERIFIED_AT, version: "Vitest 4.1.12 / Playwright 1.61.1",
    stableConcepts: ["unit tests", "browser contexts", "observable UI assertions"], implementationNotes: ["Legacy Phase 2/3 browser suites remain unchanged and are run after integration."], license: "MIT / Apache-2.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_eval", "m7_capstone_uat"], runtimeDependency: false,
  },
  {
    id: "indexeddb-workers", officialName: "IndexedDB and Web Workers", category: "web-platform",
    officialDocumentation: "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API", verifiedAt: VERIFIED_AT, version: "Living standards",
    stableConcepts: ["object stores", "transactions", "worker isolation", "message passing"], implementationNotes: ["IndexedDB stores events/artifacts; Pyodide runs behind a Worker boundary."], license: "W3C / WHATWG document licenses",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m6_save", "m3_runtime"], runtimeDependency: false,
  },
  {
    id: "pyodide", officialName: "Pyodide", category: "runtime",
    officialDocumentation: "https://pyodide.org/en/stable/", verifiedAt: VERIFIED_AT, version: "314.0.8",
    stableConcepts: ["Python in WebAssembly", "Web Worker execution", "virtualized runtime"], implementationNotes: ["Runtime files are copied from the pinned npm package; network, host files and package installation are disabled."], license: "MPL-2.0",
    lifecycleStatus: "ACTIVE", relatedUnits: ["m3_python_basics", "m3_runtime", "m3_script"], runtimeDependency: false,
  },
] as const;

export const TECH_REFERENCE_REGISTRY: readonly TechReference[] = TECH_REFERENCE_BASE.map(entry => ({
  ...entry,
  officialUrl: entry.officialDocumentation,
  verifiedDate: entry.verifiedAt,
}));

export function findTechReference(id: string): TechReference | undefined {
  return TECH_REFERENCE_REGISTRY.find(entry => entry.id === id);
}
