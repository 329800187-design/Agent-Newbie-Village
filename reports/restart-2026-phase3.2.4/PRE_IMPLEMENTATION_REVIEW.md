# PRE_IMPLEMENTATION_REVIEW

- Reviewed branch: `codex/agent-newbie-village-3-2-4`
- Reviewed HEAD: `6811a296b890208432567b99168fe6e2f97379de`
- User supplied baseline: `6811a296b890208432567b99168fe6e2f97379de`
- Worktree status before implementation: clean tracked tree; package backup is under `reports/restart-2026-phase3.2.4/baseline-backup/`.
- Tracked files: 778; learner/runtime/test/tool files inspected: 255; art files: 241.

## Architecture boundary

1. `apps/learner/src/main.ts -> app-shell.ts -> phase32-shell.ts` is the default renderer path. `phase32-shell.ts` owns the product shell and imports the course, exercise, runtime, onboarding, audio, save/backup and project APIs.
2. `packages/course-schema/src/` is the canonical content/version/migration boundary. The 39 Unit IDs, eight worlds and eight Boss IDs are compatibility data and are not deletion candidates.
3. `packages/learning-runtime/src/` owns IndexedDB persistence, Python/Pyodide, Agent/Workflow runtime, artifact export/import and backup verification. These are core capabilities and remain in the package whitelist.
4. `apps/desktop/main.mjs` and `preload.cjs` are the native boundary. The renderer has no direct filesystem authority; desktop IPC paths are token-gated and atomic.
5. `apps/learner/vite.config.ts` copies the five local Pyodide runtime files into `dist/learner/pyodide/`; those files must stay for offline Python Lab.

## Deletion-risk conclusions

- `apps/learner/src/product-shell.ts`, `vertical-slice.ts`, and `phase31-shell.ts` are historical/legacy entry paths or test targets, so they remain. No static reference evidence justifies deleting them.
- `apps/learner/src/audio-manager.ts`, `phase5-onboarding.ts`, `exercise-renderer.ts`, `phase310-workshop.ts`, `phase32-world-map.ts` and `lesson-renderer.ts` are imported by the default phase32 path or direct regression tests; they remain.
- `apps/desktop/icon.svg` and builder JSONs are source/build assets, not runtime test output. The implementation will tighten the Electron `files` whitelist instead of deleting historical configs.
- `apps/learner/public/fixtures`, `public/projects`, and `public/art/phase4-asset-manifest.json` are offline teaching/runtime inputs, not Playwright/CI output. They remain in the learner bundle.
- No `tests/`, `TestEvidence/`, `.github/`, `reports/`, `node_modules/`, or build cache path will be in the final Electron whitelist.

## Compatibility/data conclusions

- Existing save migration calls in `phase32-shell.ts:278-337` and `packages/learning-runtime/src/save-system.ts` are the authoritative compatibility path; the 3.2.4 release must preserve 3.2.3 reads and stop new writes of deprecated product-version metadata.
- The canonical save record is read and written before lesson/lab/project operations; new 3.2.4 metadata will be additive and migration receipts will remain readable.
- No test user or test progress is created by the product initialization path; all default practice inputs are deterministic teaching fixtures.

## Planned implementation

1. Add one shared warm Design Token CSS module and use it in the default shell, legacy slice and phase3 shell.
2. Add a 3.2.4 migration marker without renaming 39 Units, 8 Bosses, project IDs, or save keys.
3. Tighten Electron package file whitelists and add package-content and field-usage audits.
4. Remove only build/package duplication that is proven unreferenced; do not remove assets or runtime modules in this pass.
5. Build the learner and platform targets, then run unit/runtime/UI/package-content reviews.

## Baseline evidence

- `evidence/baseline-typecheck.log`: typecheck completed with exit 0.
- `evidence/baseline-build-learner.log`: Vite learner build completed with exit 0.
- `evidence/baseline-vitest.log`: 53 files / 240 tests passed.
- `evidence/baseline-desktop-contract.log`: 55 checks passed.
- `evidence/baseline-phase323-ui.log`: 52 checks passed; real beginner UAT was reported NOT_RUN by the test.
- `evidence/baseline-responsive-ui.log`: 6/6 viewports, interaction, overflow all PASS.
