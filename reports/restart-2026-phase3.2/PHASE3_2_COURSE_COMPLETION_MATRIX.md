# Phase 3.2 Course Completion Matrix

机器来源：`PHASE32_COURSE_MANIFEST`、`PHASE32_LESSON_REGISTRY`、`PHASE32_EXERCISE_REGISTRY`、`tests/phase32_machine_checks.test.ts`、`tests/phase32_exercises.test.ts`。

规则：`PLAYABLE_AND_VALIDATED` 表示有独立 Lesson、独立操作、独立 Validator、失败证据、Retry 和 Artifact；`OPTIONAL` 有完整内容但不阻塞主线。每个 Lesson 的 `lessonId=phase32-{unit_id}`，每个验证器的逻辑入口为 `phase32-validator:{unit_id}`。

| World / Unit | Track | Exercise type | Prerequisites | Completion evidence |
|---|---|---|---|---|
| AI 启蒙营 / `m0_ai_boundary` | PLAYABLE_AND_VALIDATED | DATA_CLASSIFIER | — | failure → repair → artifact |
| AI 启蒙营 / `m0_prompt_context` | PLAYABLE_AND_VALIDATED | PROMPT_BUILDER | `m0_ai_boundary` | failure → request hashes → artifact |
| AI 启蒙营 / `m0_verify` | PLAYABLE_AND_VALIDATED | TRACE_INSPECTOR | `m0_prompt_context` | first failure → repair → artifact |
| AI 启蒙营 / `m0_privacy` | PLAYABLE_AND_VALIDATED | PRIVACY_CLASSIFIER | `m0_prompt_context` | classification/redaction → artifact |
| AI 启蒙营 / `m0_agent_map` | PLAYABLE_AND_VALIDATED | LOGIC_BLOCKS | `m0_ai_boundary`, `m0_verify` | graph → trace → artifact |
| 黑窗口村 / `m1_terminal` | PLAYABLE_AND_VALIDATED | TERMINAL_SIMULATOR | `m0_ai_boundary` | path failure → repair → artifact |
| 黑窗口村 / `m1_files` | PLAYABLE_AND_VALIDATED | VIRTUAL_FILE_SYSTEM | `m1_terminal` | source preserved → artifact |
| 黑窗口村 / `m1_git` | PLAYABLE_AND_VALIDATED | GIT_DIFF_LAB | `m1_files` | diff/rollback → artifact |
| 黑窗口村 / `m1_artifact` | PLAYABLE_AND_VALIDATED | CODE_READER | `m1_files`, `m0_verify` | manifest/trace link → artifact |
| 代码森林 / `m2_state` | PLAYABLE_AND_VALIDATED | STATE_MACHINE_LAB | `m1_terminal` | state transitions → artifact |
| 代码森林 / `m2_control_flow` | PLAYABLE_AND_VALIDATED | LOGIC_BLOCKS | `m2_state` | branch/loop graph → artifact |
| 代码森林 / `m2_function_io` | PLAYABLE_AND_VALIDATED | CODE_READER | `m2_control_flow` | input/output contract → artifact |
| 代码森林 / `m2_trace` | PLAYABLE_AND_VALIDATED | TRACE_INSPECTOR | `m2_function_io` | first failure/repair → artifact |
| C 语言矿山 / `m2_c_elective` | OPTIONAL | CODE_READER | `m2_trace` | optional boundary artifact |
| Python 花园 / `m3_python_basics` | PLAYABLE_AND_VALIDATED | CODE_EDITOR | `m2_trace` | typed Python run → artifact |
| Python 花园 / `m3_data_json` | PLAYABLE_AND_VALIDATED | JSON_EDITOR | `m3_python_basics` | parse/schema/type checks |
| Python 花园 / `m3_python_control_flow` | PLAYABLE_AND_VALIDATED | PYTHON_EXECUTION | `m3_data_json` | real execution → artifact |
| Python 花园 / `m3_tool_function` | PLAYABLE_AND_VALIDATED | API_LAB | `m3_python_control_flow` | request/response contract |
| Python 花园 / `m3_script` | PLAYABLE_AND_VALIDATED | VIRTUAL_FILE_SYSTEM | `m3_tool_function`, `m1_files` | workspace files → artifact |
| 环境工坊 / `m3_runtime` | PLAYABLE_AND_VALIDATED | DEBUG_LAB | `m3_script` | runtime diagnosis → artifact |
| 环境工坊 / `m3_debug` | PLAYABLE_AND_VALIDATED | DEBUG_LAB | `m3_runtime` | minimal repair → rerun |
| 环境工坊 / `m3_http_api` | PLAYABLE_AND_VALIDATED | API_LAB | `m3_data_json`, `m3_debug` | HTTP contract evidence |
| 智能体工坊 / `m4_agent_model` | PLAYABLE_AND_VALIDATED | AGENT_CONFIGURATOR | `m0_agent_map`, `m2_function_io` | config/result → artifact |
| 智能体工坊 / `m4_tool_call` | PLAYABLE_AND_VALIDATED | TOOL_CALL_LAB | `m4_agent_model`, `m3_tool_function` | tool/schema/permission |
| 智能体工坊 / `m4_loop` | PLAYABLE_AND_VALIDATED | STATE_MACHINE_LAB | `m4_tool_call`, `m2_trace` | bounded loop trace |
| 智能体工坊 / `m4_memory_rag` | PLAYABLE_AND_VALIDATED | MEMORY_LAB | `m4_agent_model`, `m3_data_json` | scope/source/confirmation |
| 智能体工坊 / `m4_agent_trace` | PLAYABLE_AND_VALIDATED | TRACE_INSPECTOR | `m4_loop`, `m4_memory_rag` | trace diagnosis |
| 智能体工坊 / `m4_agent_artifact` | PLAYABLE_AND_VALIDATED | CODE_READER | `m4_agent_trace`, `m1_artifact` | export/reopen evidence |
| 工作流工场 / `m5_skill` | PLAYABLE_AND_VALIDATED | SKILL_EDITOR | `m0_prompt_context`, `m4_agent_artifact` | validate/playground/export |
| 工作流工场 / `m5_workflow` | PLAYABLE_AND_VALIDATED | WORKFLOW_EDITOR | `m5_skill`, `m4_loop` | graph/trace/checkpoint |
| 工作流工场 / `m5_executor_choice` | PLAYABLE_AND_VALIDATED | DATA_CLASSIFIER | `m5_workflow`, `m3_script` | executor decision artifact |
| 工作流工场 / `m5_mcp` | OPTIONAL | MCP_INSPECTOR | `m5_skill`, `m4_tool_call` | optional SDK protocol trace |
| 工作流工场 / `m5_multi_agent_elective` | OPTIONAL | AGENT_CONFIGURATOR | `m5_workflow`, `m4_loop` | optional handoff artifact |
| 工作流工场 / `m6_eval_trace` | PLAYABLE_AND_VALIDATED | EVAL_LAB | `m4_agent_trace`, `m1_artifact` | per-case eval report |
| 工作流工场 / `m6_guardrail_approval` | PLAYABLE_AND_VALIDATED | TOOL_CALL_LAB | `m4_tool_call`, `m6_eval_trace` | approval/recovery evidence |
| 工作流工场 / `m6_runtime_ops` | PLAYABLE_AND_VALIDATED | WORKFLOW_EDITOR | `m6_eval_trace`, `m6_guardrail_approval`, `m3_runtime` | durable resume evidence |
| 工作流工场 / `m7_capstone_brief` | PLAYABLE_AND_VALIDATED | CAPSTONE_BUILDER | `m5_workflow`, `m6_guardrail_approval` | project brief artifact |
| 工作流工场 / `m7_capstone_build` | PLAYABLE_AND_VALIDATED | CAPSTONE_BUILDER | `m7_capstone_brief`, `m4_agent_artifact`, `m6_eval_trace` | build/eval/export evidence |
| 工作流工场 / `m7_capstone_uat` | PLAYABLE_AND_VALIDATED | CAPSTONE_BUILDER | `m7_capstone_build`, `m6_runtime_ops` | independent UAT → graduation |

## Machine totals

```ini
TOTAL_UNIT=39
PLAYABLE_AND_VALIDATED=36
OPTIONAL=3
WORLD_COUNT=8
UNIQUE_LESSON_OPERATIONS=39
UNIT_VALIDATORS=39
LEGACY_ID_MAPPINGS=74
DAG=ACYCLIC
BROKEN_PREREQUISITES=0
ELECTIVE_BLOCKERS=0
```

The three optional units are `m2_c_elective`, `m5_mcp`, and `m5_multi_agent_elective`; no required Unit lists an optional Unit as a prerequisite.

