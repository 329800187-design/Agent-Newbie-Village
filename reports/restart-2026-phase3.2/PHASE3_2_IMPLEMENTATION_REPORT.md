# Agent 新手村 2.0 · Phase 3.2 实施报告

## 结论

本轮已在 `restart-2026/phase3.2-product-integration` 上完成 Phase 3.2 产品候选版本：根路径默认进入完整学习产品，课程、实验室、项目工作区、进度/作品持久化和恢复链路已经接通；自动化回归通过。该交付不是正式 Release，也没有连接真实 Provider、付费 API 或真实用户数据。

```ini
TASK=AGENT_NEWBIE_VILLAGE_PHASE_3_2
MODE=CONTINUOUS_IMPLEMENTATION
BASELINE_BRANCH=restart-2026/phase3.1-core-completion
BASELINE_HEAD=7ddf58307d5972d3714076ec5321003efd590c16
CHECKPOINT_HEAD=22f1cdadbff87ed795035ff2adea87628dfe1008
FINAL_HEAD=22f1cdadbff87ed795035ff2adea87628dfe1008
BRANCH=restart-2026/phase3.2-product-integration
BASELINE_DIRTY_STATE_PRESERVED=YES
BASELINE_BACKUP_SHA256=7eb27047686c3f419bf92806b5c46134d1c0d0d1fa69c89de104a39a811e09be
WORKTREE_STATUS=DIRTY_EXPECTED_UNCOMMITTED
DEFAULT_ENTRY=PHASE32
LEGACY_ENTRY=PHASE2_AVAILABLE_VIA_shell=phase2
REAL_PROVIDER_USED=NO
PAID_API_USED=NO
REAL_USER_UAT=NOT_RUN
MARKET_VALIDATION=NOT_RUN
MAIN_PUSHED=NO
FORMAL_RELEASE=NO
FINAL_STATUS=COMPLETE_CANDIDATE
READY_FOR_OWNER_REVIEW=YES
```

## 本轮实现

### 产品入口与课程权威源

- `apps/learner/src/app-shell.ts` 默认加载 `createPhase32Shell`；只有显式 `shell=phase2` 才进入旧垂直切片，测试查询参数不再决定产品入口。
- `PHASE32_COURSE_MANIFEST` 统一承载 World、Level、Unit、Lesson；`ContentLoader` 在产品初始化时真实加载 39 个 Lesson。
- 8 个历史世界、39 个 Unit、36 个 `PLAYABLE_AND_VALIDATED` 主线/进阶 Unit 和 3 个选修 Unit 均由统一 Manifest 渲染。
- 课程 Registry 的 Phase 3.2 实施状态统一挂到 ContentLoader 读取的 Unit 记录；历史 Phase 3 status matrix 保留为历史兼容证据。

### Lesson、Exercise 与成长

- 39 个 Lesson 均有独立的目标、解释、原理、示例、操作、错误证据、诊断、三级提示、修复、独立挑战、验证标准、Artifact 和下一关衔接。
- Exercise Registry 提供 23 类结构化操作；39 个 Unit 各自拥有独立 `exerciseId`、Validator、失败证据、Retry、Artifact 和完成条件。
- Validator 不再用统一关键词命中；Prompt、隐私、JSON Schema、Workflow、Agent、Python、Trace、Evals 等使用目标匹配的结构检查。
- 进度明确区分 `COMPLETED` 与 `MASTERED`。Mastery UI 要求不同于训练输入的 `independentInput=true` 迁移场景；`m7_capstone_uat` 通过后产生 `graduation:phase32`。
- 培培与小黑保留在主界面，角色信息与失败/修复/证据状态绑定。

### Agent、Workflow、Skill、MCP、Context、Memory、Harness、Evals

- Agent Builder 暴露名称、角色、目标、任务、Instructions、输入/输出结构、工具、权限、Memory、最大步数、超时、Retry 和失败策略；运行继续明确标记 `LOCAL_DETERMINISTIC_SIMULATION`。
- Workflow 使用与 Runtime 相同的 `WorkflowGraph`；提供六模板、节点卡片、新增/删除、模板加载、保存/读取、JSON 导入/导出、校验、执行、Checkpoint、刷新后 Resume。条件节点使用 `yes/no`，循环节点使用 `body/next`。
- Skill Playground 先验证 `SKILL.md`，再通过本地 `ToolRegistry` 执行允许的工具，保留 tool call/result/error trace，并可导出 `SKILL.md` bundle。
- MCP Lab 使用 `@modelcontextprotocol/sdk` 的 `IN_MEMORY_MCP`；保留 initialize、tools、resources、prompts 和错误恢复 trace，不宣称远程 MCP。
- Context Builder 显示来源、长度、Hash 和未确认 Memory；Memory 支持 session/task/project、来源、确认、读写删除；Harness 和 Workflow 的 Checkpoint 均通过统一 Repository 持久化。
- Evals 使用逐项报告，JSON Schema 检查 required/property/type/items，而不是只检查非空。

### Python 与项目工作区

- Pyodide 314.0.8 通过独立 Worker 执行；虚拟文件系统限定 `/workspace`，PY07 使用真实虚拟文件读写。
- 14 个正向实验和 14 个失败样例均在本地 Node Pyodide adapter 中执行验证；输入长度、stdout 大小、执行时间、Worker 终止、路径逃逸、网络和安装策略均有测试。
- 安全边界是浏览器 Worker + 受控虚拟 FS + 运行限制，不声称操作系统级恶意代码沙箱。
- 三个项目从 `DRAFT` 开始：工作资料整理 Agent、Python 数据清洗工具、工具型知识助手 Agent；均支持编辑、执行、失败、修复、验证、Artifact 文件导出和重新导入。
- `ArtifactStore` 保存真实文件内容、每文件 SHA256、Artifact manifest 和 bundle hash。

### 存档、启动和交付

- IndexedDB、ProgressStore、SaveRepository、ArtifactStore、ScopedMemoryStore 和 Durable Checkpoint 使用同一 Repository；备份验证和 Phase 3 prototype 存档读回有测试证据。
- Node 策略统一为 `>=22.12.0 <27`，同步到 package、lockfile、`.nvmrc`、`.node-version`、README、环境检查和 CI。开发依赖缺失时可以进入 prebuilt offline 模式，不安装或下载依赖。
- `tools/start.command` 与 `tools/start.bat` 均先尝试 dev，再尝试预构建静态服务；Windows CI smoke job 已写入，但本地 macOS 没有运行 Windows Runner。
- ZIP 只在最终构建后生成，排除 `node_modules`、`.git`、`.vite`、`.runtime`、浏览器缓存、凭据和临时文件。

## 自动化证据

详细日志位于本目录 `evidence/`。关键结果：

| 检查 | 结果 |
|---|---|
| TypeScript | PASS |
| Vite learner build | PASS |
| Vitest Phase 2/3/3.1/3.2 regression | PASS |
| 39 Unit / 8 World / 74 Legacy machine check | PASS |
| 14 Python normal + 14 failure fixtures | PASS |
| Python security boundary | PASS |
| Phase 3.2 default browser E2E | PASS |
| NOVICE_A/B/C automated learner flow | PASS；仅代表自动化 UI 流程 |
| Phase 2/3/3.1 browser regression | PASS |
| prebuilt offline environment check | PASS |
| real UAT / market validation | NOT_RUN |
| Windows Runner | CONFIGURED_NOT_RUN_LOCALLY |

## 明确边界

1. 没有执行真实文件删除、真实网络写入、外部发送、真实 Provider、付费 API、线上 Release 下载或正式发布。
2. `AUTOMATED_LEARNER_FLOW` 是基于可见 UI 的脚本化流程，不等同于真实新手用户测试。
3. Python 的安全措施限制在浏览器 Worker、Pyodide 虚拟 FS、策略和时间/输出上限；不能把它描述成 OS 级沙箱。
4. 当前工作区保留未提交改动，未执行 reset、clean、force push 或覆盖其他 Agent 文件。

