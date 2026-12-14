# Agent 新手村 Phase 3.1 实施报告

```ini
TASK=Agent Newbie Village Phase 3.1
MODE=CONTINUOUS_IMPLEMENTATION
BASELINE_BRANCH=restart-2026/phase3-core-product
BASELINE_HEAD=fec6779e505b2d10a5b3242824a8be92a5f747df
BRANCH=restart-2026/phase3.1-core-completion
CODE_HEAD=7ddf58307d5972d3714076ec5321003efd590c16
WORKTREE_STATUS=DIRTY_UNCOMMITTED_IMPLEMENTATION_AND_DELIVERY_FILES
FINAL_STATUS=PARTIAL
READY_FOR_FINAL_OWNER_REVIEW=YES
```

## 1. 结论

本轮完成了 Phase 3.1 的核心工程闭环：39 个课程 Unit 可由数据驱动，30 个核心 Unit 均有独立 Exercise、失败证据、修复重试、Validator 和 Artifact；Python Lab 使用本地 Pyodide/Web Worker，14 个正向实验和 Python 综合项目均通过真实 Python 执行；Agent、Workflow、Skill、MCP、Memory、Harness、Evals、IndexedDB、成长系统和三项综合项目已经接入统一学习工作台。

最终状态保留为 `PARTIAL`，原因是当前机器实际 Node 版本为 `v26.5.0`，而项目启动门禁要求 `>=20.19.0 <21`；Windows 启动脚本尚未在 Windows 主机执行；原始 Release 素材恢复仍为 `NOT_RUN`；真实用户 UAT 仍未进行。这些是环境/审批状态，不是用测试数量掩盖的实现缺口。

## 2. 最终状态

```text
COURSE_ENGINE=PASS: 39 Unit registry, prerequisite validation, 30 core exercise definitions
LESSON_ENGINE=PASS: 30 distinct core lessons plus legacy Phase 3 registry preserved
EXERCISE_ENGINE=PASS: observable failure, evidence, retry, validator, artifact for every core Unit
TOTAL_UNIT=39
CORE_UNIT_TARGET=30
CORE_UNIT_PLAYABLE=30/30
CORE_UNIT_VALIDATED=30/30 automated validator-backed
OPTIONAL_ADVANCED=9 CONTENT_READY and non-blocking
LEGACY_MAPPING=74 preserved from prior baseline
PREREQUISITE_DAG=ACYCLIC; BROKEN_PREREQUISITE=0

PYODIDE_RUNTIME=PASS: pinned local npm runtime 314.0.8
PYTHON_WORKER=PASS: browser Worker and Node verification adapter
PYTHON_EXERCISES=14/14 real Pyodide positive fixtures
PYTHON_SECURITY=PASS: host file, network, package-install, input/output and timeout boundaries

AGENT_BUILDER=PASS
AGENT_RUNTIME=PASS
TOOL_REGISTRY=PASS
TRACE_INSPECTOR=PASS
PERMISSION_GATE=PASS
CHECKPOINT_RESUME=PASS
WORKFLOW_EDITOR=PASS
WORKFLOW_RUNTIME=PASS
WORKFLOW_TEMPLATES=6
SKILL_EDITOR=PASS
SKILL_VALIDATOR=PASS
SKILL_EXPORT=PASS
MCP_CLIENT=PASS
MCP_SERVER=PASS
MCP_PROTOCOL=PASS using official SDK and in-memory transport
MCP_TRACE=PASS
MEMORY=PASS
HARNESS=PASS
EVAL_ENGINE=PASS
TRAJECTORY_EVALUATION=PASS

PROJECT_A=PASS: work brief failure/repair/export
PROJECT_B=PASS: real Pyodide CSV cleaning/export
PROJECT_C=PASS: approval pause/resume/eval/export
INDEXEDDB=PASS
SAVE_MIGRATION=PASS
BACKUP_RESTORE=PASS
ARTIFACT_SYSTEM=PASS
WORLD_MAP=PASS: 30 core nodes from curriculum data
GAMIFICATION=PASS: event-driven XP and idempotent completion
CHARACTER_GUIDANCE=PASS with manifest fallback

ASSET_RECOVERY=NOT_RUN; ONLINE_RELEASE_DOWNLOADED=NO
ASSET_RECREATION_REQUIRED=UNRESOLVED_AND_REQUIRES_APPROVAL
MAC_LAUNCHER=IMPLEMENTED; shell syntax PASS; Node gate blocks current Node 26
WINDOWS_LAUNCHER=IMPLEMENTED; Windows execution NOT_RUN
OFFLINE_STARTUP=PASS for prebuilt static server; environment gate PARTIAL on this host

UNIT_TEST=PASS: 22 files / 131 tests
INTEGRATION_TEST=PASS: project runtime, storage, registries and labs
BROWSER_E2E=PASS: Phase 3.1 12/12; Phase 2 17/17; Phase 3 33/33; legacy assets 19/19; onboarding 36/36
NOVICE_SIMULATION=PASS: visible UI script, no internal validator access
SECURITY_TEST=PASS for local policy and approval boundaries
BUILD_TEST=PASS: Vite transformed 374 modules

REAL_PROVIDER_USED=NO
PAID_API_USED=NO
REAL_USER_UAT=NOT_RUN
MARKET_VALIDATION=NOT_RUN
MAIN_PUSHED=NO
FORMAL_RELEASE=NO
```

## 3. 实施内容

### 3.1 课程、练习和状态

- 新增 Phase 3.1 课程状态矩阵和 30 个核心 Unit 的可执行练习定义。
- 每个核心 Unit 都要求实际输入；空输入产生 `REPAIR_REQUIRED`，提示不会泄露答案，成功后才可写入进度和作品。
- 保留 Phase 3 的历史 `LESSON_REGISTRY` 与浏览器入口；新增 `FULL_LESSON_REGISTRY` 不覆盖历史测试。
- 课程依赖仍来自 39 Unit Registry，选修/高级 Unit 不阻塞主线。

### 3.2 Python Lab

- 固定 `pyodide=314.0.8`，运行时文件从本地 npm 包复制到构建输出，开发服务器也提供本地 `/pyodide/` 路由。
- Web Worker 消息包含 requestId、状态、stdout/stderr、trace、执行时长和结果哈希边界。
- 禁止本机文件、网络、未知包安装、Shell 和宿主密钥；超时会终止 Worker。
- `phase31_python_real.test.ts` 实际运行 14 个正向实验；综合项目 B 由 Python 代码计算清洗结果，JavaScript 只负责解析和导出。

### 3.3 Agent、Workflow、Skill、MCP、Memory、Evals

- AgentRuntime 走 ToolRegistry，写工具必须经过显式 approval；失败轨迹保留并可 resume。
- WorkflowEditorModel 支持 9 类节点、6 个模板、可达性/有界循环校验和导入导出。
- Skill Lab 解析 frontmatter 和必需章节，验证后导出 bundle。
- MCP Lab 使用 `@modelcontextprotocol/sdk@1.32.2` 的官方 Client/Server 和 InMemoryTransport，验证 initialize、capability、tool、resource、prompt 与 protocol trace。
- ContextBuilder、ScopedMemoryStore、Harness、Detailed Evaluation 分别提供来源标记、作用域、checkpoint/resume 和轨迹/权限/Artifact 校验。

### 3.4 三个综合项目

- A：缺少 `output_schema` 会失败；修复后由 MockProvider 生成 `brief.md`、`brief.json`、`source-map.json`、`execution-trace.json` 和 manifest。
- B：真实 Python 代码清洗 CSV，处理空值、异常金额、重复订单，输出清洗 CSV、summary、trace、README 和 manifest。
- C：Agent 首次运行停在写入审批门；提交 approval 后从 checkpoint 恢复，执行 Evals 并导出配置、工具、知识库、workflow、trace、报告和 manifest。
- 三个项目均可从空白配置开始，预置 fixture 只是输入，不是预置完成结果。

### 3.5 产品闭环、存档和启动

- Phase 3.1 Shell 由课程数据生成 30 节核心地图、统一实验室导航、角色引导、项目运行按钮和本地作品状态。
- IndexedDB 保存事件、Artifact 和备份；XP 只由完成事件投影发放，重复提交不重复奖励。
- `start.command`/`start.bat` 先检查环境、依赖或预构建 bundle，启动本地 HTTP 服务，健康检查后打开浏览器；`serve-dist.mjs` 支持无 `node_modules` 的预构建离线包。
- Tech Reference Registry 增加技术类别、官方文档、核验日期、版本、稳定概念、适配说明、许可证和关联 Unit。
- Asset Registry 显式保留 172 个历史 manifest 项的管理字段；恢复和线上 Release 下载均未执行，现有素材不被覆盖。

## 4. 机器验证证据

| 命令/验证 | 结果 |
| --- | --- |
| `npm run test:phase2` | 22 files / 131 tests PASS |
| `npm run typecheck:phase2` | PASS |
| `npm run build:learner` | PASS，374 modules；仅有 zod 注释和 Pyodide Node builtin externalize 警告 |
| `node tests/phase31_browser_e2e.js` | 12/12 PASS；三项目按钮、Pyodide、无 pageerror/console error/failed request |
| `node tests/phase31_novice_simulation.js` | PASS；30 map nodes，hint → failure → repair → completion → saved |
| `node tests/phase2_browser_e2e.js` | 17/17 PASS |
| `node tests/phase3_browser_e2e.js` | 33/33 PASS |
| `npm run test:browser` | legacy assets 19/19、onboarding 36/36 PASS |
| `node tools/serve-dist.mjs` + HTTP/browser check | HTTP 200；30 nodes、3 projects、0 page errors |
| `node tools/check-environment.mjs --json` | `NOT_READY`：当前 `v26.5.0` 不满足 Node 20.19–20.x；本地 Vite/Pyodide/MCP/预构建 bundle 均 PASS |
| `sh -n tools/start.command` | PASS |
| `git diff --check` | PASS |

完整机器记录见 `evidence/`，课程覆盖见 `PHASE3_1_COURSE_COMPLETION_MATRIX.md`。

## 5. 交付边界与剩余事项

- 未推送 `main`，未创建正式 Release，未下载线上 Release ZIP，未使用真实 Provider、付费 API、远程 MCP、真实用户数据或外部写入。
- 依赖安装新增了固定版本 Pyodide 和 MCP SDK；未引入 GitHub 代码或未知安装脚本。
- 产品负责人仍需确认 Node 20 环境、Windows 实机启动、原始美术资产恢复和真实用户 UAT；这些确认不应被自动化测试结果替代。
- `PARTIAL` 只表示交付环境/审批仍有明确未验证项；代码和自动化主路径没有用 `NOT_VERIFIED` 冒充 PASS。

## 6. AGENTS 执行报告

```text
TASK=Agent Newbie Village Phase 3.1
MODE=LOCAL_IMPLEMENT / CONTINUOUS_IMPLEMENTATION
STATUS=PARTIAL
BASELINE_HEAD=fec6779e505b2d10a5b3242824a8be92a5f747df
FINAL_HEAD=7ddf58307d5972d3714076ec5321003efd590c16 plus uncommitted worktree changes
WORKTREE_CLEAN=NO
ROOT_CAUSE=Node 26 host does not satisfy the pinned Node 20 launch gate; Windows and real UAT are not executable on this host
IMPLEMENTED=course/exercise engine, real Pyodide, Agent/Workflow/Skill/MCP/Evals, projects, storage, gamification, UI, asset/tech registries, offline launchers and regression evidence
CHANGED_FILES=see DELIVERY_MANIFEST.sha256 and git-state evidence
TEST_RESULT=PASS; 22 files / 131 Vitest tests plus browser suites
BUILD_RESULT=PASS
REAL_UAT_RESULT=NOT_RUN
GITHUB_RESEARCH=No GitHub repository copied; official npm packages and local existing architecture were sufficient
OPEN_SOURCE_REUSED=Pyodide 314.0.8 and @modelcontextprotocol/sdk 1.32.2
REMAINING_ISSUES=Node 20 host verification, Windows execution, original asset recovery approval, real user UAT
BLOCKERS=environment/owner verification only; no failed automated gate
NEXT_ACTION=owner review, then verify on Node 20 and Windows before any formal release decision
SAFE_TO_PROCEED=YES for owner review and local prototype iteration; NO for formal release
```

## 【本轮工程学习】

知识点：能力状态必须由“实现对象”和“验证证据”共同决定。课程矩阵把 Unit、Exercise、Validator、Artifact 和进度事件连成一条可追踪链；浏览器只操作可见输入，运行时再用独立测试验证真实执行。这样“页面显示完成”不能替代“Python 确实执行过”“审批确实发生过”或“Artifact 确实可恢复”。当前项目也因此能清楚区分代码 PASS、环境未验证和真实 UAT 未运行。判断一个工程声明是否可靠时，可以反向追问：这个结论对应哪个对象、哪条调用链、哪份可重算证据？
