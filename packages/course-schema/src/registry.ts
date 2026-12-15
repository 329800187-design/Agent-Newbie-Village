import type { CourseUnit, NewUnitSource } from "./types";

const COURSE_UNIT_SEED: CourseUnit[] = [
  {
    "unitId": "m0_ai_boundary",
    "module": "M0",
    "prerequisites": [],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m0_prompt_context",
    "module": "M0",
    "prerequisites": [
      "m0_ai_boundary"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m0_verify",
    "module": "M0",
    "prerequisites": [
      "m0_prompt_context"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m0_privacy",
    "module": "M0",
    "prerequisites": [
      "m0_prompt_context"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m0_agent_map",
    "module": "M0",
    "prerequisites": [
      "m0_ai_boundary",
      "m0_verify"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m1_terminal",
    "module": "M1",
    "prerequisites": [
      "m0_ai_boundary"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m1_files",
    "module": "M1",
    "prerequisites": [
      "m1_terminal"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m1_git",
    "module": "M1",
    "prerequisites": [
      "m1_files"
    ],
    "elective": false,
    "sourceStatus": "NEW_UNIT",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m1_artifact",
    "module": "M1",
    "prerequisites": [
      "m1_files",
      "m0_verify"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m2_state",
    "module": "M2",
    "prerequisites": [
      "m1_terminal"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m2_control_flow",
    "module": "M2",
    "prerequisites": [
      "m2_state"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m2_function_io",
    "module": "M2",
    "prerequisites": [
      "m2_control_flow"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m2_trace",
    "module": "M2",
    "prerequisites": [
      "m2_function_io"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m2_c_elective",
    "module": "M2",
    "prerequisites": [
      "m2_trace"
    ],
    "elective": true,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_python_basics",
    "module": "M3",
    "prerequisites": [
      "m2_trace"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_data_json",
    "module": "M3",
    "prerequisites": [
      "m3_python_basics"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_python_control_flow",
    "module": "M3",
    "prerequisites": [
      "m3_data_json"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_tool_function",
    "module": "M3",
    "prerequisites": [
      "m3_python_control_flow"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_script",
    "module": "M3",
    "prerequisites": [
      "m3_tool_function",
      "m1_files"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_runtime",
    "module": "M3",
    "prerequisites": [
      "m3_script"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_debug",
    "module": "M3",
    "prerequisites": [
      "m3_runtime"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m3_http_api",
    "module": "M3",
    "prerequisites": [
      "m3_data_json",
      "m3_debug"
    ],
    "elective": false,
    "sourceStatus": "NEW_UNIT",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_agent_model",
    "module": "M4",
    "prerequisites": [
      "m0_agent_map",
      "m2_function_io"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_tool_call",
    "module": "M4",
    "prerequisites": [
      "m4_agent_model",
      "m3_tool_function"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_loop",
    "module": "M4",
    "prerequisites": [
      "m4_tool_call",
      "m2_trace"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_memory_rag",
    "module": "M4",
    "prerequisites": [
      "m4_agent_model",
      "m3_data_json"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_agent_trace",
    "module": "M4",
    "prerequisites": [
      "m4_loop",
      "m4_memory_rag"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m4_agent_artifact",
    "module": "M4",
    "prerequisites": [
      "m4_agent_trace",
      "m1_artifact"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m5_skill",
    "module": "M5",
    "prerequisites": [
      "m0_prompt_context",
      "m4_agent_artifact"
    ],
    "elective": false,
    "sourceStatus": "NEW_UNIT",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m5_workflow",
    "module": "M5",
    "prerequisites": [
      "m5_skill",
      "m4_loop"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m5_executor_choice",
    "module": "M5",
    "prerequisites": [
      "m5_workflow",
      "m3_script"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m5_mcp",
    "module": "M5",
    "prerequisites": [
      "m5_skill",
      "m4_tool_call"
    ],
    "elective": true,
    "sourceStatus": "NEW_UNIT",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m5_multi_agent_elective",
    "module": "M5",
    "prerequisites": [
      "m5_workflow",
      "m4_loop"
    ],
    "elective": true,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m6_eval_trace",
    "module": "M6",
    "prerequisites": [
      "m4_agent_trace",
      "m1_artifact"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m6_guardrail_approval",
    "module": "M6",
    "prerequisites": [
      "m4_tool_call",
      "m6_eval_trace"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m6_runtime_ops",
    "module": "M6",
    "prerequisites": [
      "m6_eval_trace",
      "m6_guardrail_approval",
      "m3_runtime"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m7_capstone_brief",
    "module": "M7",
    "prerequisites": [
      "m5_workflow",
      "m6_guardrail_approval"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m7_capstone_build",
    "module": "M7",
    "prerequisites": [
      "m7_capstone_brief",
      "m4_agent_artifact",
      "m6_eval_trace"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  },
  {
    "unitId": "m7_capstone_uat",
    "module": "M7",
    "prerequisites": [
      "m7_capstone_build",
      "m6_runtime_ops"
    ],
    "elective": false,
    "sourceStatus": "LEGACY_MAPPED",
    "implementationStatus": "SPEC_ONLY"
  }
];

const PHASE32_OPTIONAL_UNIT_IDS = new Set(["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"]);

// Phase 3.2 is the first unified authority: implementation evidence is attached
// to the registry rows consumed by ContentLoader, rather than maintained in a
// second phase-only status table. Optional lessons remain implemented but do
// not block the required path.
export const COURSE_UNITS: CourseUnit[] = COURSE_UNIT_SEED.map(unit => ({
  ...unit,
  implementationStatus: PHASE32_OPTIONAL_UNIT_IDS.has(unit.unitId) ? "IMPLEMENTED" : "TEST_VERIFIED",
}));

export const NEW_UNIT_SOURCES: NewUnitSource[] = [
  {
    "unitId": "m1_git",
    "sourceStatus": "NEW_UNIT",
    "legacyIds": [],
    "legacyCompletionMigration": "NONE",
    "prerequisites": [
      "m1_files"
    ]
  },
  {
    "unitId": "m3_http_api",
    "sourceStatus": "NEW_UNIT",
    "legacyIds": [],
    "legacyCompletionMigration": "NONE",
    "prerequisites": [
      "m3_data_json",
      "m3_debug"
    ]
  },
  {
    "unitId": "m5_skill",
    "sourceStatus": "NEW_UNIT",
    "legacyIds": [],
    "legacyCompletionMigration": "NONE",
    "prerequisites": [
      "m0_prompt_context",
      "m4_agent_artifact"
    ]
  },
  {
    "unitId": "m5_mcp",
    "sourceStatus": "NEW_UNIT",
    "legacyIds": [],
    "legacyCompletionMigration": "NONE",
    "prerequisites": [
      "m5_skill",
      "m4_tool_call"
    ]
  }
];
