# Agent 新手村 Phase 2 实施报告

## 1. Execution report

```ini
TASK=Agent Newbie Village Phase 2
MODE=IMPLEMENTATION
BASELINE=Phase 1.5.3
BASELINE_HEAD=9bd24db68b761f7166340573254551c14d2635b3
BASELINE_BRANCH=main
ACTUAL_MAIN_HEAD=9bd24db68b761f7166340573254551c14d2635b3
DEVELOPMENT_BRANCH=restart-2026/phase2-foundation
DEVELOPMENT_WORKTREE=/Users/mac/Documents/ChatGPT/软件/.worktrees/phase2-foundation
CODE_FINAL_HEAD=4192b73
WORKTREE_STATUS=CLEAN_AFTER_DELIVERY_COMMIT
READ_ONLY_MAIN_CHECK=PASS
ORIGINAL_MAIN_TRACKED_DIFF=EMPTY
ORIGINAL_MAIN_UNTRACKED=Phase 1.x reports only
```

The main worktree was not reset, cleaned, rebased, pushed, or overwritten. The existing Phase 1, Phase 1.5, Phase 1.5.1, Phase 1.5.2, and Phase 1.5.3 reports remain in the main worktree as untracked delivery material. All Phase 2 code was developed in the isolated worktree and branch above.

### Root cause / implementation summary

The first engineering blocker was an unusable default Homebrew Node 26 runtime: it looked for `libllhttp.9.4.dylib` while the active Homebrew link exposed a different llhttp version. The project already had a working Node 20 installation and CI precedent, so the repair is project-local: commands use Node 20.20.2 through the project PATH; no global dylib link or Node removal was performed.

The repository’s existing product was a deterministic static Round4 application. Phase 2 therefore adds a separate TypeScript/Vite learner application and typed packages rather than rewriting the legacy HTML. The new runtime keeps authoritative learning state outside the UI and records failed runs before allowing a repair/retry.

### Implemented

- Replayed the historical Alpha2 → Round2 → Round3 → Round4 Source Graph twice in independent temporary directories.
- Added a reproducible Node/Python/Playwright environment record and lockfiles.
- Added a minimal `learner-scaffold-v0` commit boundary, then added the first vertical slice in a later commit.
- Added an executable 39-Unit / 74-Legacy-ID course contract with six completion-policy enum values, explicit split targets, prerequisite validation, cycle detection, and `NEW_UNIT` source markers.
- Added the minimal Attempt/Evidence/Diagnosis/Repair/Retry/Validator/Artifact/Completion/Progress runtime.
- Added deterministic request, semantic output, artifact content, artifact file, and bundle hash layers. `runId`, timestamps, and the internal `artifactHash` field are excluded from canonical semantic views; the manifest is excluded from its own bundle hash to avoid self-reference.
- Added a real browser-runnable learning slice with the seven embedded prerequisite microteach exposures, four fixed fictional fixtures, one `OUTPUT_SCHEMA_MISSING` failure, user-editable repair, retry, export, persistence, and game-shell progress.
- Inspected local asset evidence read-only; no Release ZIP was downloaded online and no existing asset was replaced.

### Changed files

Implementation is grouped in these committed areas:

- `apps/learner/` — TypeScript/Vite scaffold, local fixtures, and vertical slice UI.
- `packages/course-schema/` — Unit registry, legacy mapping, policy enum, and DAG validator.
- `packages/learning-runtime/` — Prompt Builder, MockProvider, runtime state machine, storage boundary, canonical hashes, and artifact export.
- `tests/phase2_course_schema.test.ts`, `tests/phase2_runtime.test.ts`, `tests/phase2_browser_e2e.js` — contract, runtime, and browser evidence.
- `tools/phase2/` — Source Graph replay, scaffold build evidence, and asset classification tools.
- `reports/restart-2026-phase2/` — this report and machine evidence attachments.

### Verification results

```ini
ENVIRONMENT_READY=PASS
NODE_RUNTIME_VERIFIED=PASS node=v20.20.2 arch=arm64
PYTHON_RUNTIME_VERIFIED=PASS python=3.14.6 Pillow=13.0.0
BROWSER_RUNTIME_VERIFIED=PASS Playwright=1.61.1 Chromium launch health=1
DEPENDENCY_AUDIT=PASS vulnerabilities=0

REPRODUCIBILITY=PASS
HISTORICAL_FIDELITY=PASS
LEGACY_FULL_REGRESSION=PASS 60/60 steps, exit=0

COURSE_SCHEMA=PASS 39 units, SPEC_ONLY unless implemented/tested
LEGACY_MAPPING=PASS 74 IDs
POLICY_ENUM=PASS 6 values
LEARNING_RUNTIME=PASS 8 Vitest tests
ARTIFACT_CONTRACT=PASS hash and export assertions

SCAFFOLD_BUILD=PASS minimal learner-scaffold-v0
SCAFFOLD_REPRODUCIBILITY=PASS
FIRST_VERTICAL_SLICE=PASS engineering prototype
MOCK_PROVIDER_REAL_EXECUTION=PASS structured fixture request, no API key
FAILURE_REPAIR_RETRY=PASS browser verified
ARTIFACT_EXPORT=PASS prompt.md, work_brief.md, execution_trace.json, artifact-manifest.json
RESTART_PERSISTENCE=PASS browser reload verified
BROWSER_E2E=PASS 17/17
LOCAL_HTTP_RUNTIME=PASS
FILE_PROTOCOL_RUNTIME=NOT_SUPPORTED_BY_BROWSER_AND_DOCUMENTED
OFFLINE_EXTERNAL_NETWORK=PASS no external requests in browser evidence

ASSET_RECOVERY=PARTIAL read-only evidence only
REAL_USER_UAT=NOT_RUN
MARKET_VALIDATION=NOT_RUN
REAL_PROVIDER_USED=NO
PRODUCTION_SAVE_CHANGED=NO
DATA_COLLECTION=NO
CANONICAL_SOURCE=NOT_ESTABLISHED
SOURCE_CUTOVER=NO
MAIN_PUSHED=NO
FORMAL_RELEASE_CREATED=NO
ONLINE_RELEASE_DOWNLOADED=NO
BULK_ASSET_GENERATION=NO
SAVE_SCHEMA_CHANGED=NO
```

Commands used for the final implementation checks:

```bash
PATH=/opt/homebrew/opt/node@20/bin:$PATH npm run typecheck:phase2
PATH=/opt/homebrew/opt/node@20/bin:$PATH npm run test:phase2
PATH=/opt/homebrew/opt/node@20/bin:$PATH npm run build:learner
PATH=/opt/homebrew/opt/node@20/bin:$PATH node tests/phase2_browser_e2e.js
PATH=/opt/homebrew/opt/node@20/bin:$PATH python3 tests/run_all_tests.py --log-name phase2-final-legacy-regression.log
```

### Source Graph evidence

`evidence/source-graph/replay.json` records the two independent replay directories, raw and normalized hashes, the frozen normalization rule, command tails, and the difference list.

```ini
HISTORICAL_ROUND4_RAW_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
HISTORICAL_ROUND4_NORMALIZED_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
REPLAY_1_RAW_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
REPLAY_2_RAW_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
REPLAY_1_NORMALIZED_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
REPLAY_2_NORMALIZED_SHA256=6d9545643b506dd1a93863ff3eb2b139e802fa6fbb6b886cfd8f0bb1d7b57f5e
NORMALIZATION_RULE=UTF-8; optional BOM removal; CRLF/CR to LF; no semantic removal
REPRODUCIBILITY=PASS
HISTORICAL_FIDELITY=PASS
REPLAY_RESULT=PASS
```

### Scaffold gate evidence

P0-006A was evaluated against the minimal scaffold commit `cba4db9`, before the vertical slice commit `4192b73`. The scaffold does not import the course registry, runtime, or business fixture files. The exact machine evidence is in `evidence/scaffold/minimal-scaffold-build.json`.

```ini
SCAFFOLD_BUILD_INPUT_HASH=fdd04544003dafbd6be57db84ed27720885f539e1e1e882dc45cab9a8d25a51f
SCAFFOLD_BUILD_1_SHA256=076e05e19886e1094420832c14b69cb2eb7bdbf9b59632b3a4f0834320462bac
SCAFFOLD_BUILD_2_SHA256=076e05e19886e1094420832c14b69cb2eb7bdbf9b59632b3a4f0834320462bac
SCAFFOLD_ENVIRONMENT_FINGERPRINT=Node20.20.2/npm10.8.2/Vite7.3.7/darwin-arm64
SCAFFOLD_BUILD_RESULT=PASS
```

### Asset evidence

`evidence/assets/classification.json` inspected the 172 tracked `assets/**/*.png` files by actual PNG decoding, dimensions, SHA256, manifest status, and local history:

- 108 `placeholder` files, all manifest-marked placeholders; recommended next state is `recreate_after_approval`.
- 64 `low_res_preview` files, all manifest-marked `final` but physically 8×8; they are not silently treated as recovered originals.
- 0 `invalid_or_corrupt`, 0 `recovered_original`, and 0 historically referenced missing paths after excluding test sentinel strings.
- Every inspected tracked asset is 8×8. The local skeleton ZIP was listed read-only; no online Release ZIP was downloaded, no binary was executed, and no asset was overwritten.

### Delivery attachments

- `evidence/environment/legacy-final-regression.log` — original 60-step regression.
- `evidence/environment/runtime-verification.txt` — runtime, browser, dependency audit evidence.
- `evidence/source-graph/replay.json` — Source Graph evidence.
- `evidence/scaffold/minimal-scaffold-build.json` — P0-006A two-build evidence.
- `evidence/browser/vertical-slice-e2e.log` — 17/17 browser checks.
- `evidence/browser/vertical-slice-final.png` — final browser screenshot.
- `evidence/browser/file-protocol-check.log` — why `file://` is not the supported launch path.
- `evidence/assets/classification.json` — read-only asset classification.
- `evidence/sample-export/` — four-file sample learning artifact package.
- `learner-prototype-v0.zip` — local prototype build package, not a formal Release.
- `DELIVERY_MANIFEST.sha256` — SHA256 manifest excluding itself.

### Restrictions check

```ini
BUSINESS_CODE_CHANGED=NO
COURSE_DATA_CHANGED=NO
ASSETS_CHANGED=NO
BUILD_SCRIPT_CHANGED=NO
DEPENDENCIES_CHANGED=YES_PROJECT_LOCAL_LOCKED
SAVE_SCHEMA_CHANGED=NO
MAIN_PUSHED=NO
RELEASE_CREATED=NO
PHASE2_IMPLEMENTATION=STAGE1_AND_CONDITIONAL_STAGE2_PROTOTYPE_ONLY
```

`BUSINESS_CODE_CHANGED=NO` means the legacy Round4 business HTML and transaction modules were not modified. New Phase 2 prototype code is intentionally present under `apps/learner/` and `packages/`; the old course data and asset files were not edited.

## 2. Owner stop point

```ini
FINAL_STATUS=PARTIAL
READY_FOR_OWNER_UAT=YES
NEXT_ACTION=产品负责人体验首个教学原型并记录实际耗时、卡点和是否继续 Phase 2
```

This implementation stops at the requested owner-experience point. It does not approve production source cutover, formal release, save migration, real-user data collection, real Provider access, or full 39-Unit content development.

## 3. Engineering learning

The core engineering idea in this phase is a gate-separated source of truth. A reproducible build answers “can this input produce the same output twice?”; historical fidelity answers the different question “is that output the same as the archived Round4 artifact?”; a new scaffold build answers neither historical question. Keeping those hashes and gates separate prevents a convenient but false pass caused by comparing unrelated artifacts. The same boundary appears in the learner runtime: the UI requests a transition, while the runtime owns validation, evidence, persistence, and reward idempotency. A useful exercise is to change only `constraints` in the Prompt Builder and inspect which hash changes; `requestHash` and `semanticOutputHash` should change, while changing only `runId` should not.
