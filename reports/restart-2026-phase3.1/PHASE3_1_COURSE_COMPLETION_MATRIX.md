# Phase 3.1 课程完成矩阵

机器来源：`packages/course-schema/src/phase31-curriculum.ts`、`packages/course-schema/src/registry.ts`、`packages/exercise-engine/src/unit-exercises.ts`。

```text
TOTAL_UNIT=39
CORE_MAINLINE=30
OPTIONAL=3
ADVANCED=6
CORE_STATUS=PLAYABLE_AND_VALIDATED
NON_CORE_STATUS=CONTENT_READY
PREREQUISITE_DAG=ACYCLIC
BROKEN_PREREQUISITE=0
```

| Unit | Track | Status | Exercise / Validator |
| --- | --- | --- | --- |
| m0_ai_boundary | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m0_ai_boundary |
| m0_prompt_context | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m0_prompt_context |
| m0_verify | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m0_verify |
| m0_privacy | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m0_privacy |
| m0_agent_map | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m0_agent_map |
| m1_terminal | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m1_terminal |
| m1_files | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m1_files |
| m1_git | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m1_git |
| m1_artifact | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m1_artifact |
| m2_state | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m2_state |
| m2_control_flow | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m2_control_flow |
| m2_function_io | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m2_function_io |
| m2_trace | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m2_trace |
| m3_python_basics | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_python_basics |
| m3_data_json | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_data_json |
| m3_python_control_flow | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_python_control_flow |
| m3_tool_function | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_tool_function |
| m3_script | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_script |
| m3_runtime | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_runtime |
| m3_debug | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_debug |
| m3_http_api | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m3_http_api |
| m4_agent_model | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_agent_model |
| m4_tool_call | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_tool_call |
| m4_loop | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_loop |
| m4_memory_rag | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_memory_rag |
| m4_agent_trace | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_agent_trace |
| m4_agent_artifact | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m4_agent_artifact |
| m5_skill | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m5_skill |
| m5_workflow | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m5_workflow |
| m5_executor_choice | CORE_MAINLINE | PLAYABLE_AND_VALIDATED | phase31-m5_executor_choice |
| m2_c_elective | OPTIONAL | CONTENT_READY | — |
| m5_mcp | OPTIONAL | CONTENT_READY | — |
| m5_multi_agent_elective | OPTIONAL | CONTENT_READY | — |
| m6_eval_trace | ADVANCED | CONTENT_READY | — |
| m6_guardrail_approval | ADVANCED | CONTENT_READY | — |
| m6_runtime_ops | ADVANCED | CONTENT_READY | — |
| m7_capstone_brief | ADVANCED | CONTENT_READY | — |
| m7_capstone_build | ADVANCED | CONTENT_READY | — |
| m7_capstone_uat | ADVANCED | CONTENT_READY | — |

## 判定规则

- 核心 Unit 的定义来自 `COURSE_UNITS.filter(!elective && module !== M6 && module !== M7)`，不是手写页面数量。
- 每个核心 Unit 都有独立输入校验、失败证据、重试、成功输出和 Artifact；通用测试逐个执行 30 个定义。
- `CONTENT_READY` 不等于自动完成，选修/高级 Unit 不会阻塞核心主线。
- 这份矩阵描述自动化验证状态，不等于真实用户掌握或真实 UAT。
