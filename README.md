# Agent 新手村 · Agent Newbie Village

**面向零基础小白的 AI Agent 游戏化学习工作台**

一个完全不懂终端、代码、环境、Agent 和工作流的普通人，打开浏览器就能沿着世界地图学习，并在本地确定性运行时中构建可验证的 AI 工作流。

---

## 是什么

当前主产品是 Phase 3.2 的离线优先浏览器应用：课程、实验室、作品和进度由同一套 TypeScript 运行时驱动，支持开发模式与预构建静态模式。历史单文件 HTML 仍保留为旧版资料，不是当前默认入口。

通过 8 个世界、39 个新 Unit（兼容 74 个 Legacy ID），培培与小黑带你从 "AI 是什么" 走到 "亲手设计一条带审批、带重试、带验收的完整工作流"。

---

## 8 个世界

| # | 世界 | 关卡 | 学会什么 |
|---|------|------|---------|
| 0 | **AI 启蒙营** | 11 关 | AI 是什么、大模型、Prompt、幻觉、隐私安全 |
| 1 | **黑窗口村** | 8+1 关 | 终端命令：看位置、列文件、进目录、读内容、搜索、管道 |
| 2 | **代码森林** | 6+1 关 | 变量、条件、循环、函数、输入输出——程序逻辑五件套 |
| 3 | **Python 花园** | 13+1 关 | 真 Python 代码：变量、列表、字典、if、for，能追踪执行顺序 |
| 4 | **环境工坊** | 8+1 关 | 报错排查：读报错、定位问题类型、判断修复方向、配环境 |
| 5 | **程序底层矿山** | 8 关 | 程序完整运行链路：文件→命令→解释器→执行→输出 |
| 6 | **智能体工坊** | 9 关 | Agent 配置：目标/工具/权限/停止条件/异常处理，三场景验证 |
| 7 | **工作流工场** | 7 关 | 工作流设计：输入→处理→判断→人工确认→输出，三场景验收 |

**36 个可玩且可验证 + 3 个选修 = 39 个新 Unit** · 兼容 74 个 Legacy ID · 8 个 Boss 战

---

## 设计理念

不走教科书路线。每个关卡遵循真实学习节奏：

```
遇到问题 → 大白话讲原理 → 动手试试 → 答错有解释 → 答对有迁移 → 学完知道"我学会了什么、能做什么、下一步为什么学那个"
```

- **零基础友好**：所有术语当面解释，没有预设知识门槛
- **真实能力产出**：不止做选择题——读代码、查报错、配置 Agent、设计工作流
- **离线优先**：本地 IndexedDB、Pyodide Worker 和确定性 Mock，不连接真实 Provider
- **手机也能用**：响应式设计，480px 到 1280px 自适应

---

## 快速开始

### 方式一：启动当前 Phase 3.2 产品（推荐）
```
./tools/start.command
```

启动器优先使用本地开发依赖；依赖不可用但 `dist/learner` 存在时，会自动切换到预构建离线服务。两种模式都打开根路径，不依赖 CDN、模型下载或自动安装。

Python Lab 只承诺随包 Pyodide Worker 与 Python Standard Library；当前交付不包含 pandas、numpy 或其他第三方 Wheel，也不会自动下载或安装它们。若未来课程需要第三方包，必须单独准备本地 Wheel、版本与 SHA256。

### 方式二：克隆仓库
```bash
git clone https://github.com/329800187-design/Agent-Newbie-Village.git
cd Agent-Newbie-Village
# 打开 release/R1.2-alpha2/Agent新手村_R1.2-alpha2.html
```

开发模式需要已存在的本地依赖；预构建模式不需要 `node_modules`。Windows 使用 `tools\\start.bat`。

---

## 版本状态

| 版本 | 日期 | SHA256 | 状态 |
|------|------|--------|------|
| **Phase 3.2 candidate** | 2026-12-14 | 见 `reports/restart-2026-phase3.2/` | 当前工程候选，待负责人审阅 |
| **R1.2-alpha2** | 2026-07-27 | `a8f18212` | ⬅ 当前最新 · 工程冻结，待产品负责人实测 |
| R1.2-alpha1 | 2026-07-25 | `4eb33a5b` | 前一冻结基线 |
| R1.1 权威版 | 2026-07-16 | `6a5204e5` | 原始权威基线 |

---

## 当前技术栈

- TypeScript packages + Vite learner shell
- IndexedDB prototype save/progress/artifact/checkpoint stores
- Pyodide 314.0.8 in a Web Worker with `/workspace` virtual files
- local deterministic Agent/Workflow/Skill/MCP/Evals labs
- 8-world map, 39-unit CourseManifest, 74-ID compatibility mapping

历史 R1.2 单文件 HTML 的运行时和 `agent_village_d` 存档仍作为只读兼容资料保留，不会被 Phase 3.2 默认入口覆盖。

---

## 仓库结构

```
Agent-Newbie-Village/
├── release/                    # 冻结发布版
│   ├── R1.2-alpha2/           # ★ 当前最新
│   └── R1.2-alpha1/           # 前一基线
├── baseline/R1.1/              # R1.1 权威版（只读）
├── dev/                        # 开发工作副本
├── source/                     # 中间版源码
├── tests/                      # 18 个测试脚本
├── docs/                       # 产品设计文档
└── build_release.py            # 构建/验证脚本
```

---

## 路线图

- [x] R1.1 — 8 世界 74 关核心内容完成
- [x] R1.2-alpha1 — 视觉系统升级 + 分层学习骨架
- [x] R1.2-alpha2 — 首次体验修复 + 学习反馈闭环
- [ ] 产品负责人实测 → 修复反馈
- [ ] 素材补全（108 条 placeholder → 正式美术）
- [ ] 世界试炼功能（有基础挑战线）
- [ ] 青少学习模式
- [ ] R1.2-final 正式发布

---

## 许可

私有仓库。代码仅供学习参考。

---

## Phase 3.2 核心产品开发状态

Phase 3.2 在分支 `restart-2026/phase3.2-product-integration` 提供完整的游戏化学习工作台：默认根路径、8 世界地图、39 个课程 Unit、专属 Lesson/Exercise、失败诊断与重试、Python/Agent/Workflow/Skill/MCP/Memory/Harness/Evals 实验室、IndexedDB 进度与检查点、三个可编辑项目及文件级作品导出。

```bash
npm run dev:learner
```

项目支持 Node `>=22.12.0 <23 || >=24.0.0 <25 || >=26.0.0 <27`，推荐 Node 26 LTS（见 `.nvmrc` 和 `.node-version`）。`tools/check-environment.mjs --mode=dev` 检查本地开发依赖；`--mode=prebuilt` 只检查 Node 与 `dist/learner`，不要求 `node_modules`。两个启动器都委托同一环境门禁，只使用本地文件，不会自动安装依赖、下载模型或访问线上 Provider。

当前验证范围：确定性运行时、真实本地 Pyodide 适配器、构建和自动化浏览器回归均需以 Phase 3.2 报告中的新鲜日志为准；真实 Provider、真实用户 UAT、Windows Runner 实际执行和正式 Release 仍不在本轮范围。Phase 3.2 交付证据位于 `reports/restart-2026-phase3.2/`。
