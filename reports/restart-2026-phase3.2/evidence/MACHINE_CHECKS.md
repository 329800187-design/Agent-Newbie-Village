# Machine Checks

Source command:

```sh
npx vitest run tests/phase32_machine_checks.test.ts --reporter=verbose
```

The test emits a `PHASE32_MACHINE_CHECKS` JSON object and asserts every value below. The emitted JSON includes all 74 legacy rows and each target's prerequisite list, migration type, target and completion policy.

```ini
TOTAL_UNIT=39
WORLD_COUNT=8
MANIFEST_UNIT_COUNT=39
PLAYABLE_AND_VALIDATED=36
OPTIONAL_UNIT=m2_c_elective,m5_mcp,m5_multi_agent_elective
DAG=ACYCLIC
BROKEN_PREREQUISITES=0
ELECTIVE_BLOCKERS=0
LESSON_TOTAL=39
PLAYABLE_LESSONS=36
UNIQUE_OPERATIONS=39
EXERCISE_TOTAL=39
UNIQUE_EXERCISE_TYPES=23
UNIT_IDS_WITH_VALIDATORS=39
LEGACY_TOTAL=74
TARGET_IDS_EXIST=PASS
TARGET_PREREQUISITES_EXIST=PASS
TARGET_SELF_PREREQUISITES=0
```

The checks are executable evidence rather than a manually curated count: they import the same registry and manifest used by the product, iterate all rows, and fail the test on a missing target, broken prerequisite, optional blocker, duplicate operation or missing validator.

