# Agent Newbie Village Phase 3.2 Product Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 Phase 3.1 的运行时能力接入默认产品入口，形成 39 Unit、36 个可玩且可验证 Unit、三个可构建项目和可恢复存档组成的 Phase 3.2 产品候选版本。

**Architecture:** 保留 Phase 3.1 的旧入口与运行时接口，在其上增加一个由 `CourseManifest`/`ContentLoader` 驱动的 Phase 3.2 应用壳。课程、Exercise、Validator、Artifact 和 Progress 通过稳定 ID 连接；UI 只负责交互和展示，真实验证由包内运行时完成。浏览器中的 Python 继续使用独立 Worker 与本地 Pyodide，存档统一落到 IndexedDB Repository。

**Tech Stack:** TypeScript, Vite, Vitest, Playwright, IndexedDB, Web Worker, Pyodide, `@modelcontextprotocol/sdk`, deterministic local runtime。

**Spec:** `/Users/mac/.codex/attachments/486cc95d-b09b-4637-8cd5-f90b30668345/已粘贴的文本.txt`

## Global Constraints

- 保留 Phase 3.1 checkpoint `22f1cdadbff87ed795035ff2adea87628dfe1008` 及其 ZIP 证据。
- 默认根路径进入 Phase 3.2；`?shell=phase2` 保留旧兼容入口；测试参数不得改变产品入口。
- 保留 39 Unit、74 Legacy ID、现有 Unit ID、旧存档和 Phase 2/3/3.1 回归行为。
- 36 个主线/进阶 Unit 必须有独立 Lesson、Exercise、Validator、Evidence 和 Artifact；3 个选修 Unit 明确为 OPTIONAL。
- 不接入真实 Provider、付费 API、远程 MCP、真实用户文件或线上服务；MockProvider 必须标记为本地确定性模拟。
- Python 只能在独立 Worker 的受控虚拟文件系统中运行，不声称具备 OS 级恶意代码沙箱能力。
- 不修改 main、不推送、不创建正式 Release、不下载线上 Release、不进行批量美术生成。
- 所有新行为先写可失败测试，再实现最小通过版本，最后运行全量回归。

---

### Task 1: Phase 3.1 baseline and default product entry

**Files:**
- Modify: `apps/learner/src/app-shell.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_default_entry.test.ts`
- Modify: `tests/phase31_browser_e2e.js`
- Modify: `tests/phase2_browser_e2e.js` only if the legacy selector needs an explicit compatibility URL

**Interfaces:**
- `createAppShell(root)` selects `createPhase31Shell(root)` for `/` and only selects `createVerticalSlice(root)` for `shell=phase2`.
- `phase31=e2e|novice` changes test instrumentation only and never changes the selected product shell.

- [ ] Write a failing route test that opens the app without query parameters and asserts the Phase 3.2 root marker, while `shell=phase2` still renders the legacy marker.
- [ ] Run `vitest run tests/phase32_default_entry.test.ts` and observe the default-route failure.
- [ ] Change the route selector and product labels to Phase 3.2 without removing the legacy branch.
- [ ] Run the focused route test and the existing Phase 2/3 browser tests.
- [ ] Update the Phase 3.1 E2E to open `/` and assert that test query parameters only affect test ids.

### Task 2: Unified CourseManifest, world mapping, and authoritative status

**Files:**
- Create: `packages/course-schema/src/phase32-course.ts`
- Create: `packages/course-schema/src/world-registry.ts`
- Modify: `packages/course-schema/src/content-loader.ts`
- Modify: `packages/course-schema/src/content-types.ts`
- Modify: `packages/course-schema/src/index.ts`
- Create: `tests/phase32_course_authority.test.ts`

**Interfaces:**
- `PHASE32_COURSE_MANIFEST: CourseManifest` contains 8 worlds, chapters, levels, 39 units and 39 lesson references.
- `PHASE32_STATUS_MATRIX` contains 39 rows with `PLAYABLE_AND_VALIDATED` evidence for 36 non-elective units and `OPTIONAL` status for `m2_c_elective`, `m5_mcp`, and `m5_multi_agent_elective`.
- `createPhase32ContentLoader()` returns a `ContentLoader` whose manifest is the runtime source used by the app shell.

- [ ] Add tests for exact unit count, elective set, all prerequisite references, acyclic DAG, world coverage, and ContentLoader hash.
- [ ] Run the focused course test and verify it fails because no Phase 3.2 manifest exists.
- [ ] Build the manifest from existing `COURSE_UNITS`, preserving Unit IDs and prerequisites, and map the eight historical worlds without deleting legacy content.
- [ ] Make `ContentLoader` expose the manifest used by the shell and validate Unit-to-Lesson-to-Exercise references at load time.
- [ ] Add a status resolver that reads actual lesson/exercise/validator registrations instead of deriving status from module name.
- [ ] Run the focused course tests and the Phase 2/3/3.1 registry tests.

### Task 3: Independent Lesson content and renderer

**Files:**
- Create: `packages/course-schema/src/phase32-lessons.ts`
- Create: `apps/learner/src/lesson-renderer.ts`
- Modify: `packages/course-schema/src/content-types.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_lessons.test.ts`

**Interfaces:**
- Every playable Lesson contains `why`, `goals`, `explanation`, `principle`, `example`, `agentUseCase`, `operation`, `steps`, `commonErrors`, `failureEvidence`, `diagnostics`, `hints`, `repairTask`, `challenge`, `validationRules`, `completionConditions`, `ahaMoment`, `outcome`, and `nextStep`.
- `renderLesson(container, lesson, state)` renders the four stages: goal card, hands-on operation, progressive hints, and aha moment; long technical detail stays in expandable sections.

- [ ] Test that all 36 lessons have non-empty distinct teaching content and a unique operation/exercise ID.
- [ ] Test that the renderer shows only the first hint initially and reveals later hints after recorded failures.
- [ ] Replace generic generated lessons with unit-specific content, including M6/M7 and the six advanced units.
- [ ] Connect the renderer to the selected Unit and ContentLoader rather than reading only the historical lesson registry.
- [ ] Run lesson tests and a browser smoke test for first entry, lesson selection and aha moment.

### Task 4: Typed Exercise Registry and learning-target validators

**Files:**
- Create: `packages/exercise-engine/src/phase32-exercise-registry.ts`
- Create: `packages/exercise-engine/src/phase32-validators.ts`
- Modify: `packages/exercise-engine/src/index.ts`
- Modify: `packages/exercise-engine/src/engine.ts` only for typed retry/evidence hooks
- Create: `tests/phase32_exercises.test.ts`

**Interfaces:**
- `ExerciseType` covers `PROMPT_BUILDER`, `DATA_CLASSIFIER`, `PRIVACY_CLASSIFIER`, `LOGIC_BLOCKS`, `TERMINAL_SIMULATOR`, `VIRTUAL_FILE_SYSTEM`, `GIT_DIFF_LAB`, `JSON_EDITOR`, `CODE_READER`, `CODE_EDITOR`, `PYTHON_EXECUTION`, `DEBUG_LAB`, `API_LAB`, `STATE_MACHINE_LAB`, `TRACE_INSPECTOR`, `AGENT_CONFIGURATOR`, `TOOL_CALL_LAB`, `MEMORY_LAB`, `SKILL_EDITOR`, `WORKFLOW_EDITOR`, `MCP_INSPECTOR`, `EVAL_LAB`, and `CAPSTONE_BUILDER`.
- `PHASE32_EXERCISE_REGISTRY` maps every playable Unit to one typed definition with independent input, failure fixture, validator, artifact builder and completion/mastery rules.
- `validateExercise(type, input, context)` returns structured checks, error evidence, repair guidance and artifact data; no global `answer.includes(seed.evidence)` path is used.

- [ ] Write tests for at least one positive, negative, repair and artifact case for each validator family.
- [ ] Run the focused exercise tests and confirm the generic validator is insufficient for the new cases.
- [ ] Implement typed validators for privacy classification, JSON Schema, Python result, workflow graph, agent tool calls, eval reports, and artifact integrity.
- [ ] Register all 36 playable units and keep optional units visible but non-blocking.
- [ ] Connect progress events only after a real validator result and keep mastery on an independent challenge.
- [ ] Run focused exercise tests and the historical core-exercise tests.

### Task 5: Agent, Workflow, Skill, MCP, Context, Memory, Harness and Evals workspaces

**Files:**
- Create: `packages/learning-runtime/src/agent-builder.ts`
- Create: `packages/learning-runtime/src/lab-workspace.ts`
- Modify: `packages/learning-runtime/src/workflow-editor-model.ts`
- Modify: `packages/learning-runtime/src/workflow.ts`
- Modify: `packages/learning-runtime/src/save-system.ts`
- Modify: `packages/learning-runtime/src/memory-store.ts`
- Modify: `packages/learning-runtime/src/harness.ts`
- Modify: `packages/learning-runtime/src/eval.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_labs.test.ts`

**Interfaces:**
- `AgentBuilderConfig` serializes name, role, goal, instructions, input/output schemas, tools, permissions, memory, maxSteps, timeout, retry and failure policy.
- `WorkflowEditorModel.connect(from, to, port)` supports `condition.yes/no` and `loop.body/next`; the same `WorkflowGraph` is passed to `WorkflowRuntime`.
- `PersistentCheckpointStore` stores JSON checkpoints by run ID and supports reload/resume after page refresh.
- `runSkillPlayground`, `runMcpInspection`, `buildContextView`, `runHarness`, and `evaluateDetailed` return observable traces and structured failures.

- [ ] Write tests for editable Agent configuration, non-fixed deterministic outcomes, workflow port connections, persisted checkpoint reload, skill export, MCP protocol messages, context hashes, memory confirmation, harness resume, and per-case eval output.
- [ ] Run focused lab tests and observe missing builder/UI/persistence behavior.
- [ ] Implement the smallest typed adapters over existing runtimes and official MCP SDK; retain `IN_MEMORY_MCP` labeling.
- [ ] Add phase32 lab panels with editable fields, trace output and failure/repair controls.
- [ ] Replace weak JSON-schema non-empty checks with actual required/type/property validation.
- [ ] Run focused lab tests and existing Phase 3 runtime tests.

### Task 6: Python Lab virtual filesystem and browser safety behavior

**Files:**
- Create: `packages/learning-runtime/src/python-virtual-fs.ts`
- Modify: `packages/learning-runtime/src/pyodide-worker.ts`
- Modify: `packages/learning-runtime/src/python-worker.ts`
- Modify: `packages/learning-runtime/src/python-experiments.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_python_lab.test.ts`
- Create: `tests/phase32_python_security.js`

**Interfaces:**
- `VirtualFileSystem` exposes `mkdir`, `writeFile`, `readFile`, `listDir`, `remove`, and `snapshot` under `/workspace` only.
- Worker requests include code, virtual files, timeout, output limit and clean-run flag; responses include stdout, stderr, file snapshot, line/column error location, duration and result hash.

- [ ] Add tests for real PY07 file creation/read/write, all 14 normal experiments, 14 failure fixtures, timeout, output limit and network denial.
- [ ] Run the focused tests and observe PY07 failing when the virtual filesystem is absent.
- [ ] Implement the virtual filesystem through Pyodide FS APIs, never through host `open` or user paths.
- [ ] On timeout or security failure terminate the Worker and initialize a clean Worker for the next run.
- [ ] Add browser checks proving `/workspace` is visible while host files, cross-origin requests and application objects are not exposed.
- [ ] Run Python tests, browser security test and Phase 3.1 Python regression.

### Task 7: Guided Project Workspaces and real artifact export/reimport

**Files:**
- Create: `packages/learning-runtime/src/project-workspace.ts`
- Modify: `packages/learning-runtime/src/project-runtime.ts`
- Modify: `packages/learning-runtime/src/artifact-store.ts`
- Modify: `packages/learning-runtime/src/save-system.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_projects.test.ts`

**Interfaces:**
- `ProjectDraft` stores editable configuration/input and starts in `DRAFT`.
- `runProjectDraft(project)` returns `FAILED`, `REPAIR_REQUIRED`, or `VALIDATED` based on actual runtime output; no project starts `COMPLETED`.
- `exportProjectArtifact(projectId)` returns file contents, per-file SHA256, trace, eval report, README and manifest; `importProjectArtifact(raw)` verifies hashes and restores a draft.

- [ ] Add tests for edit → execute → failure → repair → validate → export → import for all three projects.
- [ ] Run focused project tests and observe that current one-click project cards do not provide editable drafts.
- [ ] Implement work-brief editing and MockProvider result differences from structured input.
- [ ] Implement Python project CSV/code editors using real Pyodide virtual files.
- [ ] Implement knowledge-assistant Agent/Workflow/approval/eval controls with deterministic local runtime labeling.
- [ ] Connect ArtifactStore to actual file records and validate reimport hashes.
- [ ] Run project tests and browser project flows.

### Task 8: Unified save/progress/checkpoint/achievement loop and world map

**Files:**
- Create: `packages/learning-runtime/src/product-save.ts`
- Modify: `packages/learning-runtime/src/indexeddb-storage.ts`
- Modify: `packages/learning-runtime/src/progress-store.ts`
- Modify: `packages/learning-runtime/src/gamification.ts`
- Modify: `apps/learner/src/world-map.ts`
- Modify: `apps/learner/src/character-guide.ts`
- Modify: `apps/learner/src/phase31-shell.ts`
- Create: `tests/phase32_product_loop.test.ts`

**Interfaces:**
- `ProductSave` unifies profile, course/unit/lesson progress, attempts, evidence, artifacts, achievements, memory, settings, checkpoints and migration receipts in one IndexedDB-backed projection.
- `completeUnit` and `masterUnit` are separate idempotent events; mastery requires a different challenge/run ID.
- World map renders the eight historical worlds, chapters, levels, prerequisites, unlock conditions, status, mastery, Boss/challenge and artifact entry.

- [ ] Add tests for idempotent XP, completed-versus-mastered distinction, backup/read-back/hash, checkpoint restore, prototype migration receipt and no overwrite of original save.
- [ ] Run focused save tests and observe disconnected SaveRepository/ProgressStore behavior.
- [ ] Implement the unified product projection over the existing repository without changing historical formal save schemas.
- [ ] Add world/character event messages for first entry, failure, consecutive failure, repair, mastery, unlock and project completion.
- [ ] Add responsive map navigation for map/current task/dictionary/labs/projects/achievements/settings.
- [ ] Run product-loop tests and browser refresh/restart/import/recovery checks.

### Task 9: Node policy, offline launcher, docs and machine evidence

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create or modify: `.nvmrc` and `.node-version`
- Modify: `tools/check-environment.mjs`
- Modify: `tools/start.command`
- Modify: `tools/start.bat`
- Modify: `README.md`
- Create: `tests/phase32_launch_modes.test.ts`

**Interfaces:**
- `check-environment.mjs --mode=dev` checks local dependencies; `--mode=prebuilt` checks Node policy and `dist/learner` only.
- Both launcher modes open the default Phase 3.2 root path without CDN, model download or dependency installation.

- [ ] Add tests for dev mode, prebuilt mode with no node_modules, and a rejected unsupported Node version.
- [ ] Verify current official Node LTS/compatibility evidence from package metadata and record the chosen supported policy; do not infer it from the old Phase 3.1 gate alone.
- [ ] Update engines, lock metadata, version files, environment checker, README and launch scripts consistently.
- [ ] Run macOS shell syntax and static prebuilt server checks; record Windows CI as NOT_RUN if no Windows runner is available.
- [ ] Ensure the ZIP contains a standalone `dist/learner` plus launcher instructions and no node_modules/.git/.vite/.runtime.

### Task 10: Phase 3.2 integration E2E, novice flows, regression and delivery

**Files:**
- Create: `tests/phase32_browser_e2e.js`
- Create: `tests/phase32_novice_flows.js`
- Create: `reports/restart-2026-phase3.2/PHASE3_2_IMPLEMENTATION_REPORT.md`
- Create: `reports/restart-2026-phase3.2/PHASE3_2_COURSE_COMPLETION_MATRIX.md`
- Create: `reports/restart-2026-phase3.2/DELIVERY_MANIFEST.md`
- Create: `reports/restart-2026-phase3.2/DELIVERY_MANIFEST.sha256`
- Create: `reports/restart-2026-phase3.2/evidence/`

**Interfaces:**
- `phase32_browser_e2e.js` opens `/` without special entry parameters and reports visible UI interactions, failures, repairs, exports, imports and recovery.
- Automated learner labels are `AUTOMATED_LEARNER_FLOW`, with NOVICE_A/B/C profiles; no hidden answer or validator state is read.

- [ ] Add failing integration checks for default product entry, 36 lesson interactions, eight labs, three projects, artifact reimport, refresh/recovery and navigation.
- [ ] Run the integration suite to establish the failure baseline.
- [ ] Fix integration issues without weakening validators or replacing user operations with preloaded valid inputs.
- [ ] Run full Phase 2, Phase 3, Phase 3.1 and Phase 3.2 tests, typecheck, build, static server and ZIP checks.
- [ ] Generate a 39-unit matrix, 74-ID mapping verification, environment evidence, test summary and SHA256 manifest.
- [ ] Package a standalone ZIP, verify it with `unzip -tq`, record the ZIP hash, and report remaining unverified states honestly.

## Self-review checklist

- [ ] No Phase 1/2/3/3.1 documents or historical HTML are overwritten.
- [ ] The authoritative runtime manifest is the object used by both tests and the product shell.
- [ ] Every playable Unit has a distinct operation, validator and artifact path.
- [ ] Optional units never appear as prerequisites for mainline units.
- [ ] `COMPLETED` never implies `MASTERED` and both events are idempotent.
- [ ] Browser tests use visible UI only; automated learner results are not described as real UAT.
- [ ] Node/environment, Windows, asset recovery and real provider states are reported as verified or not verified from evidence.
