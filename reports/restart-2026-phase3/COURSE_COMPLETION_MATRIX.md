# Course Completion Matrix

Generated from `COURSE_STATUS_MATRIX` in `packages/course-schema/src/status-matrix.ts`.

- Units: **39**. Tracks: 30 core mainline, 3 optional, 6 advanced.
- Statuses: **3 TEST_VERIFIED**, **36 SPEC_ONLY**, 0 IMPLEMENTED, 0 UAT_VERIFIED.
- Authored work-brief lessons: **10**. Of these, 7 describe manual practice and remain SPEC_ONLY. The other 29 Units have status records only.

`TEST_VERIFIED` covers the existing Phase 2 prototype operations for Prompt Builder, manifest export, and repair-trace inspection. Provider execution uses the deterministic MockProvider simulation. The listed validator is the run validation gate; manifest and trace checks have separate observable evidence. Phase 3 workbench integration and learner UAT remain unverified.

`SPEC_ONLY` Units have no playable Phase 3 exercise. Where a lesson has been authored, exercise type and evidence describe its manual practice. A dash indicates an unavailable validator, exercise, or evidence type.

`OPTIONAL` follows the existing elective flag. Required M6 and M7 Units use `ADVANCED`. The remaining non-elective Units use `CORE_MAINLINE`. Prerequisites follow the existing Unit registry.

| Unit | Track | Implementation status | Exercise types | Validator ID | Evidence type |
| --- | --- | --- | --- | --- | --- |
| `m0_ai_boundary` | `CORE_MAINLINE` | `SPEC_ONLY` | `claim-audit` | — | `claim-audit` |
| `m0_prompt_context` | `CORE_MAINLINE` | `TEST_VERIFIED` | `prompt-builder` | `validateProviderResult` | `prompt-run-evidence` |
| `m0_verify` | `CORE_MAINLINE` | `SPEC_ONLY` | `source-review` | — | `source-review` |
| `m0_privacy` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m0_agent_map` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m1_terminal` | `CORE_MAINLINE` | `SPEC_ONLY` | `terminal-lab` | — | `terminal-transcript` |
| `m1_files` | `CORE_MAINLINE` | `SPEC_ONLY` | `file-lab` | — | `file-layout-check` |
| `m1_git` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m1_artifact` | `CORE_MAINLINE` | `TEST_VERIFIED` | `artifact-export` | `validateProviderResult` | `artifact-manifest` |
| `m2_state` | `CORE_MAINLINE` | `SPEC_ONLY` | `state-table` | — | `state-table` |
| `m2_control_flow` | `CORE_MAINLINE` | `SPEC_ONLY` | `branch-walkthrough` | — | `branch-test-table` |
| `m2_function_io` | `CORE_MAINLINE` | `SPEC_ONLY` | `function-lab` | — | `function-call-log` |
| `m2_trace` | `CORE_MAINLINE` | `TEST_VERIFIED` | `trace-inspector` | `validateProviderResult` | `execution-trace` |
| `m2_c_elective` | `OPTIONAL` | `SPEC_ONLY` | — | — | — |
| `m3_python_basics` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_data_json` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_python_control_flow` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_tool_function` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_script` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_runtime` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_debug` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m3_http_api` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_agent_model` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_tool_call` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_loop` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_memory_rag` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_agent_trace` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m4_agent_artifact` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m5_skill` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m5_workflow` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m5_executor_choice` | `CORE_MAINLINE` | `SPEC_ONLY` | — | — | — |
| `m5_mcp` | `OPTIONAL` | `SPEC_ONLY` | — | — | — |
| `m5_multi_agent_elective` | `OPTIONAL` | `SPEC_ONLY` | — | — | — |
| `m6_eval_trace` | `ADVANCED` | `SPEC_ONLY` | — | — | — |
| `m6_guardrail_approval` | `ADVANCED` | `SPEC_ONLY` | — | — | — |
| `m6_runtime_ops` | `ADVANCED` | `SPEC_ONLY` | — | — | — |
| `m7_capstone_brief` | `ADVANCED` | `SPEC_ONLY` | — | — | — |
| `m7_capstone_build` | `ADVANCED` | `SPEC_ONLY` | — | — | — |
| `m7_capstone_uat` | `ADVANCED` | `SPEC_ONLY` | — | — | — |

## Task 7 practical project evidence

The 39 Unit rows above remain the authoritative course status matrix. The following three fictional projects are supplemental cross-unit fixtures; they do not silently upgrade a Unit or claim real-user acceptance.

| Project fixture | Primary Units | Fixture manifest | Automated novice simulation | Browser/UAT |
| --- | --- | --- | --- | --- |
| `work-brief` | `m0_prompt_context`, `m1_artifact`, `m2_trace` | `TEST_VERIFIED` | `NOT_VERIFIED` — generic visible repair simulator is tested; this manifest is not executed by it | `NOT_RUN` |
| `python-cleaning` | `m3_python_basics`, `m3_data_json`, `m3_python_control_flow`, `m3_script` | `TEST_VERIFIED` | `NOT_VERIFIED` — generic visible repair simulator is tested; this manifest is not executed by it | `NOT_RUN` |
| `local-agent` | `m4_agent_model`, `m4_tool_call`, `m4_agent_trace`, `m5_workflow`, `m6_guardrail_approval` | `TEST_VERIFIED` | `NOT_VERIFIED` — generic visible repair simulator is tested; this manifest is not executed by it | `NOT_RUN` |

Task 7 evidence is offline and deterministic. The generic black-box simulator contract is test-verified against a synthetic visible lesson; the three project manifests have not been executed by that simulator and therefore remain `NOT_VERIFIED` at the project-simulation level. The fixtures use local files, `MockProvider`/trace simulation metadata, and validators; they do not call a real provider, send network traffic, write external files, or replace the `SPEC_ONLY` status of unsupported Units. `REAL_USER_UAT=NOT_RUN` remains unchanged.
