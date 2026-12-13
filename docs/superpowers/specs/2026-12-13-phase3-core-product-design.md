# Agent 新手村 Phase 3 核心产品设计

## 目标

在 Phase 2 的可复现课程注册表、确定性 MockProvider、首个三单元切片和本地构建基础上，形成一个可以持续学习、实际操作、保存作品并观察执行过程的离线优先产品候选版本。

本阶段的产品边界是“AI 应用构建与实践训练系统”，外层采用世界地图、角色引导、关卡推进和成长奖励；内层采用数据驱动课程、真实交互、可验证证据和可导出 artifact。游戏反馈不能替代能力验证，模拟 Provider、模拟 MCP 和 Trace Simulation 不能被描述成真实外部系统。

## 已确认基线

- 基线提交：`c2526b2`，它包含 Phase 2 垂直切片提交 `4192b73` 的祖先链。
- Phase 3 分支：`restart-2026/phase3-core-product`。
- 39 个课程 Unit 与 74 个 Legacy ID 保持注册和映射兼容。
- 不使用真实 Provider、不消耗付费 API、不收集真实用户数据、不修改正式旧存档 Schema、不推送 `main`、不创建正式 Release。
- 现有 Phase 1–Phase 2 文档、源码、素材、报告和交付证据全部保留。

## 设计原则

1. 共享契约先于界面：课程内容、Exercise、运行轨迹、存档、artifact 和成长事件都有显式 Schema。
2. 真实行为先于页面：每个按钮必须调用实际运行逻辑、验证器或持久化操作。
3. 确定性优先：没有真实 Provider 时使用输入相关的 Mock Model；同一 fixture、请求和版本产生相同语义结果。
4. 安全边界显式化：浏览器代码执行默认离线、Worker 隔离、超时可终止；无法证明的能力标为模拟或未验证。
5. 完成与掌握分离：完成表示一次任务通过，掌握需要独立证据，不能由点击、旧历史或单次提示自动授予。
6. 依赖可替换：Python Runtime、Provider、Tool Handler、存储实现和课程内容通过接口隔离。

## 架构

### 课程与教学层

`course-schema` 保留 39 Unit Registry，同时新增 `Course -> World -> Chapter -> Level -> Unit -> Lesson -> Step/Exercise` 内容层。Unit 不等于 Level；一个 World 可以包含多个 Unit，一个 Unit 可以包含多个 Lesson。课程内容验证器检查目标、前置、知识点、示例、操作任务、错误、诊断、提示、验证规则、完成条件、artifact 和扩展任务均存在，并拒绝重复复制、空练习和仅选择题掌握。

`exercise-engine` 提供统一的 Exercise 输入、输出、交互状态、证据、提示、重试上限和完成规则。Prompt Builder、Code Reader、Code Tracer、Code Editor、Debug Lab、File Lab、API Lab、Workflow Builder、Agent Builder、Trace Inspector、Permission Lab、Eval Lab 通过同一引擎注册，具体验证器决定结果。

### 运行时层

`learning-runtime` 继续承载 Phase 2 的 Prompt/MockProvider 和 artifact hash，并扩展：

- `agent-runtime`：上下文组装、确定性 Mock Model、结构化输出、工具选择、权限检查、工具执行、观察、状态更新、验证和可中断轨迹。
- `workflow`：数据驱动节点图，运行时执行节点而不是由 UI 假装执行。
- `eval`：同时评估最终输出和可观察工具调用/状态事件，不记录隐藏思维链。
- `python-runtime`：优先使用 Pyodide WebAssembly Worker；加载不可用时只提供明确标记的 Trace Simulation，不把模拟当作 Python 执行。
- `progress`：权威 Progress Store 计算世界解锁、Unit 状态、XP、徽章和作品收藏，奖励事件幂等。
- `storage`：IndexedDB Repository、版本化迁移、事务、完整性检查、备份导入导出；Phase 2 localStorage 只作为原型迁移输入，不触碰正式历史存档。

### 产品层

Learner 应用将现有垂直切片提升为数据驱动产品壳：地图、当前任务、课程内容、实操工作区、Trace、提示、作品和成长面板。培培与小黑以角色数据和状态相关对话出现，旧图片通过 manifest/registry 引用，不把素材路径写死在业务逻辑中。当前先使用既有素材和占位回退，不重新设计正式美术。

## 数据流

```text
Course Registry + Content
        ↓
Progress Store ──→ World Map / Character Guidance
        ↓
Lesson + Exercise Engine
        ↓
Workbench Input
        ↓
Runtime (Prompt / Python / Agent / Workflow)
        ↓
Observable Evidence + Validator
        ↓
Completion / Mastery Decision
        ↓
Artifact + Progress Event + IndexedDB Save
```

所有运行记录只保存可观察输入、输出、工具调用、结果、验证和状态事件。`runId`、时间戳等身份字段不能进入语义结果 Hash。用户输入和学习成果可以导出；隐藏思维链、真实外部凭据和本机任意文件不会被收集。

## 失败与恢复

- Exercise 验证失败保留 evidence，给出诊断和不泄露答案的 hint；达到重试上限后进入停止状态。
- Agent 工具权限失败进入审批或拒绝事件，不能绕过 Permission Lab。
- Python Worker 超时或终止时记录 `TIMEOUT`/`TERMINATED`，主线程不假设任务成功。
- IndexedDB 事务失败不提交内存中的完成、XP 或奖励；导入前校验 Schema、Hash 和大小边界。
- 页面重载从 Progress Store 恢复当前任务、失败记录、作品和解锁状态。
- 资源找不到时使用 manifest 中明确的 fallback 状态，不覆盖历史素材。

## 交付分批

1. 共享课程内容和 Exercise 契约。
2. Agent/Tool/Workflow/Eval 确定性运行时。
3. Python Worker 与安全边界证据。
4. IndexedDB、进度、XP、成就和 artifact 管理。
5. 地图、角色和统一 Learner 工作台。
6. 三个实践项目、39 Unit 状态矩阵、Tech Reference Registry、素材恢复清单、启动器和自动化教学评估。

每批都先写失败测试，再实现最小行为，随后运行对应单测、类型检查、构建和浏览器回归；未覆盖的功能保持 `SPEC_ONLY` 或 `SIMULATION` 状态，不伪称完成。

## 非目标

- 本阶段不推送 `main`，不创建正式 Release，不做真实 Provider 或真实网络 MCP 连接。
- 本阶段不修改历史正式存档 Schema，不批量覆盖或重新设计正式美术，不收集真实用户数据。
- 本阶段不把所有 39 Unit 用重复模板填满；核心主线优先，选修和高级单元必须保持真实实现或明确状态。
