import { COURSE_UNITS } from "./registry";
import type { LessonContent } from "./content-types";

export interface Phase32LessonContent extends LessonContent {
  why: string;
  agentUseCase: string;
  steps: string[];
  failureEvidence: string[];
  repairTask: string;
  challenge: string;
  ahaMoment: string;
  outcome: string;
  nextStep: string;
}

interface LessonDesign {
  unitId: string;
  title: string;
  why: string;
  goal: string;
  concept: string;
  explanation: string;
  principle: string;
  example: string;
  agentUseCase: string;
  operation: string;
  steps: string[];
  error: string;
  failureEvidence: string[];
  diagnosis: string;
  hints: string[];
  repair: string;
  challenge: string;
  validation: string;
  artifact: string;
  aha: string;
  outcome: string;
  next: string;
}

const design = (unitId: string, title: string, why: string, goal: string, concept: string, explanation: string,
  principle: string, example: string, agentUseCase: string, operation: string, steps: string[], error: string,
  failureEvidence: string[], diagnosis: string, hints: string[], repair: string, challenge: string,
  validation: string, artifact: string, aha: string, outcome: string, next: string): LessonDesign => ({
  unitId, title, why, goal, concept, explanation, principle, example, agentUseCase, operation, steps, error,
  failureEvidence, diagnosis, hints, repair, challenge, validation, artifact, aha, outcome, next,
});

const DESIGNS: readonly LessonDesign[] = [
  design("m0_ai_boundary", "把事实、推断和未知分开", "Agent 的第一项责任是不要把猜测包装成事实。", "给三条资料断言标出事实、推断或未知。", "AI 边界", "模型能重组文字，但不能凭空验证资料没有提供的事实。", "结论的强度不能超过证据的强度。", "周报说已收集两份反馈，不能推出所有用户都已确认。", "在 Agent 输出中把 unsupported claim 送入人工核验队列。", "编辑一张断言分类表并为每条断言附来源。", ["打开三条带来源的断言", "选择事实/推断/未知", "保存分类和来源"], "把推断直接标为事实。", ["分类与来源不一致", "未知项为空"], "回查每条断言的来源范围。", ["先找原文", "圈出绝对化词语", "保留待确认项"], "将无来源的结论改为未知并补确认动作。", "为一条新周报增加一条可验证事实。", "三条记录都有分类、来源和处理理由。", "boundary-claim-table", "你刚学会了让证据决定表达强度。", "断言分类表和核验队列", "下一关把边界写进 Prompt。"),
  design("m0_prompt_context", "用结构化上下文写 Prompt", "没有清晰输入输出契约，Agent 很难稳定复用。", "用目标、资料、结构和约束生成一次可追踪请求。", "Prompt 上下文", "Prompt Builder 把结构化字段组装为可读 Prompt 与确定性请求。", "每个控制变量都应能在结果或请求哈希中留下证据。", "只修改 format 时，字段集合保持一致而展示形态改变。", "为资料整理 Agent 固定目标、来源和输出 schema。", "填写目标、来源、字段、约束和格式并运行两次对照。", ["输入目标和来源", "添加四个输出字段", "分别运行 brief 与 table"], "切换格式时清空了输出结构。", ["OUTPUT_SCHEMA_MISSING", "两次请求哈希无法比较"], "检查 output_schema 是否非空以及 format 是否是唯一变量。", ["先填结构", "再换格式", "保存 requestHash"], "补齐 schema 后重新运行并比较语义哈希。", "增加一个约束，解释结果为何变化。", "两次运行均结构有效且 format 改变会产生确定性差异。", "prompt-context-evidence", "你刚学会了把上下文变成可检查的输入。", "可复现 Prompt 请求记录", "下一关核验输出是否有来源。"),
  design("m0_verify", "逐条核验 AI 输出", "生成成功不代表事实已经被证明。", "将输出字段检查和来源事实检查分成两步。", "验证边界", "结构验证检查格式，来源核验检查事实是否被资料支持。", "验证器只能证明它实际检查的条件。", "字段齐全但“所有反馈都已确认”仍可能与周报冲突。", "在 Agent 流程末尾加入人工可读的 source review。", "对一份简报标出通过字段、冲突事实和未知项。", ["查看结构检查", "定位事实来源", "记录通过或退回"], "用 VALIDATOR_PASS 代替事实审阅。", ["事实缺少来源", "冲突没有被记录"], "分别查看字段、来源和限定词。", ["先查结构", "再查原文", "保留冲突"], "将冲突断言改写为有来源的表达。", "找出一条没有冲突但仍需人工确认的说法。", "审阅记录含字段检查、来源和修订决定。", "source-review-record", "你刚学会了结构正确与事实可靠是两件事。", "可追溯的来源审阅表", "下一关保护隐私边界。"),
  design("m0_privacy", "给上下文做最小披露", "资料进入模型前就决定了隐私风险的上限。", "把字段分为可用、需脱敏、禁止上传。", "最小必要披露", "只把完成目标必需的最少信息放入上下文。", "能删掉的敏感字段不应靠提示词补救。", "将身份证号替换为客户编号，保留与任务有关的订单状态。", "为 Tool 和 Agent 输入增加字段级权限。", "拖拽字段分类并写出脱敏动作。", ["查看字段卡片", "选择分类", "输入脱敏规则"], "把身份证号原样放入请求。", ["敏感字段未处理", "禁止字段进入 prompt"], "问每个字段是否影响任务结果。", ["先删减", "再脱敏", "最后核对"], "移除禁止字段并用稳定编号替代。", "为一个新字段说明为何可以使用或拒绝。", "分类完整且禁止字段不出现在请求中。", "privacy-decision-log", "你刚学会了在模型之前建立数据边界。", "字段分类与脱敏决策", "下一关画出 Agent 组件责任。"),
  design("m0_agent_map", "画出 Agent 的责任边界", "组件职责混在一起时，错误无法定位。", "把模型、工具、资料、验证器和作品连成数据流。", "组件边界", "模型做决策，工具执行，验证器检查，Artifact 保存可追溯结果。", "每个节点都应有明确输入、输出和失败证据。", "读取资料失败属于工具问题，不应被描述为模型思考。", "用组件图审查 Agent 是否越权或缺少验证。", "编辑六节点责任图并连出一次简报流程。", ["放置组件", "填写输入输出", "连接数据流"], "让模型节点直接写入用户文件。", ["节点没有输出", "写入没有审批"], "检查每条边的输入和输出。", ["先分职责", "再连数据", "最后加验证"], "把写入动作移到带审批的工具节点。", "增加一个失败节点并说明谁负责修复。", "六类组件职责明确，写入边界可观察。", "agent-boundary-map", "你刚学会了用边界减少调试范围。", "Agent 组件图", "下一世界学习终端和文件。"),
  design("m1_terminal", "在虚拟终端里定位文件", "路径是工具和作品之间最容易出错的契约。", "用 pwd、ls 和 cat 验证相对、绝对路径。", "路径解析", "相对路径从当前目录解析，绝对路径不受当前目录变化影响。", "先观察当前目录，再解释路径错误。", "进入 notes 后再执行 cat notes/weekly_updates.md 会多出一层目录。", "让 Agent 在调用文件工具前检查工作目录和目标路径。", "在虚拟终端创建目录、文件并修复一次路径错误。", ["查看当前目录", "创建 notes/weekly_updates.md", "切换目录并修复读取"], "把终端标题当作当前路径。", ["PATH_NOT_FOUND", "pwd 与目标不一致"], "比较报错路径和 pwd 的每一段。", ["先 pwd", "逐段 ls", "再读文件"], "使用正确相对路径和绝对路径各读一次。", "解释切换目录后两种路径为何不同。", "两种路径读取同一内容且保留失败记录。", "terminal-path-transcript", "你刚学会了让路径问题可复现。", "虚拟终端操作记录", "下一关保护源文件和工作副本。"),
  design("m1_files", "把源、草稿和交付分开", "文件职责清楚才能回查和撤销。", "创建 source、draft 和 output 三类文件并比对内容。", "文件边界", "源资料只读，草稿可以试改，输出是可交付副本。", "读入路径和写出路径分离，才能证明源资料没有被覆盖。", "notes/weekly_updates.md 不应被简报待办直接修改。", "让 Agent 的文件工具默认写入工作目录而非源目录。", "在虚拟文件系统里复制资料、编辑草稿并导出结果。", ["列出目录", "复制源文件", "修改草稿并写出"], "在源文件中直接加入结论。", ["SOURCE_CHANGED", "输出缺少来源"], "对照原始快照和当前内容。", ["先复制", "再编辑", "最后导出"], "恢复源文件并从草稿重新生成输出。", "新增一个来源文件并更新输出清单。", "源文件保持原文，草稿和输出路径独立。", "file-boundary-manifest", "你刚学会了用文件结构保护证据。", "源/草稿/交付文件清单", "下一关用 Git 记录变化。"),
  design("m1_git", "用差异保护一次修改", "没有基线就无法知道改动是否可回滚。", "创建基线、修改和差异记录。", "版本快照", "Git 差异是两个快照之间的可审阅变更，而不是最终文件的猜测。", "先保存基线，再做小改动，最后决定保留或回滚。", "将 brief.md 的一行标题修改后查看 diff。", "让 Agent 在产生 Artifact 前记录输入和配置版本。", "在虚拟 Git 实验中修改文件、查看差异并模拟回滚。", ["保存基线", "修改一行", "查看 diff 并回滚"], "直接覆盖唯一版本。", ["DIFF_EMPTY", "ROLLBACK_TARGET_MISSING"], "确认基线快照和当前快照都存在。", ["做一个小改动", "查看前后", "再决定"], "回到基线后重新应用有意修改。", "保留一次安全修改并写出回滚理由。", "差异能指向具体行和回滚目标。", "git-diff-record", "你刚学会了把改动变成可审阅证据。", "基线、差异和回滚记录", "下一关把运行结果导出为作品。"),
  design("m1_artifact", "为作品生成文件清单", "一个结果没有来源就很难复用或审阅。", "把输入、配置、结果和轨迹写入 Artifact Manifest。", "Artifact 追踪", "manifest 用文件哈希、runId 和来源关联一次运行的真实产物。", "作品清单必须能从文件反推出生成过程。", "同一语义结果可以有不同 runId，但文件哈希应可比较。", "让 Agent 交付前检查每个文件是否有来源和内容哈希。", "完成一次运行，预览并导出 manifest，再重新导入。", ["运行任务", "查看文件列表和哈希", "导出并校验清单"], "只保存最终文本。", ["FILE_HASH_MISSING", "RUN_LINK_MISSING"], "检查清单是否覆盖配置、输入、输出、trace。", ["列文件", "算哈希", "关联 runId"], "补齐缺失文件并重新导出。", "删除一个文件后观察导入为何失败。", "清单文件齐全、哈希正确、导入可验证。", "artifact-manifest", "你刚学会了让作品能被重新打开。", "可追溯作品清单", "下一世界学习状态与控制流。"),
  design("m2_state", "用事件解释状态变化", "用户看到的进度其实是事件投影，不是按钮颜色。", "从输入和事件推导 READY、FAILED、COMPLETED 状态。", "状态机", "状态由当前状态、事件和验证结果共同决定。", "同一事件重复到达不能重复加 XP 或覆盖更高状态。", "失败后重试会保留失败证据，但通过后才进入完成。", "用状态机保护 Agent 运行和审批流程的恢复一致性。", "编辑状态表，提交一条失败事件和一条修复事件。", ["选择初始状态", "应用事件", "查看状态与证据"], "点击运行后直接变成完成。", ["INVALID_TRANSITION", "DUPLICATE_EVENT"], "按事件顺序重放而不是看最后一帧。", ["先列事件", "再算状态", "最后授予奖励"], "删除伪造的完成事件并重新提交验证结果。", "增加重复事件，确认 XP 不增加。", "状态转换和幂等规则均有证据。", "state-transition-log", "你刚学会了把进度当作可重放数据。", "事件和状态投影记录", "下一关用分支和循环表达规则。"),
  design("m2_control_flow", "用逻辑积木走一遍流程", "流程可视化能让错误在执行前暴露。", "连接条件、循环和输出积木形成可执行路径。", "控制流", "分支选择下一节点，循环需要明确次数或终止条件。", "每条路径都必须能到达验证或输出。", "缺少金额的记录进入跳过分支而不会中止整个批次。", "把 Agent 的重试和停止条件画成可检查图。", "拖动积木模拟正常、坏输入和上限路径。", ["放置条件", "连接 yes/no", "执行三条输入"], "孤立积木仍被当作成功流程。", ["UNREACHABLE_NODE", "NO_STOP_CONDITION"], "从 START 逐步标记可达节点。", ["先连主线", "再加分支", "检查终点"], "为坏输入补一条明确的修复分支。", "增加第三次循环并说明何时停止。", "所有节点可达，所有路径有终点。", "logic-block-trace", "你刚学会了把控制流变成可观察路径。", "分支与循环执行图", "下一关定义函数输入输出。"),
  design("m2_function_io", "给函数写输入输出契约", "函数边界决定模块能否独立测试。", "为正常和错误输入返回结构一致的结果。", "函数 IO", "函数不只计算成功结果，也要为错误返回可检查信息。", "调用方不应靠解析打印文本判断函数是否成功。", "clean_record 返回 {ok,data} 或 {ok:false,error}。", "让 Tool Registry 用函数契约校验工具参数和结果。", "为一个清洗函数填写输入、正常返回和错误返回。", ["定义输入 schema", "运行正常样例", "运行坏样例"], "错误路径只打印不返回。", ["RETURN_SHAPE_MISMATCH", "ERROR_NOT_OBSERVABLE"], "比较两条返回路径的字段集合。", ["列输入", "列输出", "再处理错误"], "补齐结构化错误并重跑调用方。", "增加一个边界值并写出预期返回。", "成功和失败返回都可被机器检查。", "function-io-contract", "你刚学会了让模块用契约协作。", "函数调用与错误记录", "下一关追踪多步执行。"),
  design("m2_trace", "按轨迹定位第一个失败", "复杂任务的最终错误常常不是根因。", "从事件序列中找出第一个异常节点和修复动作。", "执行轨迹", "Trace 是按顺序记录的可观察事件，不包含未记录的隐藏思考。", "修复应针对第一个可证实的失败，而不是最后一条报错。", "参数校验失败先于工具超时，前者是首个根因。", "用 Trace Inspector 解释 Agent 和 Workflow 的失败。", "标记一条轨迹的节点、输入、错误和重试。", ["按时间排序", "找首个失败", "记录修复并重试"], "从最终输出猜测隐藏原因。", ["TRACE_ORDER_INVALID", "FIRST_FAILURE_UNMARKED"], "检查 step、tool_call 和 error 的顺序。", ["先找第一处错", "保留原证据", "只改一处"], "修复首个失败节点后重新运行。", "让第二个节点也失败，说明为何先修第一个。", "首个失败、诊断、修复、重试可关联。", "trace-repair-log", "你刚学会了把调试从猜测变成重放。", "带修复的执行轨迹", "进入 Python 花园。"),
  design("m2_c_elective", "用 C 语言矿山看内存边界", "了解另一种语言的边界有助于读懂工具实现。", "识别指针示意图中的安全和危险访问。", "C 语言内存", "本选修只做图示模拟，不执行真实本地代码。", "先确认所有权和边界，再讨论访问。", "数组长度为 3 时访问下标 3 已经越界。", "阅读底层 SDK 或 Worker 接口时识别边界风险。", "在内存图上标记合法区间并修复一个越界箭头。", ["查看数组边界", "选择合法访问", "提交修复"], "把相邻内存当作当前数组。", ["OUT_OF_BOUNDS", "OWNER_UNKNOWN"], "先读长度再判断下标。", ["从 0 数", "画出上界", "不猜地址"], "将越界访问改为显式错误。", "给一个新的数组长度画边界。", "所有访问都在合法范围并有理由。", "c-memory-boundary", "你刚学会了在不运行危险代码时理解边界。", "C 语言边界示意图", "跳过选修也不阻塞 Python 主线。"),
  design("m3_python_basics", "让变量类型表达数据含义", "类型错误会让后续清洗和计算悄悄失真。", "用数字、字符串和布尔值表达三种字段。", "变量与类型", "Python 变量保存值，类型决定可执行的操作。", "先确认字段语义，再决定转换方式。", "金额应是数字，订单编号可以是字符串。", "在数据 Agent 中先做输入类型检查。", "编辑变量并运行真实 Python，观察 stdout 和类型。", ["写入三种变量", "打印 type", "计算金额"], "把金额写成带引号的字符串。", ["TYPE_MISMATCH", "CALCULATION_ERROR"], "检查输出类型和运算符。", ["先看 type", "再转换", "重跑计算"], "把金额转换为数字并保留原始文本。", "增加一个缺失金额记录并定义处理结果。", "类型与用途匹配，计算结果可复现。", "python-type-check", "你刚学会了让数据类型服务于业务含义。", "Python 类型运行记录", "下一关校验 JSON 契约。"),
  design("m3_data_json", "用 JSON 表达数据契约", "工具之间交换的是结构，不是人类猜得懂的文本。", "编辑可解析且满足 schema 的 JSON。", "JSON 契约", "JSON 语法和业务 schema 是两道不同的检查。", "先解析语法，再验证字段、类型和必填约束。", "单引号可能让 JSON 解析失败，即使人眼看得懂。", "让 Tool Calling 以 JSON schema 约束参数。", "修复一份订单 JSON 并通过真实 schema validator。", ["编辑 JSON", "解析", "检查必填字段"], "只检查 JSON.parse 成功。", ["JSON_PARSE_ERROR", "SCHEMA_REQUIRED_MISSING"], "区分语法错误和结构错误。", ["先解析", "再 schema", "最后业务检查"], "补齐缺失字段并重新验证。", "把 amount 改成字符串，观察类型检查。", "语法、类型和必填字段均通过。", "json-schema-evidence", "你刚学会了把数据格式变成契约。", "JSON 编辑与验证报告", "下一关用控制流批量处理。"),
  design("m3_python_control_flow", "让坏记录不阻断批处理", "真实资料总会有缺失值，流程要能记录并继续。", "用循环、条件和累计值处理多条记录。", "Python 控制流", "循环处理集合，条件决定一条记录的路径，累计变量保存批次状态。", "局部坏数据应产生局部证据，而不是吞掉整个批次。", "缺金额记录进入 warnings，其他有效记录继续统计。", "在 Agent 工具中把 warnings 作为输出而不是隐藏日志。", "运行 Python 批处理并查看有效结果与 warnings。", ["遍历记录", "跳过缺失值", "输出统计"], "遇到第一条坏记录就停止。", ["BATCH_ABORTED", "WARNING_DROPPED"], "检查异常路径是否更新 warnings。", ["先分支", "再累计", "保留警告"], "修改循环让坏记录被记录后继续。", "增加重复记录并决定是否去重。", "有效结果、警告和继续执行证据齐全。", "python-control-flow", "你刚学会了让批处理既诚实又有韧性。", "批处理轨迹和警告表", "下一关封装工具函数。"),
  design("m3_tool_function", "把规则封装成可调用工具", "工具必须有清晰参数和可检查结果。", "定义函数 schema、执行逻辑和错误输出。", "工具函数", "函数是 Tool 的最小实现，schema 负责输入边界，结果负责输出契约。", "工具不能只返回一句 completed，应返回可验证数据。", "clean_record 既能返回 clean record，也能返回 field_missing。", "把纯函数注册为 Agent 可调用工具。", "编辑函数并通过正常、缺字段和错误输入。", ["定义参数", "运行正常输入", "运行错误输入"], "参数错误被静默转换。", ["INVALID_INPUT", "ERROR_NOT_STRUCTURED"], "查看 schema 和错误对象字段。", ["先限制输入", "再执行", "结构化错误"], "补齐错误分支并更新测试。", "让 Agent 选择该工具并记录调用参数。", "成功和错误输出都满足契约。", "tool-function-contract", "你刚学会了用函数边界连接 Agent 和代码。", "工具函数契约", "下一关串成脚本。"),
  design("m3_script", "把处理步骤编排成脚本", "脚本让一次手动操作变成可重放流程。", "让读取、清洗、统计、写出按安全顺序执行。", "脚本入口", "脚本把数据流和控制流固定下来，并为每一步留下状态。", "原始输入不可覆盖，输出应写到独立路径。", "先读 input/transactions.csv，再写 cleaned.csv。", "为 Agent 提供可审计的本地处理脚本。", "编辑脚本步骤并运行虚拟文件系统中的输入。", ["读取输入", "处理记录", "写出输出"], "把输出写回输入文件。", ["INPUT_OVERWRITTEN", "STEP_ORDER_INVALID"], "检查输入和输出路径以及 trace 顺序。", ["先保护输入", "再生成临时结果", "最后写出"], "改用独立输出路径并重跑。", "增加一个输出字段并更新 README。", "输入保持不变，输出和步骤顺序正确。", "script-run-plan", "你刚学会了用脚本把操作变成流程。", "可重放脚本运行计划", "下一关理解运行环境。"),
  design("m3_runtime", "读懂运行时状态", "部分输出不等于任务成功。", "区分成功、失败、超时和部分输出。", "运行时边界", "状态、stdout、stderr、耗时和结果完整性共同描述一次运行。", "先判断 status，再读取输出内容。", "超时后有 stdout 不代表结果完整。", "为 Agent 设置 maxSteps、timeout 和失败策略。", "运行成功、错误和超时三个 Python fixture。", ["设置限制", "运行样例", "比较状态证据"], "看到一行输出就标记成功。", ["STATUS_MISREAD", "PARTIAL_OUTPUT_ACCEPTED"], "同时看 status、stderr 和文件快照。", ["先状态", "再输出", "最后完整性"], "撤销部分输出的完成标记并重跑。", "把 timeout 缩短，观察 Worker 是否干净重启。", "三种状态都可区分并有结束原因。", "runtime-status-report", "你刚学会了不把部分结果当完成。", "运行时状态报告", "下一关根据错误证据调试。"),
  design("m3_debug", "用最小修改修复 Python 错误", "一次改太多地方会丢失根因证据。", "从行号、stderr 和输入值定位并修复一处错误。", "调试循环", "调试是复现、假设、最小修改、验证的闭环。", "每次修复只改变一个可解释的变量。", "把 `amounts.append` 的变量名错误修正后重新运行。", "让 Agent 读取错误证据而不是猜测修复。", "打开失败脚本，定位行号并提交一次修复。", ["复现错误", "读取行号", "修改一处并回归"], "一次改三处导致结果变化无法解释。", ["LINE_NOT_REPRODUCED", "FIX_SCOPE_TOO_LARGE"], "比较修复前后的单一差异。", ["先复现", "定位行", "小步修改"], "撤销多余改动，只保留根因修复。", "故意引入第二个错误并说明修复顺序。", "失败和成功运行都保留，差异可解释。", "debug-repair-record", "你刚学会了让调试成为证据循环。", "Python 修复记录", "下一关理解 HTTP API 契约。"),
  design("m3_http_api", "同时检查请求和响应", "API 错误可能发生在请求、状态码或响应结构。", "编辑一个虚构 API 的请求与响应契约。", "HTTP API", "HTTP method/path/body 和 response status/schema 是不同层次的约束。", "200 只说明传输成功，不说明业务结果正确。", "字段名拼错时服务可能返回 400 或结构化错误。", "把 API Tool 的输入输出 schema 交给 Validator。", "在本地 API fixture 中修复 method、body 和响应字段。", ["编辑请求", "读取状态码", "校验响应 JSON"], "只看 200 状态码。", ["REQUEST_SCHEMA_ERROR", "RESPONSE_FIELD_MISSING"], "分开检查请求契约、状态和响应 schema。", ["先 method/path", "再 body", "最后 response"], "补齐字段并保留错误响应。", "为另一个状态码写出处理策略。", "三层契约都被验证并写入 trace。", "api-contract-report", "你刚学会了把网络调用拆成可验证层。", "API 请求响应记录", "下一模块配置 Agent。"),
  design("m4_agent_model", "配置一个有边界的 Agent", "Agent 不是一段 Prompt，而是目标、输入、输出和限制的组合。", "编辑 Agent 配置并运行一个确定性任务。", "Agent 配置", "配置决定模型可做什么、工具能做什么以及何时停止。", "没有输出契约就无法判断运行是否成功。", "输入订单列表，输出字段化摘要，maxSteps=3。", "用 Builder 快速比较不同 Agent 配置的行为。", "编辑名称、目标、schema、工具和失败策略。", ["填写配置", "选择工具", "运行并查看结果"], "空目标也允许运行。", ["CONFIG_GOAL_MISSING", "OUTPUT_SCHEMA_MISSING"], "逐项检查配置是否影响运行结果。", ["先目标", "再输入输出", "最后权限"], "补齐输出字段并限制工具集合。", "改一个配置字段，比较 trace 差异。", "配置完整且运行结果随配置变化。", "agent-builder-config", "你刚学会了把 Agent 做成可审阅配置。", "Agent 配置和运行记录", "下一关学习工具调用。"),
  design("m4_tool_call", "按 Schema 调用工具", "工具选择和参数错误是 Agent 最常见的可观察失败。", "发现工具、选择工具并生成合法参数。", "Tool Calling", "Tool Registry 通过 name、input schema、permission 和 output schema 约束调用。", "先发现再调用，不能凭空猜工具名。", "calculate 需要 numbers 数组，不能传一串文本。", "让 Agent 在 trace 中展示工具选择和参数。", "从工具清单选择读取或计算工具并修复参数错误。", ["查看工具清单", "填写参数", "执行并查看返回"], "调用不存在的工具。", ["UNKNOWN_TOOL", "INVALID_INPUT"], "对照工具 schema 和 trace。", ["先发现", "再填参数", "最后执行"], "修正参数类型并重试。", "限制 Agent 只能使用读取工具。", "工具存在、参数有效、权限结果可解释。", "tool-call-trace", "你刚学会了把工具调用当作契约而非魔法。", "工具调用与返回轨迹", "下一关给循环设上限。"),
  design("m4_loop", "给 Agent 的循环设边界", "没有停止条件的 Agent 会把成本和风险放大。", "区分完成条件、重试和 maxSteps。", "有界循环", "每一步都要有可观察状态，达到完成条件或上限就停止。", "maxSteps 是安全护栏，不是完成证明。", "工具重复失败三次后应停止并报告原因。", "用 Runtime trace 检查 Agent 是否遵守步数上限。", "设计两步成功路径和超限失败路径。", ["配置完成条件", "运行成功路径", "运行超限路径"], "超限后伪造完成结果。", ["MAX_STEPS", "FALSE_COMPLETION"], "查看最后一个 stopped 事件和输出完整性。", ["先完成条件", "再上限", "不伪造"], "将超限状态保留为失败并提交修复。", "加入一次重试，比较 steps 和 retries。", "正常完成与超限停止可区分。", "bounded-agent-trace", "你刚学会了让循环可控而不是无限尝试。", "有界 Agent 轨迹", "下一关处理记忆与检索。"),
  design("m4_memory_rag", "区分记忆与检索资料", "把猜测当记忆会污染后续 Agent。", "为上下文记录来源、时间和确认状态。", "Memory 与 Retrieval", "记忆是持久化事实或偏好，检索是当前任务取回的资料片段。", "未确认信息可以用于提示，但不能自动成为事实。", "检索到的周报片段不等于用户已经确认的长期偏好。", "Context Builder 展示每层来源和 hash。", "写入 session/task/project 三类记忆并检索一次。", ["添加三类记录", "标记确认状态", "查看上下文"], "把模型生成的总结直接写入 project memory。", ["UNCONFIRMED_MEMORY", "SOURCE_MISSING"], "检查来源、scope 和 confirmed 字段。", ["先标来源", "再确认", "最后持久化"], "删除未确认记录并重新构建上下文。", "让同一句内容来自两个来源，处理冲突。", "上下文能区分记忆、检索和工具结果。", "memory-context-map", "你刚学会了给上下文标注可信边界。", "带来源的上下文视图", "下一关检查 Agent trace。"),
  design("m4_agent_trace", "从 Agent Trace 找到根因", "可观察轨迹是复现 Agent 行为的唯一可靠入口。", "定位模型决定、工具参数、结果和失败节点。", "Agent Trace", "Trace 只展示公开动作和观察，帮助比较不同配置的执行路径。", "不补全隐藏思考，只使用记录中的事件。", "错误参数出现在 tool_call 时，先修配置而不是猜模型原因。", "用 Trace Inspector 支持诊断、重试和评估。", "查看一条失败 Agent 运行并标记首个失败。", ["展开模型决定", "检查工具参数", "提交诊断"], "用最后输出解释所有中间行为。", ["TOOL_ARG_MISMATCH", "TRACE_GAP"], "按 step 顺序检查事件是否连续。", ["先模型决定", "再工具调用", "最后结果"], "修改工具参数并重跑同一输入。", "比较允许工具变化前后的两条 trace。", "失败节点和修复建议均来自可见事件。", "agent-trace-inspection", "你刚学会了用轨迹而不是想象调试 Agent。", "可审阅 Agent Trace", "下一关把结果变成作品。"),
  design("m4_agent_artifact", "导出可重开的 Agent 作品", "运行结果只有在配置和轨迹都保存时才可复用。", "生成包含配置、工具、轨迹和报告的作品清单。", "Agent Artifact", "Artifact 是一次运行的文件集合，不只是最后一段文字。", "manifest 中每个文件都要有内容和哈希。", "重新导入后仍能看到原始工具权限和失败证据。", "在项目交付前自动检查 artifact 完整性。", "从 Agent Builder 运行并导出、导入作品。", ["完成配置", "生成结果文件", "导出再导入"], "只导出最终答案。", ["ARTIFACT_FILE_MISSING", "HASH_MISMATCH"], "对照 manifest 所需文件清单。", ["列配置", "列 trace", "再算哈希"], "补齐缺失文件并重新生成 manifest。", "篡改导出文件，观察导入校验。", "作品可导出、可验证、可重新打开。", "agent-project-artifact", "你刚学会了让 Agent 结果成为真正作品。", "可导入 Agent 作品", "进入 Skill 与 Workflow。"),
  design("m5_skill", "编写有边界的 Skill", "Skill 是可复用的工作说明，不是只有一句 Prompt。", "编辑 frontmatter、触发器、输入输出、工具和安全规则。", "Skill 契约", "SKILL.md 需要让调用者知道何时触发、如何执行和何时拒绝。", "缺少边界的自动化说明会把风险交给调用者猜。", "资料整理 Skill 明确不发送外部网络请求。", "在 Skill Playground 中验证工具依赖和安全声明。", "创建 Skill、修复 validator 报错并运行 playground。", ["编辑 frontmatter", "添加触发条件", "运行并导出"], "只有正文没有 description。", ["FRONTMATTER_MISSING", "SAFETY_RULE_MISSING"], "按章节检查字段和工具依赖。", ["先身份", "再流程", "最后安全"], "补齐缺失章节后重新验证。", "为 Skill 增加一个失败示例。", "Validator 通过且导出包含 manifest 和辅助文件。", "skill-md-export", "你刚学会了把经验写成可执行契约。", "可运行 SKILL.md 作品", "下一关编排 Workflow。"),
  design("m5_workflow", "用图编辑器编排 Workflow", "固定步骤适合用可审阅图而不是自由循环。", "编辑节点、分支、循环、验证和输出。", "Workflow Graph", "Workflow 用图结构表达固定路径、分支和受控循环。", "画布和 Runtime 必须使用同一个图模型。", "条件节点 yes/no 和 loop body/next 不能混成一条 next。", "把资料整理拆成读取、生成、验证和输出节点。", "从模板开始修改图，校验、执行并查看 trace。", ["添加节点", "连接端口", "执行并看轨迹"], "节点可见但从 START 不可达。", ["UNREACHABLE_NODE", "INVALID_PORT"], "运行 graph validator 并检查每条边。", ["先主线", "再分支", "最后循环"], "修复端口连接后重新执行。", "把一个工具节点替换成 Validator。", "导入、导出、校验和执行使用同一 graph。", "workflow-graph-artifact", "你刚学会了把流程画成可运行结构。", "可编辑 Workflow 作品", "下一关选择合适执行器。"),
  design("m5_executor_choice", "选择 Prompt、Workflow 还是 Agent", "执行器选择决定可预测性、权限和调试成本。", "为三个任务选择执行器并说明取舍。", "执行器取舍", "Prompt 适合单次生成，Workflow 适合固定步骤，Agent 适合动态工具选择。", "先看任务结构，再决定自动化自由度。", "固定三步导出用 Workflow，比自由循环 Agent 更容易审阅。", "在架构评审中记录执行器和风险。", "比较三个案例并运行所选执行器。", ["阅读任务", "选择执行器", "查看结果和风险"], "所有任务都使用自由 Agent。", ["EXECUTOR_MISMATCH", "RISK_UNJUSTIFIED"], "检查是否需要分支、工具选择和开放性。", ["先问固定步骤吗", "再看风险", "最后选型"], "为固定任务改用 Workflow。", "为一个任务设计 Prompt 与 Workflow 的对照。", "每个选择都有结构、权限和验证依据。", "executor-decision-record", "你刚学会了用任务特征而不是潮流选技术。", "执行器选型记录", "下一关探索 MCP 协议。"),
  design("m5_mcp", "观察一次本地 MCP 协议交互", "协议边界决定工具能否被不同客户端复用。", "发现 tools、resources、prompts 并修复参数错误。", "MCP 协议", "本实验使用官方 SDK 的内存传输，不代表远程 MCP 服务。", "先协商能力，再发现和调用资源。", "tools/call 的参数错误应返回协议级错误。", "用协议 trace 审查 Agent 与服务器的契约。", "初始化本地实验 Server，完成一次 tools/call 和 resources/read。", ["初始化 client", "查看 capabilities", "修复参数并调用"], "把内存传输描述成远程服务。", ["MCP_INVALID_PARAMS", "CAPABILITY_MISSING"], "检查 initialize 和 schema。", ["先协商", "再发现", "最后调用"], "按照返回 schema 修正参数。", "查看 prompts/get 的完整消息序列。", "SDK 消息和错误响应均保留 trace。", "mcp-protocol-trace", "你刚学会了区分协议观察和产品想象。", "本地 MCP 实验记录", "这是选修，不阻塞主线。"),
  design("m5_multi_agent_elective", "让两个角色交接任务", "多 Agent 只有在交接契约清楚时才有价值。", "为规划者和执行者定义交接输入输出。", "多 Agent 协作", "角色拆分增加协调成本，必须用结构化 handoff 降低歧义。", "先证明单 Agent 不足，再引入第二个角色。", "规划者输出任务列表，执行者只接收列表和权限。", "审查多 Agent trace 中的角色边界。", "编辑两个角色的 handoff schema 并模拟一次交接。", ["定义角色", "填写交接", "检查结果"], "第二个 Agent 读取未授权的全部上下文。", ["HANDOFF_SCHEMA_ERROR", "CONTEXT_OVEREXPOSED"], "检查交接字段和允许上下文。", ["先最小交接", "再授权", "最后执行"], "删除多余上下文并重新交接。", "比较单 Agent 与双 Agent 的 trace 长度。", "交接字段、权限和结果均可验证。", "multi-agent-handoff", "你刚学会了协作不是简单叠加模型。", "角色交接记录", "这是选修，不阻塞主线。"),
  design("m6_eval_trace", "用测试集评价 Agent 轨迹", "没有测试集，修复一次可能破坏另一次。", "创建 case、预期、实际和逐项检查报告。", "Evals", "评价把输入、预期、输出、工具轨迹和 artifact 完整性放在一起比较。", "总分不能替代失败原因。", "输出字段正确但工具顺序违规，报告应分项失败。", "在每次 Agent 配置变更后运行回归集。", "新增两个 case，运行并查看每项检查。", ["创建 dataset", "运行 case", "查看失败原因"], "只展示一个总分。", ["CASE_DETAIL_MISSING", "FAILURE_REASON_MISSING"], "展开 exact、schema、tool、permission 和 artifact 检查。", ["先看 case", "再看单项", "最后总分"], "按建议修复一个失败项并重跑。", "增加一个工具顺序检查。", "每个 case 有输入、预期、实际、分项结果和建议。", "eval-case-report", "你刚学会了让质量变成可回归资产。", "可逐项审阅 Evals 报告", "下一关加入审批和护栏。"),
  design("m6_guardrail_approval", "让高风险工具先审批", "写入和外发必须由权限和审批共同保护。", "配置 guardrail、审批、拒绝和恢复路径。", "Guardrail 与 Approval", "权限决定能否调用，审批决定这次是否允许副作用。", "拒绝不是失败噪音，而是可恢复的状态。", "write_artifact 到达审批点时暂停并保存 checkpoint。", "在 Agent/Workflow 交付前展示即将发生的副作用。", "运行一次写入请求，拒绝后修改配置，再批准恢复。", ["配置写入工具", "观察暂停", "拒绝或批准"], "把用户没有批准的写入当成成功。", ["APPROVAL_REQUIRED", "SIDE_EFFECT_UNCONFIRMED"], "查看 tool permission、approval 和 checkpoint。", ["先停下", "再解释", "最后选择"], "拒绝写入后重新运行只读路径。", "添加一个只读替代工具。", "批准、拒绝、恢复和结果均可追溯。", "approval-decision-log", "你刚学会了把权限和用户选择分开。", "带审批的运行记录", "下一关处理运行时恢复。"),
  design("m6_runtime_ops", "从 Checkpoint 恢复运行", "页面刷新不应让用户丢失正在处理的任务。", "暂停、持久化、刷新、读取并恢复同一运行。", "Runtime Ops", "Checkpoint 是可序列化的状态契约，不应只存在 WeakMap 对象引用。", "恢复必须从已保存状态继续，而不是重新伪造完成。", "审批暂停后刷新页面，恢复时继续下一节点。", "为 Agent 和 Workflow 统一故障恢复接口。", "制造暂停，保存 checkpoint，重新加载并恢复。", ["运行到暂停", "保存并刷新", "读取并恢复"], "刷新后找不到 checkpoint。", ["CHECKPOINT_MISSING", "RESUME_STATE_INVALID"], "核对 runId、节点、输入和 trace。", ["先持久化", "再刷新", "最后恢复"], "补齐序列化字段后重新恢复。", "在恢复前修改配置，观察兼容性策略。", "刷新后能继续并完成，trace 不重复。", "runtime-resume-receipt", "你刚学会了把恢复当作数据而不是内存技巧。", "可恢复运行收据", "进入综合毕业路径。"),
  design("m7_capstone_brief", "分析毕业项目需求", "没有需求边界，工具和验证会不断漂移。", "把目标、输入、输出、限制和验收写成项目 brief。", "项目需求", "毕业项目先定义成功，再选择 Agent、Workflow 和工具。", "验收标准必须能映射到可观察证据。", "结构化简报项目把字段、来源、未知项和导出物写清楚。", "用 brief 作为 Agent Builder 和 Eval Dataset 的共同输入。", "从空白草稿完成项目 brief 并提交验收清单。", ["写目标", "列输入输出", "定义验收"], "直接打开已完成项目。", ["BRIEF_FIELD_MISSING", "ACCEPTANCE_UNTESTABLE"], "检查每项验收是否有结果或 artifact 证据。", ["先目标", "再边界", "最后验收"], "补充一个可机器检查的条件。", "为一个失败案例写出预期修复。", "brief 能指导后续配置和评估。", "capstone-brief", "你刚学会了先定义问题再搭建系统。", "可执行毕业项目 Brief", "下一关构建 Agent 和 Workflow。"),
  design("m7_capstone_build", "把需求构建成 Agent 工作流", "毕业项目需要把课程能力串成一个完整系统。", "配置 Agent、工具、Workflow、Eval 和 Artifact。", "综合构建", "构建阶段把需求拆成配置、执行、验证和导出四条证据链。", "每个组件都要能独立失败和修复。", "资料整理项目先读取，再生成，再校验，再请求审批导出。", "用统一运行时追踪 Agent 和 Workflow 的协作。", "从 brief 开始完成配置、运行、修复和评估。", ["配置 Agent", "编辑 Workflow", "运行并修复"], "只点击项目完成按钮。", ["BUILD_ARTIFACT_MISSING", "EVAL_NOT_RUN"], "查看配置、trace、eval 和 manifest。", ["先搭骨架", "再跑失败", "最后导出"], "根据失败证据完成最小修复。", "替换一个工具并重新跑回归集。", "构建作品包含完整配置、运行和评估证据。", "capstone-build-artifact", "你刚学会了把多个能力串成可审阅产品。", "毕业项目构建作品", "下一关做独立验收。"),
  design("m7_capstone_uat", "用独立挑战验收作品", "完成项目不等于能在新输入上复用。", "用未见过的输入和独立检查完成毕业验收。", "独立验收", "UAT 挑战使用新输入，验证能力是否迁移，而不是重复原样例。", "完成与掌握必须使用不同证据。", "同一 Agent 在新资料上仍能保留来源、审批和 artifact。", "用 Eval + 人工清单模拟发布前验收。", "导入项目，运行独立挑战，修复并导出验收报告。", ["导入作品", "执行新输入", "提交验收报告"], "用训练输入直接授予 Mastery。", ["INDEPENDENT_INPUT_REQUIRED", "MASTERY_EVIDENCE_REUSED"], "核对 challengeId、输入 hash 和 artifact。", ["换新输入", "独立运行", "再判掌握"], "使用新的运行 ID 和修复证据重新验收。", "解释一个未通过项为什么阻止毕业。", "独立输入、完整流程和报告均通过。", "capstone-uat-report", "你刚学会了把完成和能力掌握分开。", "毕业验收报告与成就", "毕业后进入扩展实验。"),
];

function toLesson(item: LessonDesign): Phase32LessonContent {
  const unit = COURSE_UNITS.find(candidate => candidate.unitId === item.unitId);
  if (!unit) throw new Error(`PHASE32_UNKNOWN_UNIT:${item.unitId}`);
  return {
    lessonId: `phase32-${item.unitId}`,
    unitId: item.unitId,
    title: item.title,
    why: item.why,
    learningGoals: [item.goal],
    prerequisites: [...unit.prerequisites],
    knowledgePoints: [item.concept, "失败证据", "独立验证"],
    explanation: item.explanation,
    principle: item.principle,
    example: item.example,
    agentUseCase: item.agentUseCase,
    operation: { exerciseId: `phase32-${item.unitId}`, instructions: item.operation },
    steps: [...item.steps],
    commonErrors: [item.error],
    failureEvidence: [...item.failureEvidence],
    diagnostics: [item.diagnosis],
    hints: [...item.hints],
    repairTask: item.repair,
    challenge: item.challenge,
    validationRules: [item.validation],
    completionConditions: [`提交 ${item.artifact}，并保留失败、修复和通过证据。`],
    artifact: { type: item.artifact, description: `${item.title}的可导出学习证据。` },
    ahaMoment: item.aha,
    outcome: item.outcome,
    nextStep: item.next,
    extensions: [item.next],
  };
}

export const PHASE32_LESSON_REGISTRY: readonly Phase32LessonContent[] = DESIGNS.map(toLesson);

const lessonIds = new Set(PHASE32_LESSON_REGISTRY.map(lesson => lesson.unitId));
if (lessonIds.size !== COURSE_UNITS.length) throw new Error("PHASE32_LESSON_REGISTRY_INCOMPLETE");
