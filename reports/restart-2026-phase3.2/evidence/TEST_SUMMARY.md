# Automated Test Summary

All commands were run in the Phase 3.2 worktree on Node `v26.5.0` / npm `11.17.0`.

```text
npm run test:phase2
33 test files passed / 164 tests passed

npm run build:learner
Vite build PASS; 382 modules transformed; dist/learner emitted

npx tsc -p tsconfig.phase2.json --noEmit
PASS

npx vitest run tests/phase32_machine_checks.test.ts --reporter=verbose
1 test file / 1 test passed
COURSE=39; WORLD=8; PLAYABLE_AND_VALIDATED=36; OPTIONAL=3
LESSON=39; UNIQUE_OPERATIONS=39; EXERCISE_TYPES=23; VALIDATORS=39; LEGACY=74
DAG=ACYCLIC; BROKEN_PREREQUISITES=0; ELECTIVE_BLOCKERS=0

node tests/phase32_browser_e2e.js
21 pass / 0 fail

node tests/phase32_novice_flows.js
6 pass / 0 fail; AUTOMATED_LEARNER_FLOW=true; REAL_USER_UAT=NOT_RUN

npm run test:browser
test_runtime_assets=19 pass / 0 fail
test_onboarding=36 pass / 0 fail

node tests/phase2_browser_e2e.js
17 pass / 0 fail

node tests/phase3_browser_e2e.js
33 pass / 0 fail

node tests/phase31_browser_e2e.js
21 pass / 0 fail

node tools/check-environment.mjs --mode=dev --json
READY_OFFLINE

node tools/check-environment.mjs --mode=prebuilt --json
READY_OFFLINE

AGENT_VILLAGE_NODE_VERSION=v20.19.0 node tools/check-environment.mjs --mode=prebuilt --json
expected rejection; exit=1

node tools/serve-dist.mjs --host 127.0.0.1 --port 4189 + curl /
HTTP and index smoke PASS
```

Vite emitted non-fatal dependency warnings about comments in Zod and browser externalization of Node-only Pyodide adapter modules. The browser bundle uses the Worker entry; no browser page error, console error, or failed request occurred in the Phase 3.2 E2E.

