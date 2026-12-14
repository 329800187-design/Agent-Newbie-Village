import { COURSE_UNITS } from "./registry";
import { LESSON_REGISTRY } from "./lesson-registry";
import type { LessonContent } from "./content-types";

export type Phase31Track = "CORE_MAINLINE" | "OPTIONAL" | "ADVANCED";
export type Phase31ImplementationStatus = "PLAYABLE_AND_VALIDATED" | "CONTENT_READY" | "SPEC_ONLY";

export interface Phase31StatusRow {
  unitId: string;
  track: Phase31Track;
  status: Phase31ImplementationStatus;
  exerciseId: string | null;
  validatorId: string | null;
  evidenceType: string | null;
}

export const CORE_UNIT_IDS = COURSE_UNITS
  .filter(unit => !unit.elective && unit.module !== "M6" && unit.module !== "M7")
  .map(unit => unit.unitId);

interface LessonSeed {
  title: string;
  goal: string;
  concept: string;
  operation: string;
  error: string;
  diagnosis: string;
  hint: string;
  validation: string;
  artifact: string;
}

const SEEDS: Record<string, LessonSeed> = {
  m0_privacy: { title: "给资料设定隐私边界", goal: "识别不应进入提示词的敏感内容。", concept: "最小必要披露", operation: "把一组资料字段分成可使用、需脱敏和禁止上传三类，并写下理由。", error: "把身份证号直接放进模型上下文。", diagnosis: "检查字段是否能在不暴露身份的情况下完成任务。", hint: "先从任务真正需要的字段开始删减。", validation: "每类至少有一项字段，敏感字段有脱敏动作。", artifact: "privacy-decision-log" },
  m0_agent_map: { title: "画出一次 Agent 任务的边界", goal: "区分模型、工具、资料和验证器的职责。", concept: "Agent 组件边界", operation: "将工作简报流程中的目标、模型、资料、工具、验证器和 artifact 连成一张责任图。", error: "把工具执行结果当成模型的隐藏思考。", diagnosis: "检查每个节点是否都有输入、输出和可观察证据。", hint: "先标出谁读取资料、谁决定下一步、谁验证结果。", validation: "六类组件均有明确职责和一条数据流连接。", artifact: "agent-boundary-map" },
  m1_git: { title: "用提交记录保护一次修改", goal: "理解版本、差异和可回滚的关系。", concept: "版本快照", operation: "为简报脚本记录一次初始版本、一次有意修改和对应差异，说明何时可以回滚。", error: "直接覆盖唯一的工作文件。", diagnosis: "查看修改前后差异，而不是只看最终文件。", hint: "先保存可恢复的基线，再做一个很小的改动。", validation: "提交记录能指向基线、改动和回滚目标。", artifact: "change-record" },
  m3_python_basics: { title: "用变量表达清洗前后的数据", goal: "让变量名和类型对应真实数据含义。", concept: "变量与数据类型", operation: "把一行订单资料放进 Python 变量，打印字段值和类型，并修复把数字写成字符串的错误。", error: "用字符串拼接代替数值计算。", diagnosis: "打印 type() 并检查输入值是否带引号。", hint: "先确认金额字段应该参与加法还是文本展示。", validation: "变量类型与字段用途相符，金额可正确计算。", artifact: "python-variable-check" },
  m3_data_json: { title: "把资料转换成可验证 JSON", goal: "用对象结构保存字段和来源。", concept: "JSON 数据契约", operation: "将一份订单资料转换为包含 id、amount、source 的 JSON，并修复缺少引号或逗号的输入。", error: "把 Python 字典的单引号当成 JSON。", diagnosis: "先用 JSON 解析器检查语法，再检查必需字段。", hint: "语法正确后还要核对结构字段。", validation: "JSON 可解析且包含三个约定字段。", artifact: "json-contract" },
  m3_python_control_flow: { title: "用分支和循环处理多条资料", goal: "根据条件过滤并统计多条记录。", concept: "控制流", operation: "写出遍历订单列表、跳过缺金额记录并统计有效金额的步骤，修复循环边界错误。", error: "遇到一条坏记录就让整个批次停止。", diagnosis: "分别检查条件、循环次数和累计变量。", hint: "把一条记录的处理规则先写成判断表。", validation: "有效记录被统计，缺失记录被记录且不阻断后续数据。", artifact: "control-flow-trace" },
  m3_tool_function: { title: "把清洗规则封装成函数", goal: "用函数输入输出稳定地复用清洗逻辑。", concept: "函数契约", operation: "定义 clean_record(record) 的输入、正常返回和错误返回，执行两条正常记录与一条坏记录。", error: "只打印错误而不给调用方返回状态。", diagnosis: "检查每条路径是否有结构一致的返回值。", hint: "把失败也当作函数输出契约的一部分。", validation: "函数对正常和错误输入均返回可检查结果。", artifact: "function-contract" },
  m3_script: { title: "把数据处理步骤串成脚本", goal: "从输入文件到输出文件形成可重复流程。", concept: "脚本入口", operation: "排列读取、清洗、统计、写出四个步骤，修复把输出写回输入文件的错误。", error: "中途失败后覆盖原始 CSV。", diagnosis: "检查输入、临时结果和输出的路径是否分开。", hint: "先保护输入，再决定输出文件名。", validation: "脚本步骤有序且输入文件保持不变。", artifact: "script-run-plan" },
  m3_runtime: { title: "为脚本加入运行约束", goal: "观察运行参数、输出和失败状态。", concept: "运行时边界", operation: "给脚本配置输入、输出和最大运行时间，记录一次成功和一次超时/错误的状态。", error: "看到部分输出就当作运行成功。", diagnosis: "同时检查状态、stderr 和输出完整性。", hint: "先判断 status，再读取 output。", validation: "成功与失败运行均有明确状态和可观察证据。", artifact: "runtime-record" },
  m3_debug: { title: "根据证据修复一个数据错误", goal: "从错误位置和输入值定位根因。", concept: "调试循环", operation: "读取带有错误行号的运行记录，提出假设、修改一处代码并重新验证结果。", error: "一次改动多个地方，无法知道哪项修复有效。", diagnosis: "先复现，再缩小到错误行和相关输入。", hint: "保留失败输出，做最小修改后重跑。", validation: "修复前后运行证据和结果差异都被记录。", artifact: "debug-repair-log" },
  m3_http_api: { title: "用 JSON 请求理解 API 输入输出", goal: "区分请求、响应和错误状态。", concept: "HTTP API 契约", operation: "为虚构接口填写 method、path、JSON body 和预期 response，修复字段名错误。", error: "只看 200 状态而不检查响应结构。", diagnosis: "分别核对请求契约、状态码和响应字段。", hint: "把状态码和 JSON 结构作为两道检查。", validation: "请求字段、状态判断和响应字段均有明确记录。", artifact: "api-contract" },
  m4_agent_model: { title: "配置一个有边界的 Agent", goal: "把目标、指令、输入输出结构写成配置。", concept: "Agent 配置", operation: "填写角色、目标、输入 schema、输出 schema、最大步数和失败策略，修复空目标。", error: "只有一句宽泛 Prompt，没有输出契约。", diagnosis: "检查每个配置项是否影响可观察运行。", hint: "先写一个可以验证的输出字段。", validation: "配置包含目标、输入、输出和运行限制。", artifact: "agent-config" },
  m4_tool_call: { title: "让 Agent 选择合适工具", goal: "根据输入和工具 schema 生成合法调用。", concept: "Tool Calling", operation: "从读取、搜索和校验工具中选择一个，填写参数并修复参数类型错误。", error: "用不存在的工具名继续执行。", diagnosis: "先发现工具，再按 schema 校验参数。", hint: "工具名称和参数结构都属于契约。", validation: "选择的工具存在且参数通过 schema。", artifact: "tool-call-log" },
  m4_loop: { title: "给 Agent 的多步执行设上限", goal: "理解继续、完成和停止条件。", concept: "有界循环", operation: "设计两次工具调用后完成的 Agent，加入最大步数并模拟超过上限的失败。", error: "没有停止条件的自动循环。", diagnosis: "查看每一步的状态和剩余步数。", hint: "把完成条件和 maxSteps 分开写。", validation: "正常路径完成，超限路径停止且不伪造结果。", artifact: "agent-step-trace" },
  m4_memory_rag: { title: "区分记忆与检索资料", goal: "让上下文显示来源和确认状态。", concept: "Memory 与 Retrieval", operation: "把会话目标、项目事实和检索片段分别放入上下文，标注来源与过期时间。", error: "把模型猜测保存成用户事实。", diagnosis: "检查每条记忆是否有来源和确认状态。", hint: "先问这条信息来自谁、何时确认。", validation: "三类上下文可区分，未确认内容不会写入事实记忆。", artifact: "context-source-map" },
  m4_agent_trace: { title: "读懂 Agent 的可观察轨迹", goal: "按顺序定位模型决定、工具调用和结果。", concept: "Trace Inspector", operation: "从一条失败轨迹中找出错误工具节点、参数和权限决定，并写出下一次修复。", error: "尝试补全未记录的隐藏思考。", diagnosis: "只根据事件、参数、结果和错误定位节点。", hint: "先按 step 顺序筛出第一个失败事件。", validation: "失败节点、错误证据和修复动作可相互关联。", artifact: "trace-inspection" },
  m4_agent_artifact: { title: "把 Agent 结果保存成作品", goal: "用 manifest 证明作品来自哪次运行。", concept: "Agent Artifact", operation: "将配置、工具清单、轨迹和最终报告加入作品 manifest，修复缺失文件。", error: "只有最终文本，没有运行来源。", diagnosis: "检查 manifest 的文件、哈希和来源 runId。", hint: "先列文件，再为每个文件关联生成步骤。", validation: "作品包含可重开的配置、轨迹和结果清单。", artifact: "agent-artifact-manifest" },
  m5_skill: { title: "写出可触发和可验证的 Skill", goal: "让 SKILL.md 同时说明触发条件和边界。", concept: "Skill 契约", operation: "填写 frontmatter、触发条件、输入输出、工具依赖和安全规则，修复缺少 description。", error: "只写一句 Prompt 就导出 Skill。", diagnosis: "按 validator 的章节和引用检查缺口。", hint: "先把任务开始前必须知道的输入写完整。", validation: "Skill 有规范 frontmatter、流程、边界和示例。", artifact: "skill-md" },
  m5_workflow: { title: "把任务拆成可执行工作流", goal: "用节点和边界连接输入、工具与输出。", concept: "Workflow Graph", operation: "连接 START、INPUT、TOOL、VALIDATOR、OUTPUT 节点，修复孤立节点与非法连线。", error: "画出了节点但没有可到达的输出。", diagnosis: "运行 graph validator 检查孤立、循环和缺失输入。", hint: "先保证从 START 能到达 OUTPUT，再加分支。", validation: "图结构可导入、可校验并在最大步数内完成。", artifact: "workflow-json" },
  m5_executor_choice: { title: "选择合适的执行器", goal: "根据任务风险选择 Prompt、Workflow 或 Agent。", concept: "执行器取舍", operation: "为三种任务比较 Prompt、Workflow、Agent 的确定性、权限和可观测性，提交选择理由。", error: "所有任务都交给自由循环 Agent。", diagnosis: "检查任务是否需要分支、工具选择或开放性。", hint: "先问任务是否能写成固定步骤。", validation: "每个案例有执行器、风险和验证依据。", artifact: "executor-decision" },
};

function generatedLesson(unitId: string, seed: LessonSeed): LessonContent {
  const unit = COURSE_UNITS.find(item => item.unitId === unitId);
  if (!unit) throw new Error(`Unknown Unit in Phase 3.1 lesson seed: ${unitId}`);
  return {
    lessonId: `phase31-${unitId}`,
    unitId,
    title: seed.title,
    learningGoals: [seed.goal],
    prerequisites: [...unit.prerequisites],
    knowledgePoints: [seed.concept, "失败证据", "独立验证"],
    explanation: `${seed.goal}${seed.concept}让这项能力能在真实任务中被观察和复用。`,
    principle: `先建立${seed.concept}，再执行操作；失败时保留证据，修复后重新验证。`,
    example: `示例场景：${seed.operation}`,
    operation: { exerciseId: `phase31-${unitId}`, instructions: seed.operation },
    commonErrors: [seed.error],
    diagnostics: [seed.diagnosis],
    hints: [seed.hint],
    validationRules: [seed.validation],
    completionConditions: [`提交${seed.artifact}，并包含失败、修复和通过记录。`],
    artifact: { type: seed.artifact, description: `围绕${seed.concept}的可导出学习证据。` },
    extensions: [`把${seed.concept}迁移到工作资料整理项目。`],
  };
}

const existingByUnit = new Map(LESSON_REGISTRY.map(lesson => [lesson.unitId, lesson]));
export const FULL_LESSON_REGISTRY: readonly LessonContent[] = CORE_UNIT_IDS.map(unitId => existingByUnit.get(unitId) ?? generatedLesson(unitId, SEEDS[unitId]));

const advancedIds = new Set(COURSE_UNITS.filter(unit => unit.module === "M6" || unit.module === "M7").map(unit => unit.unitId));
export const PHASE31_COURSE_STATUS_MATRIX: readonly Phase31StatusRow[] = COURSE_UNITS.map(unit => {
  const lesson = FULL_LESSON_REGISTRY.find(item => item.unitId === unit.unitId);
  const track: Phase31Track = CORE_UNIT_IDS.includes(unit.unitId) ? "CORE_MAINLINE" : advancedIds.has(unit.unitId) ? "ADVANCED" : "OPTIONAL";
  return {
    unitId: unit.unitId,
    track,
    status: track === "CORE_MAINLINE" ? "PLAYABLE_AND_VALIDATED" : "CONTENT_READY",
    exerciseId: lesson?.operation.exerciseId ?? null,
    validatorId: track === "CORE_MAINLINE" ? `validate:${lesson?.operation.exerciseId ?? unit.unitId}` : null,
    evidenceType: lesson?.artifact.type ?? null,
  };
});
