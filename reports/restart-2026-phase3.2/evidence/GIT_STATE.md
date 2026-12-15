# Git State Evidence

```ini
BRANCH=restart-2026/phase3.2-product-integration
HEAD=22f1cdadbff87ed795035ff2adea87628dfe1008
PHASE31_BASELINE_HEAD=7ddf58307d5972d3714076ec5321003efd590c16
CHECKPOINT_COMMIT=22f1cdadbff87ed795035ff2adea87628dfe1008
WORKTREE_CLEAN=NO
WORKTREE_STATUS=DIRTY_EXPECTED_UNCOMMITTED
STATUS_PATH_COUNT=61
DIFF_STAT=34 tracked files changed; 539 insertions, 216 deletions (untracked Phase 3.2 files listed below)
BASELINE_BACKUP_SHA256=7eb27047686c3f419bf92806b5c46134d1c0d0d1fa69c89de104a39a811e09be
```

The dirty state is intentional: Phase 3.1 uncommitted work was preserved, then the Phase 3.1 checkpoint commit was created before Phase 3.2 changes. No reset, clean, force push, or main-branch write was used.

Tracked changes are concentrated in the learner shell/entry, course and runtime packages, Python worker, workflow/eval/storage code, tests, README, environment checks and launchers. Generated browser evidence also refreshed the existing Phase 2 and Phase 3 screenshot files.

New Phase 3.2 paths include:

```text
.github/workflows/phase32-ci.yml
.node-version
.nvmrc
apps/learner/src/lesson-renderer.ts
apps/learner/src/phase32-shell.ts
apps/learner/src/phase32-world-map.ts
packages/course-schema/src/phase32-course.ts
packages/course-schema/src/phase32-lessons.ts
packages/course-schema/src/world-registry.ts
packages/exercise-engine/src/phase32-exercise-registry.ts
packages/learning-runtime/src/project-workspace.ts
packages/learning-runtime/src/python-virtual-fs.ts
reports/restart-2026-phase3.2/
tests/phase32_*.js
tests/phase32_*.ts
```

