# Browser Evidence

The default Phase 3.2 E2E opens `/` without a product-selection query. It covers the visible world map, 39 map nodes, characters, four-stage lesson UI, typed failure/repair/mastery, Python virtual files, Agent approval, Workflow durable checkpoint/resume, Skill, MCP, Context, Memory, Harness refresh/resume, Evals, and all three editable projects through fail → repair → validate → export → reimport.

```ini
PHASE32_DEFAULT_ROOT=PASS
WORLD_COUNT=8
MAP_NODE_COUNT=39
LESSON_STAGES=4
MASTERED_AFTER_INDEPENDENT_CHALLENGE=PASS
LABS=PYTHON,AGENT,WORKFLOW,SKILL,MCP,CONTEXT,MEMORY,HARNESS,EVALS
PROJECTS=3
PROJECT_EXPORT_REIMPORT=PASS
PAGE_ERRORS=0
CONSOLE_ERRORS=0
FAILED_REQUESTS=0
AUTOMATED_LEARNER_PROFILES=NOVICE_A,NOVICE_B,NOVICE_C
REAL_USER_UAT=NOT_RUN
```

