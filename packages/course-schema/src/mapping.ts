import type { LegacyMapping } from "./types";

export const LEGACY_MAPPINGS: LegacyMapping[] = [
  {
    "legacyId": "ai_camp_1",
    "targetMappings": [
      {
        "newUnitId": "m0_ai_boundary",
        "prerequisites": [],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "ai_camp_1",
          "target": "m0_ai_boundary",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "ai_camp_2",
    "targetMappings": [
      {
        "newUnitId": "m0_ai_boundary",
        "prerequisites": [],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "ai_camp_2",
          "target": "m0_ai_boundary",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "ai_camp_3",
    "targetMappings": [
      {
        "newUnitId": "m0_ai_boundary",
        "prerequisites": [],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "ai_camp_3",
          "target": "m0_ai_boundary",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "ai_camp_4",
    "targetMappings": [
      {
        "newUnitId": "m0_prompt_context",
        "prerequisites": [
          "m0_ai_boundary"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "ai_camp_4",
          "target": "m0_prompt_context",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "ai_camp_5",
    "targetMappings": [
      {
        "newUnitId": "m0_prompt_context",
        "prerequisites": [
          "m0_ai_boundary"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "ai_camp_5",
          "target": "m0_prompt_context",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "ai_camp_6",
    "targetMappings": [
      {
        "newUnitId": "m0_verify",
        "prerequisites": [
          "m0_prompt_context"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "ai_camp_6",
          "target": "m0_verify",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "ai_camp_7",
    "targetMappings": [
      {
        "newUnitId": "m0_verify",
        "prerequisites": [
          "m0_prompt_context"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "ai_camp_7",
          "target": "m0_verify",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "ai_camp_8",
    "targetMappings": [
      {
        "newUnitId": "m0_verify",
        "prerequisites": [
          "m0_prompt_context"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "ai_camp_8",
          "target": "m0_verify",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "ai_camp_9",
    "targetMappings": [
      {
        "newUnitId": "m0_privacy",
        "prerequisites": [
          "m0_prompt_context"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "ai_camp_9",
          "target": "m0_privacy",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "ai_camp_10",
    "targetMappings": [
      {
        "newUnitId": "m0_prompt_context",
        "prerequisites": [
          "m0_ai_boundary"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "ai_camp_10",
          "target": "m0_prompt_context",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m4_memory_rag",
        "prerequisites": [
          "m4_agent_model",
          "m3_data_json"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "ai_camp_10",
          "target": "m4_memory_rag",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "ai_camp_11",
    "targetMappings": [
      {
        "newUnitId": "m0_agent_map",
        "prerequisites": [
          "m0_ai_boundary",
          "m0_verify"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "ai_camp_11",
          "target": "m0_agent_map",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w1_1",
    "targetMappings": [
      {
        "newUnitId": "m1_terminal",
        "prerequisites": [
          "m0_ai_boundary"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w1_1",
          "target": "m1_terminal",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w1_2",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w1_2",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w1_3",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w1_3",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w1_4",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w1_4",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w1_5",
    "targetMappings": [
      {
        "newUnitId": "m1_artifact",
        "prerequisites": [
          "m1_files",
          "m0_verify"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w1_5",
          "target": "m1_artifact",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w1_6",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w1_6",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m6_guardrail_approval",
        "prerequisites": [
          "m4_tool_call",
          "m6_eval_trace"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w1_6",
          "target": "m6_guardrail_approval",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w1_7",
    "targetMappings": [
      {
        "newUnitId": "m1_artifact",
        "prerequisites": [
          "m1_files",
          "m0_verify"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w1_7",
          "target": "m1_artifact",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w1_8",
    "targetMappings": [
      {
        "newUnitId": "m1_artifact",
        "prerequisites": [
          "m1_files",
          "m0_verify"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w1_8",
          "target": "m1_artifact",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_1",
    "targetMappings": [
      {
        "newUnitId": "m2_state",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w2_1",
          "target": "m2_state",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_2",
    "targetMappings": [
      {
        "newUnitId": "m2_control_flow",
        "prerequisites": [
          "m2_state"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w2_2",
          "target": "m2_control_flow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_3",
    "targetMappings": [
      {
        "newUnitId": "m2_control_flow",
        "prerequisites": [
          "m2_state"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w2_3",
          "target": "m2_control_flow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_4",
    "targetMappings": [
      {
        "newUnitId": "m2_function_io",
        "prerequisites": [
          "m2_control_flow"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w2_4",
          "target": "m2_function_io",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w2_5",
    "targetMappings": [
      {
        "newUnitId": "m2_function_io",
        "prerequisites": [
          "m2_control_flow"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w2_5",
          "target": "m2_function_io",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_6",
    "targetMappings": [
      {
        "newUnitId": "m2_trace",
        "prerequisites": [
          "m2_function_io"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w2_6",
          "target": "m2_trace",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_1",
    "targetMappings": [
      {
        "newUnitId": "m3_python_basics",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w3_1",
          "target": "m3_python_basics",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_2",
    "targetMappings": [
      {
        "newUnitId": "m3_python_basics",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w3_2",
          "target": "m3_python_basics",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_3",
    "targetMappings": [
      {
        "newUnitId": "m3_python_basics",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_3",
          "target": "m3_python_basics",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_4",
    "targetMappings": [
      {
        "newUnitId": "m3_python_basics",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w3_4",
          "target": "m3_python_basics",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_5",
    "targetMappings": [
      {
        "newUnitId": "m3_data_json",
        "prerequisites": [
          "m3_python_basics"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_5",
          "target": "m3_data_json",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_6",
    "targetMappings": [
      {
        "newUnitId": "m3_data_json",
        "prerequisites": [
          "m3_python_basics"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w3_6",
          "target": "m3_data_json",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_7",
    "targetMappings": [
      {
        "newUnitId": "m3_data_json",
        "prerequisites": [
          "m3_python_basics"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_7",
          "target": "m3_data_json",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_8",
    "targetMappings": [
      {
        "newUnitId": "m3_python_control_flow",
        "prerequisites": [
          "m3_data_json"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w3_8",
          "target": "m3_python_control_flow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_9",
    "targetMappings": [
      {
        "newUnitId": "m3_python_control_flow",
        "prerequisites": [
          "m3_data_json"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w3_9",
          "target": "m3_python_control_flow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_10",
    "targetMappings": [
      {
        "newUnitId": "m3_tool_function",
        "prerequisites": [
          "m3_python_control_flow"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_10",
          "target": "m3_tool_function",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_11",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_11",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_12",
    "targetMappings": [
      {
        "newUnitId": "m3_script",
        "prerequisites": [
          "m3_tool_function",
          "m1_files"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_12",
          "target": "m3_script",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w3_13",
    "targetMappings": [
      {
        "newUnitId": "m3_debug",
        "prerequisites": [
          "m3_runtime"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w3_13",
          "target": "m3_debug",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w4_1",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w4_1",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w4_2",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w4_2",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w4_3",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w4_3",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w4_4",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w4_4",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w4_5",
    "targetMappings": [
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w4_5",
          "target": "m3_runtime",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m6_guardrail_approval",
        "prerequisites": [
          "m4_tool_call",
          "m6_eval_trace"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w4_5",
          "target": "m6_guardrail_approval",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w4_6",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w4_6",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m3_runtime",
        "prerequisites": [
          "m3_script"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w4_6",
          "target": "m3_runtime",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w4_7",
    "targetMappings": [
      {
        "newUnitId": "m6_runtime_ops",
        "prerequisites": [
          "m6_eval_trace",
          "m6_guardrail_approval",
          "m3_runtime"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w4_7",
          "target": "m6_runtime_ops",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w4_8",
    "targetMappings": [
      {
        "newUnitId": "m3_debug",
        "prerequisites": [
          "m3_runtime"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w4_8",
          "target": "m3_debug",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w5_1",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_1",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_2",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_2",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_3",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_3",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_4",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_4",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_5",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_5",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_6",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_6",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_7",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_7",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w5_8",
    "targetMappings": [
      {
        "newUnitId": "m2_c_elective",
        "prerequisites": [
          "m2_trace"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w5_8",
          "target": "m2_c_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w6_1",
    "targetMappings": [
      {
        "newUnitId": "m4_agent_model",
        "prerequisites": [
          "m0_agent_map",
          "m2_function_io"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_1",
          "target": "m4_agent_model",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w6_2",
    "targetMappings": [
      {
        "newUnitId": "m4_agent_model",
        "prerequisites": [
          "m0_agent_map",
          "m2_function_io"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w6_2",
          "target": "m4_agent_model",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w6_3",
    "targetMappings": [
      {
        "newUnitId": "m4_tool_call",
        "prerequisites": [
          "m4_agent_model",
          "m3_tool_function"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_3",
          "target": "m4_tool_call",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w6_4",
    "targetMappings": [
      {
        "newUnitId": "m4_memory_rag",
        "prerequisites": [
          "m4_agent_model",
          "m3_data_json"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_4",
          "target": "m4_memory_rag",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w6_5",
    "targetMappings": [
      {
        "newUnitId": "m4_agent_trace",
        "prerequisites": [
          "m4_loop",
          "m4_memory_rag"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_5",
          "target": "m4_agent_trace",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w6_6",
    "targetMappings": [
      {
        "newUnitId": "m4_loop",
        "prerequisites": [
          "m4_tool_call",
          "m2_trace"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_6",
          "target": "m4_loop",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w6_7",
    "targetMappings": [
      {
        "newUnitId": "m5_multi_agent_elective",
        "prerequisites": [
          "m5_workflow",
          "m4_loop"
        ],
        "migrationRule": {
          "type": "ELECTIVE",
          "sourceLegacyId": "w6_7",
          "target": "m5_multi_agent_elective",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "elective_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w6_8",
    "targetMappings": [
      {
        "newUnitId": "m4_agent_trace",
        "prerequisites": [
          "m4_loop",
          "m4_memory_rag"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w6_8",
          "target": "m4_agent_trace",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m6_eval_trace",
        "prerequisites": [
          "m4_agent_trace",
          "m1_artifact"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w6_8",
          "target": "m6_eval_trace",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w6_9",
    "targetMappings": [
      {
        "newUnitId": "m4_agent_artifact",
        "prerequisites": [
          "m4_agent_trace",
          "m1_artifact"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w6_9",
          "target": "m4_agent_artifact",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "boss_history_revalidate"
      }
    ]
  },
  {
    "legacyId": "w7_1",
    "targetMappings": [
      {
        "newUnitId": "m5_workflow",
        "prerequisites": [
          "m5_skill",
          "m4_loop"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w7_1",
          "target": "m5_workflow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w7_2",
    "targetMappings": [
      {
        "newUnitId": "m5_workflow",
        "prerequisites": [
          "m5_skill",
          "m4_loop"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w7_2",
          "target": "m5_workflow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w7_3",
    "targetMappings": [
      {
        "newUnitId": "m5_executor_choice",
        "prerequisites": [
          "m5_workflow",
          "m3_script"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w7_3",
          "target": "m5_executor_choice",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w7_4",
    "targetMappings": [
      {
        "newUnitId": "m5_workflow",
        "prerequisites": [
          "m5_skill",
          "m4_loop"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w7_4",
          "target": "m5_workflow",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w7_5",
    "targetMappings": [
      {
        "newUnitId": "m5_workflow",
        "prerequisites": [
          "m5_skill",
          "m4_loop"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w7_5",
          "target": "m5_workflow",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m7_capstone_brief",
        "prerequisites": [
          "m5_workflow",
          "m6_guardrail_approval"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w7_5",
          "target": "m7_capstone_brief",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w7_6",
    "targetMappings": [
      {
        "newUnitId": "m6_eval_trace",
        "prerequisites": [
          "m4_agent_trace",
          "m1_artifact"
        ],
        "migrationRule": {
          "type": "UPGRADE",
          "sourceLegacyId": "w7_6",
          "target": "m6_eval_trace",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_plus_artifact_validation"
      }
    ]
  },
  {
    "legacyId": "w7_7",
    "targetMappings": [
      {
        "newUnitId": "m7_capstone_build",
        "prerequisites": [
          "m7_capstone_brief",
          "m4_agent_artifact",
          "m6_eval_trace"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w7_7",
          "target": "m7_capstone_build",
          "sequence": 1,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      },
      {
        "newUnitId": "m7_capstone_uat",
        "prerequisites": [
          "m7_capstone_build",
          "m6_runtime_ops"
        ],
        "migrationRule": {
          "type": "SPLIT",
          "sourceLegacyId": "w7_7",
          "target": "m7_capstone_uat",
          "sequence": 2,
          "targetCount": 2
        },
        "completionPolicy": "split_history_no_unlock"
      }
    ]
  },
  {
    "legacyId": "w1_p1",
    "targetMappings": [
      {
        "newUnitId": "m1_files",
        "prerequisites": [
          "m1_terminal"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w1_p1",
          "target": "m1_files",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w2_p1",
    "targetMappings": [
      {
        "newUnitId": "m2_trace",
        "prerequisites": [
          "m2_function_io"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w2_p1",
          "target": "m2_trace",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "history_only_revalidate"
      }
    ]
  },
  {
    "legacyId": "w3_c1",
    "targetMappings": [
      {
        "newUnitId": "m3_debug",
        "prerequisites": [
          "m3_runtime"
        ],
        "migrationRule": {
          "type": "KEEP",
          "sourceLegacyId": "w3_c1",
          "target": "m3_debug",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "optional_history_no_mainline"
      }
    ]
  },
  {
    "legacyId": "w4_s1",
    "targetMappings": [
      {
        "newUnitId": "m3_debug",
        "prerequisites": [
          "m3_runtime"
        ],
        "migrationRule": {
          "type": "MERGE",
          "sourceLegacyId": "w4_s1",
          "target": "m3_debug",
          "sequence": 1,
          "targetCount": 1
        },
        "completionPolicy": "optional_history_no_mainline"
      }
    ]
  }
];

