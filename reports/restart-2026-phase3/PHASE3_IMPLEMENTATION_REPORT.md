# Agent 新手村 Phase 3 实施报告

```ini
TASK=Agent Newbie Village Phase 3
MODE=CONTINUOUS_IMPLEMENTATION
BASELINE_HEAD=c2526b2
CODE_FINAL_HEAD=08bb679
DEVELOPMENT_BRANCH=restart-2026/phase3-core-product
WORKTREE_STATUS=clean before delivery packaging
FINAL_STATUS=PARTIAL
READY_FOR_FINAL_OWNER_REVIEW=YES
```

## 1. 结论

本轮完成了一个可运行、可保存、可验证的游戏化学习垂直切片，并完成 Agent Lab、Workflow/Eval 运行时、Python 受限 Trace Simulation、IndexedDB 原型存档、三个离线项目夹具、启动脚本和自动化浏览器回归。

最终状态是 `PARTIAL`，不是完整 Phase 3 产品完成：39 个 Unit 中只有首个三单元切片达到 `TEST_VERIFIED`，其余 36 个 Unit 保持 `SPEC_ONLY`；MCP/Skill 教学实验室和完整视觉 Workflow Builder 尚未实现；真实 Pyodide 执行仍未验证。这些状态在课程矩阵中明确标记，没有用页面或测试数量冒充能力完成。

## 2. 最终状态字段

```text
COURSE_ENGINE=IMPLEMENTED: schema, registry, validation, 39-Unit matrix, 10 authored lessons
LESSON_ENGINE=PARTIAL: 10 authored work-brief lessons; 3 executable slice lessons
EXERCISE_ENGINE=TEST_VERIFIED: generic contracts plus Prompt Builder validator/evidence/hint/retry
PYTHON_RUNTIME=TRACE_SIMULATION_IMPLEMENTED; PYODIDE_EXECUTION=NOT_VERIFIED
AGENT_LAB=TEST_VERIFIED: deterministic local tools, permissions, approval, trace, retry/stop
WORKFLOW_BUILDER=PARTIAL: runtime and workflow/eval execution verified; visual editor not implemented
MCP_LAB=NOT_IMPLEMENTED
EVAL_ENGINE=TEST_VERIFIED: final output and trajectory checks
WORLD_MAP=TEST_VERIFIED: data-driven three-Unit slice with authoritative ProgressStore states
CHARACTER_GUIDE=TEST_VERIFIED: asset manifest load and explicit missing-asset fallback
GAMIFICATION=TEST_VERIFIED: XP, achievements, completion idempotency for slice
PROGRESS_STORE=TEST_VERIFIED
ARTIFACT_SYSTEM=TEST_VERIFIED
SAVE_RECOVERY=TEST_VERIFIED: IndexedDB prototype only
COURSE_REGISTRY=39
LEGACY_MAPPING=74 (preserved from Phase 1.5 baseline)
CORE_UNIT_PLAYABLE=3/30 TEST_VERIFIED; 27/30 SPEC_ONLY
OPTIONAL_UNIT_PLAYABLE=0/3; SPEC_ONLY
ADVANCED_UNIT_PLAYABLE=0/6; SPEC_ONLY
SPEC_ONLY_UNIT_COUNT=36
PROJECT_A=TEST_VERIFIED in browser slice: work-brief
PROJECT_B=FIXTURE_ONLY / NOT_VERIFIED: python-cleaning
PROJECT_C=FIXTURE_ONLY / NOT_VERIFIED: local-agent
TECH_REFERENCE_REGISTRY=IMPLEMENTED metadata-only registry
ASSET_RECOVERY=READ_ONLY_EVIDENCE; ONLINE_RELEASE_DOWNLOAD=NOT_RUN
MAC_LAUNCHER=IMPLEMENTED and shell-syntax checked
WINDOWS_LAUNCHER=IMPLEMENTED; Windows execution not run on macOS
AUTOMATED_TEST=PASS
BROWSER_E2E=PASS: Phase 3 33/33; legacy Phase 2 17/17
NOVICE_SIMULATION=TEST_VERIFIED for generic visible lesson; project-specific simulation=NOT_VERIFIED
OFFLINE_TEST=PASS: READY_OFFLINE with Node 20.20.2, NETWORK_ACCESS=NOT_USED
SECURITY_TEST=PASS for deterministic tool/Python policy boundaries; real Pyodide Worker isolation=NOT_VERIFIED
REAL_PROVIDER_USED=NO
REAL_USER_UAT=NOT_RUN
MARKET_VALIDATION=NOT_RUN
MAIN_PUSHED=NO
FORMAL_RELEASE=NO
```

## 3. 已实现的真实链路

### 3.1 教学与练习

- 课程内容由统一 Schema、Lesson Registry 和质量验证器驱动。
- Prompt Builder 练习真实构造请求，MockProvider 根据 `goal`、资料、输出结构、约束和格式生成确定性结果；缺少 `output_schema` 会产生 `OUTPUT_SCHEMA_MISSING`，不直接通过。
- Exercise Engine 提供输入/输出 Schema、状态、Evidence、Hint、Retry 和 Completion Rule。
- 浏览器闭环为：失败注入 → Evidence/Diagnosis → Hint → 修复 → Retry → Validator → Progress Event → XP → Artifact Bundle。

### 3.2 Agent、Workflow 与 Eval

- 本地 `read_fixture`、`search_fixture`、`extract_fields`、`calculate`、`validate_json`、`write_artifact` 工具实际执行。
- 写入工具需要明确审批；Trace 保留模型决策、工具调用、结果、错误、重试和停止状态。
- Workflow Runtime 支持节点、条件、循环、审批、多门禁继续和最大步数。
- Eval Engine 同时检查最终输出和可观察的工具调用轨迹，不记录隐藏思维链。

### 3.3 Python 边界

- 默认模式是明确标识的 `TRACE_SIMULATION`，覆盖输入、赋值、算术、输出、策略拒绝和超时示例。
- 显式请求 `PYODIDE` 但未提供本地 Worker/Bundle 时，返回 `PYODIDE_RUNTIME_NOT_BUNDLED` 和 `PYODIDE_NOT_VERIFIED`，不伪装成 Python 执行。
- Worker 消息边界、并发替换、超时终止、主机文件/网络/未知包策略均有测试。
- Pyodide 官方资料：[Web Worker 使用说明](https://pyodide.org/en/stable/usage/webworker.html)、[下载与部署说明](https://pyodide.org/en/stable/usage/downloading-and-deploying.html)。本轮未新增 Pyodide 依赖或下载运行时。

### 3.4 存档和作品

- IndexedDB Repository 与内存适配器均可用，事务完成后才向调用方报告成功。
- 进度由事件投影计算；重复事件不会重复发放 XP，地图点击不能直接解锁课程。
- Phase 2 localStorage 只迁移指定 prototype key 到新 Prototype 容器，保留源键，不触碰正式存档 Schema。
- 作品、记忆、备份导入/导出、哈希完整性和失败回滚均有测试。

## 4. 自动化验证证据

| 验证项 | 结果 |
| --- | --- |
| `npm exec -- vitest run tests/phase3_*.test.ts --config vitest.config.ts` | 11 files / 89 tests PASS |
| `npm run test:phase2` | 13 files / 97 tests PASS |
| `npm run typecheck:phase2` | PASS |
| `npm run build:learner` | PASS，Vite 33 modules |
| `node tests/phase2_browser_e2e.js` | 17/17 PASS，旧 Phase 2 兼容入口 |
| `node tests/phase3_browser_e2e.js` | 33/33 PASS，无 pageerror、console error、failed request |
| `npm run test:runtime` | 19/19 PASS |
| `npm run test:onboarding` | 36/36 PASS |
| `node tools/check-environment.mjs --json` | `READY_OFFLINE`，Node v20.20.2，`NETWORK_ACCESS=NOT_USED` |
| `bash -n tools/start.command` | PASS |
| `git diff --check` | PASS |

Phase 3 浏览器证据位于 `reports/restart-2026-phase3/evidence/browser/learner-workbench-success.png`。课程和项目状态见 `COURSE_COMPLETION_MATRIX.md`；Python、存储迁移和素材边界证据在 `evidence/`。

## 5. 课程质量指标

这些指标是工程/内容覆盖指标，不是真实用户群体统计：

```text
CORE_UNIT_IMPLEMENTATION_RATE=3/30=10.0% (TEST_VERIFIED status)
CORE_UNIT_VALIDATION_RATE=3/30=10.0% (validator-backed slice)
PRACTICE_COMPLETION_RATE=N/A (REAL_USER_UAT=NOT_RUN)
ERROR_REPAIR_PASS_RATE=AUTOMATED_PASS for Prompt slice; no user-cohort rate
ARTIFACT_EXPORT_RATE=AUTOMATED_PASS for Prompt slice; no user-cohort rate
STORAGE_RECOVERY_RATE=AUTOMATED_PASS for prototype storage scenarios
BLOCKED_UNIT_COUNT=36 SPEC_ONLY
BROKEN_PREREQUISITE_COUNT=0 in the 39-Unit registry checks
```

## 6. 安全和范围边界

- 未使用真实 Provider、API Key、网络 MCP、真实用户数据或外部发送。
- 未执行真实文件删除、线上 Release 下载、正式 Release 创建、main 推送或 force push。
- 未覆盖历史正式存档 Schema，未覆盖已有正式素材；角色素材只通过现有 Manifest 读取并在不可用时回退。
- `TRACE_SIMULATION` 不计为真实 Python 执行；通用 novice simulator 不计为真实用户 UAT；三个项目 manifest 的专项模拟仍为 `NOT_VERIFIED`。

## 7. 后续必须完成的工作

1. 在批准本地离线 Bundle、Worker 隔离和资源体积后，验证真实 Pyodide 执行。
2. 为剩余 27 个 CORE_MAINLINE Unit 建立真实可练习、可验证的交互，再扩展 OPTIONAL/ADVANCED。
3. 实现 MCP/Skill 教学实验室和可视化 Workflow Builder，并接入统一课程状态。
4. 为 Python 清洗和本地 Agent 项目增加真正的运行适配器；在此之前保持项目专项模拟为 `NOT_VERIFIED`。
5. 由产品负责人确认是否进入正式 Release 门禁；本报告不自行批准发布。

## 8. AGENTS 执行报告

```text
TASK=Agent Newbie Village Phase 3
MODE=CONTINUOUS_IMPLEMENTATION
STATUS=PARTIAL
BASELINE_HEAD=c2526b2
FINAL_HEAD=08bb679 (code/evidence implementation head; delivery packaging follows)
WORKTREE_CLEAN=YES before Task 8 delivery files
ROOT_CAUSE=Phase 3 scope contains a verified first vertical slice plus shared engines; full 39-Unit product was not implemented in this bounded sprint
IMPLEMENTED=course/exercise contracts, deterministic Agent/Workflow/Eval, trace-only Python boundary, IndexedDB/progress/artifact, gamified slice, project fixtures, registry, launchers, automated checks
CHANGED_FILES=see DELIVERY_MANIFEST.sha256
TEST_RESULT=PASS; see section 4
BUILD_RESULT=PASS
REAL_UAT_RESULT=NOT_RUN by task policy
GITHUB_RESEARCH=Pyodide official documentation consulted; no new external package or repository reused
OPEN_SOURCE_REUSED=existing TypeScript/Vite/Vitest/playwright-core stack only
REMAINING_ISSUES=36 SPEC_ONLY Units; MCP/Skill lab; visual Workflow Builder; real Pyodide execution; project-specific novice simulation
BLOCKERS=product/engineering scope approval for the remaining Phase 3 work, not a failed automated gate
NEXT_ACTION=owner review of partial Phase 3 candidate and approval of next implementation batch
SAFE_TO_PROCEED=YES for local prototype iteration; NO for formal production release
```

【本轮工程学习】

知识点：证据覆盖范围必须和产品声明范围一致。测试通过只能证明测试实际执行过的行为；通用 novice simulator 不能证明三个项目都跑过，Trace Simulation 不能证明真实 Python 沙箱，三个可玩的 Unit 不能证明 39 个 Unit 全部完成。当前报告因此把“可运行的第一条真实闭环”和“尚未实现的课程覆盖”分开记录。底层上，这是把实现状态、验证状态、用户验收状态拆成不同维度，避免一个绿色数字把未知状态掩盖掉。以后看工程报告时，可以先问：这个 PASS 覆盖了哪个对象、哪条路径、哪种环境，是否存在从局部证据外推到整体产品的跳跃？
