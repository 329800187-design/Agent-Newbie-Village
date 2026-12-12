# Phase 2 foundation and first learning slice

> **Execution note:** Follow the TDD loop for each implementation task. Use the isolated worktree `restart-2026/phase2-foundation`; never modify or reset the main worktree.

**Goal:** Build a reproducible Phase 2 foundation and, only after all gates pass, one browser-runnable learning slice for “工作资料整理与结构化简报”.

**Scope:** environment evidence, historical Source Graph replay, learner scaffold, executable course metadata, minimal learning runtime, deterministic MockProvider, artifact export, prototype persistence, browser evidence, and one small game-shell slice. No production source cutover, save migration, real provider, data collection, release, or main push.

## Task 1 — Establish evidence and project-local environment

1. Capture baseline branch, HEAD, status, diff, tags, and original worktree path without cleaning untracked Phase 1.x reports.
2. Record the Node 20 project-path workaround, Python virtualenv, Pillow, Playwright, browser executable, and dependency versions.
3. Remove the existing ignore rule that hides the npm lockfile and add a reproducible Python lock file using `apply_patch`.
4. Run the original test entrypoint with the verified project-local environment; preserve raw logs and exit codes. Classify legacy failures as environment, test, build, or business failures.

**Evidence:** `reports/restart-2026-phase2/evidence/environment/` and the final report.

## Task 2 — Rebuild and verify the historical Source Graph

1. Inspect the baseline Git object for Alpha2, Round2, Round3, Round4, apply scripts, fixtures, manifests, and build reports.
2. Freeze a documented normalization rule before comparing outputs.
3. Replay the chain in two independent temporary build directories, with no reuse of generated Round4 output as input.
4. Hash raw and normalized historical/replayed artifacts separately; generate a machine-readable evidence JSON and an unexplained-difference list.
5. Run applicable historical regression tests and keep `HISTORICAL_FIDELITY=NOT_VERIFIED` if the historical artifact or comparison cannot be established.

**Evidence:** Source Graph replay scripts/logs/manifests and the final report. This task does not establish the new canonical source.

## Task 3 — Build and verify `learner-scaffold-v0`

1. Write failing scaffold/build smoke checks first.
2. Add the minimal TypeScript/Vite app at `apps/learner/` with a real HTTP start path, health marker, and no React/backend.
3. Add typed build configuration and scripts; install only project-local dependencies and commit the lockfile.
4. Run two clean independent builds and hash the build input and output. Verify the app in a real browser and document why `file://` is not the supported module-loading path.

**Gate:** `SCAFFOLD_BUILD_RESULT=PASS` and two identical output hashes before the vertical slice begins. Scaffold hashes are independent from historical Round4 hashes.

## Task 4 — Add executable course contracts

1. Write failing registry/mapping/DAG checks for 39 Units, 74 Legacy IDs, four `NEW_UNIT` sources, valid policies, no self-dependencies/cycles, and optional units not blocking the main path.
2. Add a typed registry and mapping metadata under `packages/course-schema/`; keep content status `SPEC_ONLY` unless implemented and tested.
3. Add version and canonical-content hashing fields and a validator that reports structured failures.
4. Run the checks and expose the machine-readable registry for the learner app.

**Gate:** Course contract checks pass without modifying historical course data.

## Task 5 — Add the minimal learning runtime and hash contract

1. Write failing unit tests for Attempt/Evidence/Diagnosis/Hint/Repair/Retry/Validator/Artifact/Completion/Progress transitions, idempotent completion, failed-save behavior, and failure evidence retention.
2. Implement authoritative state transitions in `packages/learning-runtime/`; keep UI as a caller of runtime APIs rather than a state mutator.
3. Implement canonical JSON and SHA-256 layers: `requestHash`, `semanticOutputHash`, `artifactContentHash`, `artifactFileHash`, `bundleHash`, and independent `runId`.
4. Implement a deterministic MockProvider that uses the structured prompt fields and fixture/provider version; missing schema returns `OUTPUT_SCHEMA_MISSING`.
5. Test changed constraints/output schema produce expected semantic changes, run IDs do not affect semantic hashes, artifact tampering is detected, and manifest self-hash recursion is avoided.

**Gate:** Runtime and hash-contract tests pass before P1-001.

## Task 6 — Implement the first vertical slice

1. Write failing browser/runtime tests for the actual fields `goal`, `sources`, `output_schema`, `constraints`, and `format`, embedded prerequisite microteaching, one injected missing-schema failure, user editing, retry, validation, export, restart persistence, and idempotent submit.
2. Build the task UI and simplified map shell around the runtime. Keep game state separate from course/attempt state; use text guidance for 培培 and 小黑 only.
3. Export `prompt.md`, `work_brief.md`, `execution_trace.json`, and `artifact-manifest.json`, including failed run, repair, retry, validator evidence, and hashes.
4. Run the flow in a real browser with offline/local HTTP behavior and capture logs/screenshots. Do not claim real-user UAT or the 60-minute target until a human study occurs.

**Gate:** Only begin after Tasks 1, 3, 4, and 5 pass. Stop after the prototype is ready for owner experience.

## Task 7 — Asset evidence and integration

1. Investigate only project-owned history/releases in an isolated directory with path/size checks; never overwrite existing assets or execute release binaries/scripts.
2. Classify existing assets and missing historical references; do not generate new art.
3. Run all new tests, applicable legacy tests, two scaffold builds, browser smoke/E2E, and manifest/hash verification.
4. Produce one main report plus raw evidence attachments, a prototype usage note, a sample export package, and a cleanly reviewable Git commit chain.

## Final self-review

- Verify all requested prohibitions remain true: no production migration, source cutover, real provider, data collection, formal release, main push, or bulk art generation.
- Report `PASS`, `FAIL`, `PARTIAL`, `NOT_RUN`, and `BLOCKED_BY_ENV` only with evidence.
- Preserve existing user/agent changes and do not run `git clean`, `reset --hard`, force push, or broad deletion.
