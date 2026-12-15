export interface WorldRegistryEntry {
  worldId: string;
  title: string;
  objective: string;
  characterFocus: string;
  unitIds: readonly string[];
  bossChallenge: string;
}

export const WORLD_REGISTRY: readonly WorldRegistryEntry[] = [
  {
    worldId: "ai-camp",
    title: "AI 启蒙营",
    objective: "先学会给 AI 划边界、写上下文并核验输出。",
    characterFocus: "培培负责目标和契约，小黑负责证据。",
    unitIds: ["m0_ai_boundary", "m0_prompt_context", "m0_verify", "m0_privacy", "m0_agent_map"],
    bossChallenge: "完成一次带来源、未知项和隐私决策的结构化简报。",
  },
  {
    worldId: "black-window-village",
    title: "黑窗口村",
    objective: "用虚拟终端和文件结构保护资料并导出作品。",
    characterFocus: "小黑带你观察路径、差异和文件哈希。",
    unitIds: ["m1_terminal", "m1_files", "m1_git", "m1_artifact"],
    bossChallenge: "从源资料创建可回滚、可追溯的交付文件。",
  },
  {
    worldId: "code-forest",
    title: "代码森林",
    objective: "用状态、控制流、函数和轨迹理解程序如何运行。",
    characterFocus: "培培把抽象流程拆成可观察步骤。",
    unitIds: ["m2_state", "m2_control_flow", "m2_function_io", "m2_trace"],
    bossChallenge: "从失败事件重建一次可恢复的执行路径。",
  },
  {
    worldId: "c-language-mine",
    title: "C 语言矿山",
    objective: "通过安全图示理解边界和所有权。",
    characterFocus: "小黑提醒你不要把示意图当成真实本地执行。",
    unitIds: ["m2_c_elective"],
    bossChallenge: "识别并修复一条越界访问示意。",
  },
  {
    worldId: "python-garden",
    title: "Python 花园",
    objective: "从数据类型、JSON 到脚本，建立可运行的处理能力。",
    characterFocus: "培培用小样例带你观察输入和输出。",
    unitIds: ["m3_python_basics", "m3_data_json", "m3_python_control_flow", "m3_tool_function", "m3_script"],
    bossChallenge: "运行一个不覆盖原始输入的数据清洗脚本。",
  },
  {
    worldId: "runtime-workshop",
    title: "环境工坊",
    objective: "理解运行时、调试和 HTTP API 的真实边界。",
    characterFocus: "小黑带你读 stderr、状态和响应契约。",
    unitIds: ["m3_runtime", "m3_debug", "m3_http_api"],
    bossChallenge: "修复一个失败运行并用请求/响应证据验收。",
  },
  {
    worldId: "agent-workshop",
    title: "智能体工坊",
    objective: "配置 Agent、调用工具、管理循环、记忆、轨迹和作品。",
    characterFocus: "培培负责配置，小黑负责 trace 和 artifact。",
    unitIds: ["m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact"],
    bossChallenge: "构建一个有权限、步数上限和可导出轨迹的本地 Agent。",
  },
  {
    worldId: "workflow-factory",
    title: "工作流工场",
    objective: "把 Skill、Workflow、MCP、Evals、审批和毕业项目接成闭环。",
    characterFocus: "培培引导设计，小黑检查恢复和验收证据。",
    unitIds: [
      "m5_skill", "m5_workflow", "m5_executor_choice", "m5_mcp", "m5_multi_agent_elective",
      "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops",
      "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat",
    ],
    bossChallenge: "完成需求、构建、评估、审批、导出和独立验收。",
  },
];
