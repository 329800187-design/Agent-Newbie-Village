import type { CourseImplementationStatus } from "./types";

export type CourseTrack = "CORE_MAINLINE" | "OPTIONAL" | "ADVANCED";

export interface CourseStatusRow {
  readonly unitId: string;
  readonly track: CourseTrack;
  readonly implementationStatus: CourseImplementationStatus;
  readonly exerciseTypes: readonly string[];
  /** Runtime validation gate, when available. Authored manual checks have no validator ID. */
  readonly validatorId: string | null;
  readonly evidenceType: string | null;
}

/** Phase 3 delivery status. TEST_VERIFIED here covers the existing Phase 2 prototype operations. */
export const COURSE_STATUS_MATRIX: readonly CourseStatusRow[] = [
  {
    unitId: "m0_ai_boundary", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["claim-audit"], validatorId: null, evidenceType: "claim-audit",
  },
  {
    unitId: "m0_prompt_context", track: "CORE_MAINLINE", implementationStatus: "TEST_VERIFIED",
    exerciseTypes: ["prompt-builder"], validatorId: "validateProviderResult", evidenceType: "prompt-run-evidence",
  },
  {
    unitId: "m0_verify", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["source-review"], validatorId: null, evidenceType: "source-review",
  },
  {
    unitId: "m0_privacy", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m0_agent_map", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m1_terminal", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["terminal-lab"], validatorId: null, evidenceType: "terminal-transcript",
  },
  {
    unitId: "m1_files", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["file-lab"], validatorId: null, evidenceType: "file-layout-check",
  },
  {
    unitId: "m1_git", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m1_artifact", track: "CORE_MAINLINE", implementationStatus: "TEST_VERIFIED",
    exerciseTypes: ["artifact-export"], validatorId: "validateProviderResult", evidenceType: "artifact-manifest",
  },

  {
    unitId: "m2_state", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["state-table"], validatorId: null, evidenceType: "state-table",
  },
  {
    unitId: "m2_control_flow", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["branch-walkthrough"], validatorId: null, evidenceType: "branch-test-table",
  },
  {
    unitId: "m2_function_io", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: ["function-lab"], validatorId: null, evidenceType: "function-call-log",
  },
  {
    unitId: "m2_trace", track: "CORE_MAINLINE", implementationStatus: "TEST_VERIFIED",
    exerciseTypes: ["trace-inspector"], validatorId: "validateProviderResult", evidenceType: "execution-trace",
  },
  {
    unitId: "m2_c_elective", track: "OPTIONAL", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m3_python_basics", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_data_json", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_python_control_flow", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_tool_function", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_script", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_runtime", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_debug", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m3_http_api", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m4_agent_model", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m4_tool_call", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m4_loop", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m4_memory_rag", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m4_agent_trace", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m4_agent_artifact", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m5_skill", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m5_workflow", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m5_executor_choice", track: "CORE_MAINLINE", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m5_mcp", track: "OPTIONAL", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m5_multi_agent_elective", track: "OPTIONAL", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m6_eval_trace", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m6_guardrail_approval", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m6_runtime_ops", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },

  {
    unitId: "m7_capstone_brief", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m7_capstone_build", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
  {
    unitId: "m7_capstone_uat", track: "ADVANCED", implementationStatus: "SPEC_ONLY",
    exerciseTypes: [], validatorId: null, evidenceType: null,
  },
];
