export interface WorldRegistryEntry {
  worldId: string;
  title: string;
  theme: string;
  backgroundVisualId: string;
  mapStyle: "PATH_WITH_NODES";
  objective: string;
  characterFocus: string;
  unitIds: readonly string[];
  /** Unit IDs that determine mainline unlock, world clearing, and graduation. */
  requiredUnitIds: readonly string[];
  /** Unit IDs available for exploration but never required by the mainline. */
  optionalUnitIds: readonly string[];
  bossChallenge: string;
  completionCondition: string;
  reward: string;
}

export const WORLD_REGISTRY: readonly WorldRegistryEntry[] = [
  {
    worldId: "ai-camp",
    title: "AI 启蒙营",
    theme: "sunrise",
    backgroundVisualId: "world-ai-camp",
    mapStyle: "PATH_WITH_NODES",
    objective: "先认识 AI 的能力边界、证据和隐私，不把猜测当事实。",
    characterFocus: "培培负责目标和契约，小黑负责证据。",
    unitIds: ["m0_ai_boundary", "m0_verify", "m0_privacy"],
    requiredUnitIds: ["m0_ai_boundary", "m0_verify", "m0_privacy"],
    optionalUnitIds: [],
    bossChallenge: "完成一次带来源、未知项和隐私决策的结构化简报。",
    completionCondition: "完成本世界 3 个 Unit 的基础验证，并通过世界终点挑战。",
    reward: "获得“可信起点”徽章，解锁黑窗口村。",
  },
  {
    worldId: "black-window-village",
    title: "黑窗口村",
    theme: "terminal",
    backgroundVisualId: "world-black-window-village",
    mapStyle: "PATH_WITH_NODES",
    objective: "用虚拟终端和文件结构保护资料并导出作品。",
    characterFocus: "小黑带你观察路径、差异和文件哈希。",
    unitIds: ["m1_terminal", "m1_files", "m1_git", "m1_artifact"],
    requiredUnitIds: ["m1_terminal", "m1_files", "m1_git", "m1_artifact"],
    optionalUnitIds: [],
    bossChallenge: "从源资料创建可回滚、可追溯的交付文件。",
    completionCondition: "完成 4 个 Unit，并生成一次带 Hash 的本地 artifact。",
    reward: "获得“文件守门人”徽章，解锁代码森林。",
  },
  {
    worldId: "code-forest",
    title: "代码森林",
    theme: "forest",
    backgroundVisualId: "world-code-forest",
    mapStyle: "PATH_WITH_NODES",
    objective: "用状态、控制流、函数和轨迹理解程序如何运行。",
    characterFocus: "培培把抽象流程拆成可观察步骤。",
    unitIds: ["m2_state", "m2_control_flow", "m2_function_io", "m2_trace"],
    requiredUnitIds: ["m2_state", "m2_control_flow", "m2_function_io", "m2_trace"],
    optionalUnitIds: [],
    bossChallenge: "从失败事件重建一次可恢复的执行路径。",
    completionCondition: "完成 4 个 Unit，并能解释一条失败到恢复的 trace。",
    reward: "获得“轨迹观察员”徽章，解锁 C 语言矿山与 Python 花园。",
  },
  {
    worldId: "c-language-mine",
    title: "C 语言矿山",
    theme: "mine",
    backgroundVisualId: "world-c-language-mine",
    mapStyle: "PATH_WITH_NODES",
    objective: "通过安全图示理解边界和所有权。",
    characterFocus: "小黑提醒你不要把示意图当成真实本地执行。",
    unitIds: ["m2_c_elective"],
    requiredUnitIds: [],
    optionalUnitIds: ["m2_c_elective"],
    bossChallenge: "识别并修复一条越界访问示意。",
    completionCondition: "完成选修 Unit 的安全图示挑战；不阻塞主线。",
    reward: "获得“边界侦察”徽章，保留为可选探索记录。",
  },
  {
    worldId: "python-garden",
    title: "Python 花园",
    theme: "garden",
    backgroundVisualId: "world-python-garden",
    mapStyle: "PATH_WITH_NODES",
    objective: "从数据类型、JSON 到脚本，建立可运行的处理能力。",
    characterFocus: "培培用小样例带你观察输入和输出。",
    unitIds: ["m3_python_basics", "m3_python_control_flow", "m3_tool_function", "m3_script"],
    requiredUnitIds: ["m3_python_basics", "m3_python_control_flow", "m3_tool_function", "m3_script"],
    optionalUnitIds: [],
    bossChallenge: "运行一个不覆盖原始输入的数据清洗脚本。",
    completionCondition: "完成 4 个 Unit，并让脚本对输入、输出和错误可复现。",
    reward: "获得“本地脚本工匠”徽章，解锁环境工坊。",
  },
  {
    worldId: "runtime-workshop",
    title: "环境工坊",
    theme: "workshop",
    backgroundVisualId: "world-runtime-workshop",
    mapStyle: "PATH_WITH_NODES",
    objective: "理解运行时、调试和 HTTP API 的真实边界。",
    characterFocus: "小黑带你读 stderr、状态和响应契约。",
    unitIds: ["m3_runtime", "m3_debug", "m3_data_json", "m3_http_api"],
    requiredUnitIds: ["m3_runtime", "m3_debug", "m3_data_json", "m3_http_api"],
    optionalUnitIds: [],
    bossChallenge: "修复一个失败运行并用请求/响应证据验收。",
    completionCondition: "完成 4 个 Unit，并能用运行状态、JSON 和响应证据定位问题。",
    reward: "获得“运行时修理师”徽章，解锁智能体工坊。",
  },
  {
    worldId: "agent-workshop",
    title: "智能体工坊",
    theme: "agent",
    backgroundVisualId: "world-agent-workshop",
    mapStyle: "PATH_WITH_NODES",
    objective: "配置 Agent、调用工具、管理循环、记忆、轨迹和作品。",
    characterFocus: "培培负责配置，小黑负责 trace 和 artifact。",
    unitIds: ["m0_prompt_context", "m0_agent_map", "m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact"],
    requiredUnitIds: ["m0_prompt_context", "m0_agent_map", "m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact"],
    optionalUnitIds: [],
    bossChallenge: "构建一个有权限、步数上限和可导出轨迹的本地 Agent。",
    completionCondition: "完成 8 个 Unit，并导出一次有权限和轨迹的 Agent artifact。",
    reward: "获得“工具编排师”徽章，解锁工作流工场。",
  },
  {
    worldId: "workflow-factory",
    title: "工作流工场",
    theme: "factory",
    backgroundVisualId: "world-workflow-factory",
    mapStyle: "PATH_WITH_NODES",
    objective: "把 Skill、Workflow、MCP、Evals、审批和毕业项目接成闭环。",
    characterFocus: "培培引导设计，小黑检查恢复和验收证据。",
    unitIds: [
      "m5_skill", "m5_workflow", "m5_executor_choice", "m5_mcp", "m5_multi_agent_elective",
      "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops",
      "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat",
    ],
    requiredUnitIds: [
      "m5_skill", "m5_workflow", "m5_executor_choice",
      "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops",
      "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat",
    ],
    optionalUnitIds: ["m5_mcp", "m5_multi_agent_elective"],
    bossChallenge: "完成需求、构建、评估、审批、导出和独立验收。",
    completionCondition: "完成 11 个 Unit，并通过三项目、评估、审批和独立毕业验收。",
    reward: "获得“新手村毕业”徽章，生成可验证的完整作品档案。",
  },
];
