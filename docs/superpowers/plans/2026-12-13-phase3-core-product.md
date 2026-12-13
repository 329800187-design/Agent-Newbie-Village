# Phase 3 Core Product Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Agent Newbie Village core product candidate on top of the verified Phase 2 foundation: data-driven lessons, real exercises, deterministic Agent/Workflow/Eval practice, safe Python execution boundaries, persistent progress, gamified navigation, three practical projects, and automated evidence.

**Architecture:** Keep the Phase 2 `course-schema` and `learning-runtime` packages as stable compatibility boundaries. Add content validation and `exercise-engine` as pure deterministic packages first, then extend runtime capabilities behind explicit interfaces; the learner UI consumes those interfaces and never fabricates completion. Use browser-native IndexedDB and Web Workers so the prototype remains offline-first and dependency-light.

**Tech Stack:** TypeScript 5.9, Vitest 4, Vite 7, Playwright Core 1.61, browser IndexedDB, Web Worker, optional Pyodide adapter, deterministic fixtures, existing Phase 2 MockProvider.

**Spec:** `docs/superpowers/specs/2026-12-13-phase3-core-product-design.md`

## Global Constraints

- Preserve all Phase 1–Phase 2 reports, source, assets, mappings, and delivery evidence.
- Keep 39 Unit IDs and 74 Legacy IDs compatible; do not make a new Unit replace an old ID.
- Real Provider is not used; all tests use fictional fixtures and deterministic local behavior.
- No real user data collection, external message, production release, main push, formal old-save migration, or asset overwrite.
- A simulated runtime must be labeled `SIMULATION` and must not be reported as a real Python or MCP execution.
- Every new production behavior has a failing test before its implementation.
- Every completed task ends with targeted tests, full relevant regression, typecheck, build, and `git diff --check`.

### Task 1: Add the data-driven lesson and exercise contracts

**Files:**
- Create: `packages/course-schema/src/content-types.ts`
- Create: `packages/course-schema/src/content-registry.ts`
- Create: `packages/course-schema/src/content-validate.ts`
- Modify: `packages/course-schema/src/index.ts`
- Create: `packages/exercise-engine/src/types.ts`
- Create: `packages/exercise-engine/src/validators.ts`
- Create: `packages/exercise-engine/src/engine.ts`
- Create: `packages/exercise-engine/src/index.ts`
- Test: `tests/phase3_content.test.ts`
- Test: `tests/phase3_exercise_engine.test.ts`

**Interfaces:**
- `CourseContent = { worlds: WorldContent[]; lessons: LessonContent[] }`.
- `LessonContent` must expose `lessonId`, `unitId`, `title`, `learningGoals`, `prerequisites`, `knowledgePoints`, `explanation`, `principle`, `example`, `operation`, `commonErrors`, `diagnostics`, `hints`, `validationRules`, `completionConditions`, `artifact`, and `extensions`.
- `ExerciseDefinition<I, O>` must expose `exerciseId`, `type`, `inputSchema`, `outputSchema`, `initialState`, `validate(input, state)`, `evidence(state)`, `hint(state, attempt)`, `maxRetries`, and `completionRule`.
- `ExerciseEngine.start(id)`, `.submit(input)`, `.hint()`, `.retry()`, and `.snapshot()` must return state/evidence objects without granting completion through a UI-only event.

- [ ] **Step 1: Write failing content and exercise tests.** Assert that an empty lesson is rejected, a real Prompt Builder exercise changes output when `format` changes, failed validation retains evidence, hints do not contain the expected answer, and a second success is idempotent.
- [ ] **Step 2: Run the tests and verify the expected missing-module failures.** Run `npm exec vitest run tests/phase3_content.test.ts tests/phase3_exercise_engine.test.ts --config vitest.config.ts`; expected failure is missing exports or definitions, not a test-runner error.
- [ ] **Step 3: Implement the minimal content schema, validator, exercise state machine, and Prompt Builder adapter.** Keep validators pure and make retry/stop/completion transitions explicit.
- [ ] **Step 4: Run the targeted tests, then the Phase 2 tests and typecheck.** Run `npm exec vitest run tests/phase3_content.test.ts tests/phase3_exercise_engine.test.ts --config vitest.config.ts`, `npm run test:phase2`, and `npm run typecheck:phase2`.
- [ ] **Step 5: Commit.** Run `git add packages/course-schema packages/exercise-engine tests/phase3_content.test.ts tests/phase3_exercise_engine.test.ts && git commit -m "feat: add course content and exercise contracts"`.

### Task 2: Publish real first lessons and the 39-Unit status matrix

**Files:**
- Create: `packages/course-schema/src/lesson-registry.ts`
- Create: `packages/course-schema/src/status-matrix.ts`
- Create: `reports/restart-2026-phase3/COURSE_COMPLETION_MATRIX.md`
- Modify: `packages/course-schema/src/index.ts`
- Test: `tests/phase3_lesson_registry.test.ts`

**Interfaces:**
- `LESSON_REGISTRY` contains the first complete work-brief lessons for `m0_ai_boundary`, `m0_prompt_context`, `m0_verify`, `m1_terminal`, `m1_files`, `m1_artifact`, `m2_state`, `m2_control_flow`, `m2_function_io`, and `m2_trace`.
- Every lesson has a non-empty real operation and an artifact or observable evidence requirement.
- `COURSE_STATUS_MATRIX` has exactly one record per existing Unit with `track` in `CORE_MAINLINE | OPTIONAL | ADVANCED`, `implementationStatus`, `exerciseTypes`, `validatorId`, and `evidenceType`.

- [ ] **Step 1: Add failing tests for lesson uniqueness, registry coverage, and matrix coverage.** Assert every core lesson has all required fields, duplicate lesson text is rejected, the matrix covers all 39 units exactly once, and no optional prerequisite blocks a non-elective unit.
- [ ] **Step 2: Run the tests and verify they fail because the registry is absent.** Run `npm exec vitest run tests/phase3_lesson_registry.test.ts --config vitest.config.ts`.
- [ ] **Step 3: Implement curated content for the first vertical slice and explicit status rows for all remaining Units.** Unsupported content stays `SPEC_ONLY`; no copied placeholder lesson is marked playable.
- [ ] **Step 4: Run the content tests, course invariant tests, and write the matrix report from the registry.**
- [ ] **Step 5: Commit.** Run `git add packages/course-schema reports/restart-2026-phase3/COURSE_COMPLETION_MATRIX.md tests/phase3_lesson_registry.test.ts && git commit -m "feat: publish phase3 lesson registry"`.

### Task 3: Implement deterministic Agent Lab, Tool Registry, Workflow, and Evals

**Files:**
- Create: `packages/learning-runtime/src/agent-types.ts`
- Create: `packages/learning-runtime/src/tool-registry.ts`
- Create: `packages/learning-runtime/src/agent-runtime.ts`
- Create: `packages/learning-runtime/src/workflow.ts`
- Create: `packages/learning-runtime/src/eval.ts`
- Modify: `packages/learning-runtime/src/index.ts`
- Test: `tests/phase3_agent_runtime.test.ts`
- Test: `tests/phase3_workflow_eval.test.ts`

**Interfaces:**
- `ToolDefinition` has `toolId`, `name`, `description`, `inputSchema`, `outputSchema`, `permissionLevel`, `timeoutMs`, `retryPolicy`, and `executionHandler`.
- `ToolRegistry.register()`, `.get()`, `.list()`, and `.execute()` support `read_fixture`, `search_fixture`, `extract_fields`, `calculate`, `validate_json`, and `write_artifact`; write operations require an approval event.
- `AgentRuntime.run(config, input)` returns `{ status, output, trace, state, artifacts, stoppedReason }` and enforces max steps, retry policy, permission checks, and deterministic Mock Model decisions.
- `WorkflowRuntime.run(graph, input)` executes `start`, `input`, `prompt`, `tool`, `condition`, `loop`, `approval`, `validator`, and `output` nodes and emits trace events.
- `EvaluationEngine.evaluate(dataset, run)` scores both final output and observable trajectory events.

- [ ] **Step 1: Write failing tests for input-dependent model behavior, permission denial, multi-step tool traces, workflow branches, and trajectory evaluation.**
- [ ] **Step 2: Run targeted tests and verify missing implementation failures.** Run `npm exec vitest run tests/phase3_agent_runtime.test.ts tests/phase3_workflow_eval.test.ts --config vitest.config.ts`.
- [ ] **Step 3: Implement the registry, deterministic model, runtime state machine, workflow executor, and eval engine with no network access.**
- [ ] **Step 4: Run targeted tests, Phase 2 runtime tests, typecheck, and learner build.**
- [ ] **Step 5: Commit.** Run `git add packages/learning-runtime tests/phase3_agent_runtime.test.ts tests/phase3_workflow_eval.test.ts && git commit -m "feat: add deterministic agent lab runtime"`.

### Task 4: Add Python execution boundary and safety evidence

**Files:**
- Create: `packages/learning-runtime/src/python-runtime.ts`
- Create: `packages/learning-runtime/src/python-worker.ts`
- Create: `tests/phase3_python_runtime.test.ts`
- Create: `tests/phase3_python_isolation.test.ts`
- Modify: `packages/learning-runtime/src/index.ts`
- Modify: `package.json` and `package-lock.json` only if an official runtime dependency is verified and required
- Create: `reports/restart-2026-phase3/evidence/python-runtime.md`

**Interfaces:**
- `PythonRuntime.execute({ code, input, timeoutMs })` returns `{ mode: "PYODIDE" | "TRACE_SIMULATION"; status: "ok" | "error" | "timeout" | "terminated"; stdout; stderr; trace; }`.
- `PythonRuntime` never reads arbitrary host paths, never enables network by default, refuses unknown package installation, and exposes an explicit `terminate()` operation.
- Worker messages are structured and include `requestId`; stale responses cannot update a newer run.

- [ ] **Step 1: Verify the current official Pyodide package/runtime availability and decide whether the local bundle can be included offline.** Record the version and evidence; if it cannot be bundled safely, keep the adapter labeled `TRACE_SIMULATION` and do not call it real Python.
- [ ] **Step 2: Write failing tests for output, syntax/runtime errors, timeout termination, no host-file access, no network default, and stale-response rejection.**
- [ ] **Step 3: Run the tests and confirm the expected missing-runtime failures.**
- [ ] **Step 4: Implement the Worker adapter and a clearly labeled fallback simulator.** The first real examples cover variables, collections, branches, loops, functions, JSON/CSV, cleaning, exceptions, and debugging fixtures.
- [ ] **Step 5: Run targeted safety tests, typecheck, build, and write the evidence file with PASS/NOT_VERIFIED per boundary.**
- [ ] **Step 6: Commit.** Run `git add packages/learning-runtime tests/phase3_python_runtime.test.ts tests/phase3_python_isolation.test.ts reports/restart-2026-phase3/evidence/python-runtime.md package.json package-lock.json && git commit -m "feat: add bounded python execution runtime"`.

### Task 5: Implement IndexedDB persistence, migration, progress, XP, and artifacts

**Files:**
- Create: `packages/learning-runtime/src/indexeddb-storage.ts`
- Create: `packages/learning-runtime/src/progress-store.ts`
- Create: `packages/learning-runtime/src/memory-store.ts`
- Create: `packages/learning-runtime/src/artifact-store.ts`
- Create: `tests/phase3_storage.test.ts`
- Create: `tests/phase3_progress.test.ts`
- Modify: `packages/learning-runtime/src/index.ts`
- Create: `reports/restart-2026-phase3/evidence/storage-migration.json`

**Interfaces:**
- `ProgressStore` computes `LOCKED | AVAILABLE | IN_PROGRESS | FAILED | COMPLETED | MASTERED` from course prerequisites and evidence, never from map clicks.
- `ProgressStore.recordEvent()` is idempotent by event ID; verified completion emits XP once, while mastery requires independent evidence.
- `IndexedDbRepository` provides `open`, `transaction`, `get`, `put`, `delete`, `exportBackup`, `importBackup`, and `verifyIntegrity` with schema version `phase3-prototype-v1`.
- `migratePhase2LocalStorage()` converts only the Phase 2 prototype key and preserves failed runs, artifact references, and exposed prerequisites.

- [ ] **Step 1: Write failing tests for migration, transaction rollback, recovery after reload, backup/import, integrity rejection, unlock calculation, XP idempotency, and artifact collection.**
- [ ] **Step 2: Run targeted tests and verify missing API failures.** Run `npm exec vitest run tests/phase3_storage.test.ts tests/phase3_progress.test.ts --config vitest.config.ts`.
- [ ] **Step 3: Implement the in-memory repository adapter first, then the IndexedDB adapter against the same interface.**
- [ ] **Step 4: Run targeted tests in both memory and fake browser contexts, then typecheck and build.**
- [ ] **Step 5: Commit.** Run `git add packages/learning-runtime tests/phase3_storage.test.ts tests/phase3_progress.test.ts reports/restart-2026-phase3/evidence/storage-migration.json && git commit -m "feat: add progress and prototype persistence"`.

### Task 6: Replace the prototype shell with the data-driven gamified learner workbench

**Files:**
- Create: `apps/learner/src/product-shell.ts`
- Create: `apps/learner/src/world-map.ts`
- Create: `apps/learner/src/character-guide.ts`
- Create: `apps/learner/src/workbench.ts`
- Modify: `apps/learner/src/app-shell.ts`
- Modify: `apps/learner/src/main.ts`
- Create: `tests/phase3_browser_e2e.js`
- Create: `reports/restart-2026-phase3/evidence/browser/`

**Interfaces:**
- The UI renders map state from `ProgressStore`, lesson data from `LESSON_REGISTRY`, and exercise state from `ExerciseEngine`.
- `data-testid` anchors include `world-map`, `current-lesson`, `exercise-workbench`, `trace-panel`, `artifact-panel`, `progress-panel`, `character-peipei`, and `character-xiaohei`.
- The browser flow must perform a failed Prompt exercise, expose evidence and hint, repair the input, retry, validate, award XP once, and export an artifact bundle.

- [ ] **Step 1: Write a browser test that fails against the Phase 2 shell because the new map/workbench anchors do not exist.**
- [ ] **Step 2: Run the browser test and capture the expected selector failure.**
- [ ] **Step 3: Implement the shell, responsive layout, loading/error/empty/saved/success states, map, characters, workbench, trace and artifact panels.** Use existing asset manifest references and explicit fallback status.
- [ ] **Step 4: Run the browser test, legacy runtime/onboarding tests, typecheck, and production build.**
- [ ] **Step 5: Commit.** Run `git add apps/learner tests/phase3_browser_e2e.js reports/restart-2026-phase3/evidence/browser && git commit -m "feat: build gamified learner workbench"`.

### Task 7: Add three practical project fixtures, tech registry, launchers, and automated novice simulation

**Files:**
- Create: `apps/learner/public/projects/work-brief/`
- Create: `apps/learner/public/projects/python-cleaning/`
- Create: `apps/learner/public/projects/local-agent/`
- Create: `packages/course-schema/src/tech-reference-registry.ts`
- Create: `packages/learning-runtime/src/novice-simulators.ts`
- Create: `tests/phase3_project_fixtures.test.ts`
- Create: `tests/phase3_novice_simulation.test.ts`
- Create: `tools/start.command`
- Create: `tools/start.bat`
- Create: `tools/check-environment.mjs`
- Modify: `reports/restart-2026-phase3/COURSE_COMPLETION_MATRIX.md`
- Create: `reports/restart-2026-phase3/ASSET_RECOVERY_LIST.md`

**Interfaces:**
- Each project fixture includes input data, an intentional failure, a repair path, a validation rule, and an export manifest.
- `TECH_REFERENCE_REGISTRY` records official URL, version, verified date, stable concepts, license, and lifecycle status; external references are not runtime dependencies.
- `simulateLearner(profile, lesson)` uses only visible UI behavior and validators, never internal completion methods; profiles are `ZERO_PROGRAMMING`, `CHATGPT_USER`, and `BEGINNER_PYTHON`.

- [ ] **Step 1: Write failing tests for all three project manifests, intentional error/repair evidence, tech registry fields, and learner simulator boundaries.**
- [ ] **Step 2: Run the tests and confirm absent fixture/registry failures.**
- [ ] **Step 3: Add fictional project data, deterministic workflows, official-reference metadata, launch scripts, asset recovery list, and novice simulations.**
- [ ] **Step 4: Run project, simulation, full Vitest, legacy tests, typecheck, build, and offline checks.**
- [ ] **Step 5: Commit.** Run `git add apps/learner/public/projects packages/course-schema/src/tech-reference-registry.ts packages/learning-runtime/src/novice-simulators.ts tests tools reports/restart-2026-phase3 && git commit -m "feat: add phase3 projects and automated learning checks"`.

### Task 8: Integrate, repair, and produce evidence without overstating status

**Files:**
- Create: `reports/restart-2026-phase3/PHASE3_IMPLEMENTATION_REPORT.md`
- Create: `reports/restart-2026-phase3/DELIVERY_MANIFEST.sha256`
- Create: `reports/restart-2026-phase3/phase3-core-product.zip`
- Modify: `README.md`

- [ ] **Step 1: Run the complete deterministic verification set.** Run `npm run test:phase2`, all `tests/phase3_*.test.ts`, `npm run typecheck:phase2`, `npm run build:learner`, the browser E2E, old runtime/onboarding tests, offline test, Python isolation test, and `git diff --check`.
- [ ] **Step 2: Repair only failures proven by those commands, each with a regression test.** Do not weaken assertions or change acceptance tests to create a pass.
- [ ] **Step 3: Generate the report from command output.** Record `PASS`, `PARTIAL`, `NOT_RUN`, and `NOT_VERIFIED` accurately; separate automated novice simulation from real UAT.
- [ ] **Step 4: Generate the manifest and ZIP without overwriting prior phase reports; verify every listed SHA256.**
- [ ] **Step 5: Review the final diff, branch status, test counts, and commit chain.** Commit only the Phase 3 files and finish with `FINAL_STATUS=COMPLETE` only if every mandatory gate has evidence; otherwise use `PARTIAL`.

## Self-review checklist

- [ ] Every Phase 3 task has a failing-test step, a red command, a minimal implementation step, a green command, and a commit boundary.
- [ ] No task depends on a later interface without defining the exact type or method in its Interfaces section.
- [ ] Course content, Exercise, Agent, Python, storage, UI, project and reporting requirements are each assigned to a task.
- [ ] Simulation/NOT_VERIFIED states remain explicit and are not counted as real execution or UAT.
- [ ] The plan preserves existing 39/74 compatibility and all Phase 2 acceptance evidence.
