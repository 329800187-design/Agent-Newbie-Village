# Agent 新手村 3.0.1 · 完整交付报告

TASK=AGENT_NEWBIE_VILLAGE_3_0_1
MODE=AUTONOMOUS_CONTINUOUS_IMPLEMENTATION
STATUS=COMPLETE
BASELINE_HEAD=e335ad3b225af84d1b235f991ca441493a76e940
FINAL_HEAD=3471eb7（源码实现提交；交付证据随后独立提交）
BRANCH=restart-2026/agent-newbie-village-3.0-desktop
WORKTREE_CLEAN=NO（保留历史 Agent/阶段产物及未纳入本次源码提交的构建目录；本轮源码已提交）

CODE_CHANGED=PASS
TEST_PASSED=PASS
BUSINESS_VERIFIED=PARTIAL

## ROOT_CAUSE

旧课程以 39 个 Unit 和技术文档为中心，Unit 之间缺少面向零基础的显式知识依赖；页面有任务和提示，但没有固定的“为什么学—生活例子—最小可运行示例—带做—观察—渐隐提示—独立挑战—错误修复—迁移到 Agent”学习闭环。桌面版已有保存/备份能力，但需要把课程迁移、桌面运行时、实训工作台和最终构建验证统一起来。另发现已完成 Unit 使用固定 completion event ID，重复练习会触发 EVENT_ID_CONFLICT，已改为每次运行使用 runId 唯一事件 ID。

## IMPLEMENTED

- 新增 `packages/course-schema/src/phase301-curriculum.ts`：10 个能力阶段、39 个稳定 Unit ID 的零基础顺序、显式 prerequisites、教学流、五级 scaffold、最小示例、可观察结果、错误定位/原因/检查/最小修复/重试说明。
- 重排八个既有美术世界的 Unit 映射，保留世界、地图、角色和既有视觉方向；把 JSON/API 推迟到 Python 与运行时基础之后，把 Prompt/Agent 推迟到基础程序和 API 之后。
- 重构课程渲染器与桌面 Shell：为什么学、生活例子、最小示例、跟着做、提示一下、分步骤解析、查看原理、重新尝试、独立挑战、错误解释和 Agent 用途均为真实 UI 结构；增加统一实训环境：文件、编辑器、控制台、变量、Agent 配置、Tool Trace、Workflow/项目输出。
- 增加减少动画设置、六步序章、3.0.1 课程迁移标记与历史事件保留；自动备份在恢复后立即更新并可观测。
- 保留并完善 Electron 桌面架构、loopback 本地服务、受控 Preload/IPC、单实例/退出/重启、用户数据目录、自动备份、导入/验证/恢复。
- 新增课程依赖与迁移测试、桌面契约测试、原生 UI smoke、打包 macOS 新手路径 UAT；Windows 构建固定 x64 NSIS + ZIP。
- 生成交付目录：
  `/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版`

## CHANGED_FILES

源码实现提交 `3471eb7` 共 23 个文件，重点包括：

- `apps/desktop/main.mjs`
- `apps/desktop/preload.cjs`
- `apps/desktop/electron-builder.json`
- `apps/learner/src/phase32-shell.ts`
- `apps/learner/src/lesson-renderer.ts`
- `packages/course-schema/src/phase301-curriculum.ts`
- `packages/course-schema/src/phase30-curriculum.ts`
- `packages/course-schema/src/phase32-course.ts`
- `packages/course-schema/src/world-registry.ts`
- `packages/learning-runtime/src/progress-store.ts`
- `tests/phase301_beginner_curriculum.test.ts`
- `tests/phase301_progress_migration.test.ts`
- `tests/test_desktop_contract.js`
- `tests/test_desktop_native_ui.cjs`
- `tests/test_desktop_native_uat.cjs`
- `package.json` / `package-lock.json`

## TEST_RESULT

- `npm run typecheck:phase2`：exit 0。
- `npm run build:learner`：exit 0。
- `npm run test:desktop`：`40 pass / 0 fail`。
- `npm run test:desktop:native`：`NATIVE_UI_SHELL=READY`、`NATIVE_UI_HEALTH=LOCAL_HTTP_READY`、`NATIVE_UI_IPC_QUIT=PASS`、`NATIVE_UI_PORT=RELEASED`。
- `npx vitest run --config vitest.config.ts`：`44 files passed / 210 tests passed`。
- `node tests/phase51_full_ui_path.js`：`UNIT_PATH 39/39`；`REQUIRED_UNIT_UI_PATH=36/36`；`OPTIONAL_UNIT_UI_PATH=3/3`；`MASTERED_CAPSTONE_UAT=1/1`；`BOSS_VALIDATED_PATH=8/8`；`PROJECTS_VALIDATED_AND_REIMPORTED=3/3`；`GRADUATION_PATH=PASS`；`REAL_USER_UAT=NOT_RUN`。
- `node tests/phase51_responsive_ui.js`：`VIEWPORTS=6/6`；桌面/平板/移动交互 PASS；横向溢出 PASS。
- `npm run test:desktop:native:uat`：首课真实运行 `COMPLETED`；备份文件存在；验证/恢复 PASS；退出后重启读回 `COMPLETED`；课程标识为 `agent-village-3.0.1-curriculum-v1`。

## BUILD_RESULT

- `CSC_IDENTITY_AUTO_DISCOVERY=false npm run build:desktop:mac`：exit 0，生成 ARM64 DMG。
- `CSC_IDENTITY_AUTO_DISCOVERY=false ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm run build:desktop:win`：exit 0，生成 x64 NSIS 与 ZIP。
- DMG `hdiutil verify`：`checksum ... is VALID`。
- Windows ZIP `unzip -t`：`No errors detected in compressed data`。
- 交付文件：
  - [Agent新手村-Mac-ARM64.dmg](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版/macOS/Agent新手村-Mac-ARM64.dmg)
  - [Agent新手村-Windows-x64-Setup.exe](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版/Windows/Agent新手村-Windows-x64-Setup.exe)
  - [Agent新手村-Windows-x64.zip](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版/Windows/Agent新手村-Windows-x64.zip)
  - [完整课程路线图](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版/Documentation/完整课程路线图.md)
  - [实际验收结果](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/release/Agent新手村-3.0.1-桌面学习版/Documentation/实际验收结果.md)

## REAL_UAT_RESULT

macOS 构建产物已完成启动、首次引导、首课练习、自动备份、备份验证/恢复、退出、重启和存档读回；DMG 已挂载、复制安装并对安装后的 App 完成同一套 UAT。Windows x64 构建与压缩包完整性已验证，但当前环境没有 Windows 实机，因此 `WINDOWS_NATIVE_UAT=NOT_VERIFIED`。真实零基础学习者 UAT 未用自动化替代，标记 `REAL_BEGINNER_UAT=NOT_RUN`。Finder 人工拖拽/点击路径和证书签名/公证也分别标记 `NOT_RUN`。

## GITHUB_RESEARCH

N/A。本轮沿用当前工程已存在的 Electron 45.8.1、electron-builder 26.18.0、Vite、Playwright 与 Pyodide 能力，没有引入新的来源不明安装脚本或未经评估的第三方依赖；主要工作是课程模型、桌面壳和现有运行时的组合重构。

## OPEN_SOURCE_REUSED

复用现有项目中的 Electron 桌面壳、electron-builder 打包链、Vite learner 构建、Playwright 原生 UAT 和内部 Terminal/VFS/Python/Agent/Workflow/MCP/Skill/Memory/Harness/Evals 运行时；没有新增外部开源仓库复制代码。

## REMAINING_ISSUES

- `WINDOWS_NATIVE_UAT=NOT_VERIFIED`：需要 Windows x64 实机完成安装、首次启动、练习、重启、存档和卸载。
- `REAL_BEGINNER_UAT=NOT_RUN`：需要真实零基础学习者从全新存档逐关体验并记录知识断层。
- `MAC_FINDER_MANUAL_UAT=NOT_RUN`：DMG 挂载安装已验证，仍需人工 Finder 拖拽与点击体验。
- Apple Developer 签名/公证和 Windows 代码签名未配置。

## BLOCKERS

当前本地可完成项无阻塞；上述三类外部/人工验收是正式发布前剩余条件。

## NEXT_ACTION

把交付目录交给产品负责人体验；随后安排一名真实零基础学习者执行全新存档 UAT，并在 Windows x64 实机补齐安装/卸载回归。

## SAFE_TO_PROCEED

YES：可提交本地体验版本；NO：在 Windows 原生 UAT、真实零基础 UAT、签名/公证完成前，不应标记为正式发布版。

## Artifact transaction evidence

- `CHANGED_BRANCH=phase301_beginner_curriculum`
- `CHANGED_FIELD=CONTINUATION_VERIFICATION_MARKER=PHASE301_BEGINNER_CURRICULUM`
- [VERIFICATION.txt](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/reports/restart-2026-phase3.0.1/verification/VERIFICATION.txt)
- [DIFF_FILE](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/reports/restart-2026-phase3.0.1/verification/desktop-main.diff)
- [MODIFIED_FILE](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/reports/restart-2026-phase3.0.1/verification/desktop-main.modified.mjs)
- [ROLLBACK.sh](/Users/mac/Documents/ChatGPT/软件/.worktrees/phase3.1-core-completion/reports/restart-2026-phase3.0.1/verification/ROLLBACK.sh)
- `BASELINE_COMMAND=node --check <BASELINE_FILE>`，literal output `""`，exit `0`。
- `MODIFIED_COMMAND=node --check <MODIFIED_FILE>`，literal output `""`，exit `0`。
- `ROLLBACK_COMMAND=sh <ROLLBACK.sh> <ROLLBACK_TEST_COPY> <BASELINE_FILE>`，literal output `ROLLBACK_RESTORED target=<ROLLBACK_TEST_COPY> from=<BASELINE_FILE>`，exit `0`。
- 回滚副本 `node --check` literal output `""`，exit `0`；SHA256 与 BASELINE_FILE 相同；MODIFIED_FILE 保持 changed。

【本轮工程学习】

知识点：**教学路径本身也是一个可迁移的状态机**。

工程理念：课程不是一组页面，而是“前置能力 → 当前练习 → 证据事件 → 解锁下一能力”的状态系统。把知识依赖写成数据，才能防止页面顺序、地图顺序和真实学习顺序互相漂移。

底层原理：`ProgressStore` 根据 Unit 的 prerequisite 和事件投影快照；3.0.1 迁移标记只把历史已完成事件列入允许集合，新产生的事件仍严格检查新依赖。完成事件使用 `runId`，所以同一关重新练习不会和旧事件发生 ID 冲突。

当前项目中的体现：`phase301-curriculum.ts` 管理十阶段、39 个 Unit、教学流和错误教学；`phase32-shell.ts` 只负责把这些结构渲染为带做、提示、原理和独立挑战；`progress-store.ts` 负责把历史事件与新规则合并成可恢复进度。

为什么这样设计：课程文案可以继续调整，但稳定 Unit ID、依赖和证据事件不变，升级时就能保留存档，也能真实判断“学会”而不是只判断“点过”。替代方案是把顺序硬编码在页面里，初期更快，但后续新增世界、迁移存档和做自动化验收都会变得脆弱。

可以举一反三的场景：业务审批流、软件升级迁移、工作流编排和 Agent 工具权限都可以采用同样的“状态 + 前置条件 + 证据 + 可恢复事件”设计。

给用户的一个思考题或小实验：打开 `phase301-curriculum.ts`，任选一个 Unit，问自己“删掉它的一个 prerequisite 后，哪一关会提前解锁？ProgressStore 需要改吗？”再用课程迁移测试验证你的判断。
