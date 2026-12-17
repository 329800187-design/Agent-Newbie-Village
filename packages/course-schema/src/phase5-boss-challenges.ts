import { WORLD_REGISTRY } from "./world-registry";

export type Phase5BossWorldId =
  | "ai-camp"
  | "black-window-village"
  | "code-forest"
  | "c-language-mine"
  | "python-garden"
  | "runtime-workshop"
  | "agent-workshop"
  | "workflow-factory";

export interface Phase5BossChallengeSpec {
  readonly worldId: Phase5BossWorldId;
  readonly title: string;
  readonly objective: string;
  readonly ability: string;
  readonly inputFields: readonly string[];
  readonly acceptanceCriteria: readonly string[];
  readonly artifactType: string;
  readonly prerequisiteUnitIds: readonly string[];
  readonly trainingScenarioId: string;
  /** System-published challenge metadata. Learners never provide these fields. */
  readonly challengeVersion: string;
  readonly fixtureId: string;
  readonly runtimeType: string;
  readonly exerciseUnitId: string;
  readonly validatorId: string;
  readonly taskRequirements: readonly string[];
  readonly fixture: {
    readonly title: string;
    readonly scenario: string;
    readonly materials: readonly string[];
    readonly sources?: readonly { path: string; content: string }[];
  };
}

const byWorld = new Map(WORLD_REGISTRY.map(world => [world.worldId, world]));

function spec(
  worldId: Phase5BossWorldId,
  title: string,
  objective: string,
  ability: string,
  inputFields: string[],
  acceptanceCriteria: string[],
  artifactType: string,
  metadata: Omit<Pick<Phase5BossChallengeSpec, "runtimeType" | "exerciseUnitId" | "taskRequirements" | "fixture">, never>,
): Phase5BossChallengeSpec {
  const world = byWorld.get(worldId);
  if (!world) throw new Error(`PHASE5_BOSS_WORLD_MISSING:${worldId}`);
  return {
    worldId, title, objective, ability, inputFields: [...new Set(["independentInput", ...inputFields])], acceptanceCriteria, artifactType,
    prerequisiteUnitIds: [...(world.requiredUnitIds.length ? world.requiredUnitIds : world.optionalUnitIds)],
    trainingScenarioId: `training-${worldId}`,
    challengeVersion: "phase51-boss-v1",
    fixtureId: `phase51-fixture-${worldId}-v1`,
    runtimeType: metadata.runtimeType,
    exerciseUnitId: metadata.exerciseUnitId,
    validatorId: `phase51-boss-validator:${worldId}:v1`,
    taskRequirements: [...metadata.taskRequirements],
    fixture: structuredClone(metadata.fixture),
  };
}

export const PHASE5_BOSS_CHALLENGES: readonly Phase5BossChallengeSpec[] = [
  spec("ai-camp", "目标资料守卫", "用一组新的业务资料生成可核验的结构化简报计划。", "任务拆解与证据判断", ["goal", "sources", "outputSchema", "constraints", "format"], ["步骤可执行", "资料来源明确", "验收标准可观察"], "boss-w1-task-plan", {
    runtimeType: "MOCK_PROVIDER",
    exerciseUnitId: "m0_prompt_context",
    taskRequirements: ["写出任务目标", "选择输出结构", "声明保留未知项和来源的约束", "运行 MockProvider 并检查生成结果"],
    fixture: {
      title: "运营周报合并任务",
      scenario: "客户支持团队要把三份运营周报整理成给负责人阅读的简报；其中一项转化率仍待确认。",
      materials: ["运营周报 A：新增 24 个线索，来源为活动页。", "运营周报 B：完成 18 次回访，2 条记录缺少负责人。", "运营周报 C：转化率待确认，不能当作事实发布。"],
      sources: [
        { path: "boss/ai-camp/ops-weekly-a.md", content: "- 新增 24 个线索，来源为活动页。\n" },
        { path: "boss/ai-camp/ops-weekly-b.md", content: "- 完成 18 次回访。\n- 2 条记录缺少负责人。\n" },
        { path: "boss/ai-camp/ops-weekly-c.md", content: "- 转化率待确认，不能当作事实发布。\n" },
      ],
    },
  }),
  spec("black-window-village", "命令路径守门人", "在虚拟文件系统中完成目录、文件和命令操作，并修复一次路径错误。", "终端与文件操作", ["commands"], ["命令顺序可观察", "目标文件读回正确", "路径错误被修复"], "boss-w2-terminal-transcript", {
    runtimeType: "TERMINAL_SIMULATOR",
    exerciseUnitId: "m1_terminal",
    taskRequirements: ["观察当前目录", "列出资料目录", "读回周报文件", "如果路径错误，依据错误证据修复"],
    fixture: { title: "工作资料目录", scenario: "请在只读系统资料上完成一次终端观察和路径恢复。", materials: ["/workspace/notes/weekly_updates.md 由系统挂载。"] },
  }),
  spec("code-forest", "逻辑迷雾守林人", "阅读并修改一段新 Python 代码，让不同输入产生不同的可验证输出。", "代码阅读、修改与运行", ["code", "input"], ["修改点可定位", "输入输出对应", "结果被验证"], "boss-w3-code-change", {
    runtimeType: "PYTHON_EXECUTION",
    exerciseUnitId: "m3_python_control_flow",
    taskRequirements: ["提交可运行 Python 代码", "使用运行时输入而非固定答案", "让两个独立输入产生不同输出", "保留运行 Trace"],
    fixture: { title: "回访优先级计算", scenario: "对两份新的回访数量输入计算优先级分数。", materials: ["系统会分别注入 value=3 和 value=8。"] },
  }),
  spec("c-language-mine", "内存边界哨兵", "在安全示意模拟中根据报错定位边界根因，完成最小修复。", "错误观察与最小修复", ["failure", "repair"], ["报错证据保留", "根因与修复匹配", "模拟重跑由系统产生"], "boss-w4-debug-repair", {
    runtimeType: "C_BOUNDARY_SIMULATION",
    exerciseUnitId: "m2_c_elective",
    taskRequirements: ["提交错误行和观察", "提交最小修复代码", "接受 C 边界示意模拟", "不把模拟结果当作本机 C 编译结果"],
    fixture: { title: "边界访问示意", scenario: "这是安全的 C 语言边界图示，不调用本机编译器，也不阻塞主线。", materials: ["数组长度为 3，错误访问索引为 3。"] },
  }),
  spec("python-garden", "数据污染园丁", "用 Python 清洗三份新的 CSV，并以独立参考计算验证输出。", "Python 数据清洗", ["code"], ["输入有变化", "空值/重复处理明确", "三份清洗结果可复核"], "boss-w5-cleaning-report", {
    runtimeType: "PYTHON_EXECUTION_CSV_3_FIXTURES",
    exerciseUnitId: "m3_python_control_flow",
    taskRequirements: ["提交可运行 Python 程序", "系统注入三份不同 CSV", "不得返回固定答案", "每份结果与独立参考计算一致"],
    fixture: { title: "三份订单 CSV", scenario: "对三份未出现在训练例题中的订单 CSV 进行清洗。", materials: ["每份数据包含重复订单、非法金额或缺失值中的至少一种。"] },
  }),
  spec("runtime-workshop", "运行时故障守卫", "排查本地 API 运行故障，记录请求并由 Handler 生成成功重跑结果。", "运行时与接口排错", ["method", "path", "requestBody"], ["环境证据明确", "错误有因果链", "重跑成功且响应可验"], "boss-w6-runtime-recovery", {
    runtimeType: "LOCAL_API_HANDLER",
    exerciseUnitId: "m3_http_api",
    taskRequirements: ["提交真实请求方法和路径", "先理解本地 Handler 契约", "由 Handler 生成响应", "两次重跑结果一致"],
    fixture: { title: "离线简报 API", scenario: "调用本地 /brief Handler 创建一份新的工作简报记录。", materials: ["POST /brief 需要 body.title。"] },
  }),
  spec("agent-workshop", "权限工具守卫", "配置一个本地 Agent，由实际运行时完成工具调用、审批和轨迹留证。", "Agent 配置与权限", ["config"], ["权限显式", "批准动作留证", "轨迹与输出关联"], "boss-w7-agent-receipt", {
    runtimeType: "AGENT_RUNTIME",
    exerciseUnitId: "m4_agent_model",
    taskRequirements: ["配置目标、工具和限制", "只允许声明的本地工具", "写入工具必须经过本地审批门", "输出和 Trace 由 Agent Runtime 产生"],
    fixture: { title: "灯笼资料卡", scenario: "从系统提供的灯笼资料中提取 owner 和 count，并生成本地结果。", materials: ["系统 Fixture：owner=Moon Sprite，count=4。"] },
  }),
  spec("workflow-factory", "终极验收总管", "设计包含节点、分支、失败恢复和验证的可交付 Workflow。", "Workflow 编排与验收", ["graph"], ["图可执行", "分支和恢复存在", "最终验证可观察"], "boss-w8-workflow-acceptance", {
    runtimeType: "WORKFLOW_RUNTIME",
    exerciseUnitId: "m5_workflow",
    taskRequirements: ["提交非空可执行图", "包含输入、校验和输出节点", "让运行时生成实际 Trace", "失败时保留可恢复路径"],
    fixture: { title: "简报校验流水线", scenario: "把输入资料送入校验节点，再交给输出节点。", materials: ["运行时注入 value=offline-fixture。"] },
  }),
];

export function phase5BossChallenge(worldId: string): Phase5BossChallengeSpec | undefined {
  return PHASE5_BOSS_CHALLENGES.find(item => item.worldId === worldId);
}
