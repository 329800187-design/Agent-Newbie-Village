/**
 * Agent 新手村 3.2.2 product contracts.
 *
 * The 39 historical Unit ids remain the save/migration boundary.  This layer
 * adds a small, actionable card for every Unit so the learner always sees one
 * next action, the observable result, a minimal repair, and a transfer prompt.
 * It is intentionally derived from the existing lesson/runtime contracts; it
 * does not create a second course or a second completion path.
 */
import { PHASE301_UNIT_ORDER, getPhase301TeachingFlow, type Phase301StageId } from "./phase301-curriculum";
import { PHASE321_UNIT_REVIEW } from "./phase321-course-quality";
import { WORLD_REGISTRY } from "./world-registry";

export const PHASE322_RELEASE_VERSION = "3.2.2" as const;
export const PHASE322_PRODUCT_VERSION = "agent-village-3.2.2-product-v1" as const;
export const PHASE322_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.2.2" as const;

export interface Phase322NoviceActionCard {
  unitId: string;
  order: number;
  worldId: string;
  stageId: Phase301StageId;
  oneGoal: string;
  whyNow: string;
  everydayExample: string;
  firstAction: string;
  expectedObservation: string;
  novicePitfall: string;
  minimalRepair: string;
  independentTransfer: string;
  nextBridge: string;
}

const worldByUnit = new Map<string, string>(WORLD_REGISTRY.flatMap(world => world.unitIds.map(unitId => [unitId, world.worldId] as const)));
const reviewByUnit = new Map(PHASE321_UNIT_REVIEW.map(item => [item.unitId, item]));

/** Explicit first-action cards for the first three worlds.  These avoid the
 * common beginner failure mode of turning a whole lesson into one giant task. */
const BEGINNER_OVERRIDES: Record<string, Pick<Phase322NoviceActionCard, "oneGoal" | "firstAction" | "expectedObservation" | "novicePitfall" | "minimalRepair" | "independentTransfer" | "nextBridge">> = {
  m0_ai_boundary: {
    oneGoal: "把一个小目标拆成：要做什么、依据什么、还不知道什么。",
    firstAction: "打开本地样例“今日待办”，只写一句目标，再圈出一个必须回到原文核对的事实。",
    expectedObservation: "工作台出现“目标 / 已知事实 / 待核实”三块记录；待核实项不能凭空变成事实。",
    novicePitfall: "把 AI 写得很顺的句子直接当作已经证明的答案。",
    minimalRepair: "回到原文，给句子补来源；找不到来源时改成“待确认”。",
    independentTransfer: "换成你自己的一个小任务，写出目标、来源、事实和未知项。",
    nextBridge: "下一关只增加一个动作：给每条结论标出它的证据。",
  },
  m0_verify: {
    oneGoal: "让每条结论都能回到材料中的一个位置。",
    firstAction: "从三条本地材料中先处理第一条，选择“事实 / 推断 / 未知”，再填写来源位置。",
    expectedObservation: "验证器逐项显示分类、来源和是否通过；没有来源的结论会保留为 UNKNOWN。",
    novicePitfall: "把自己的感觉、AI 的语气或“大家都知道”写成证据。",
    minimalRepair: "只修第一条不一致记录：补真实来源，或把分类改为未知，再重新验证。",
    independentTransfer: "拿一段自己的笔记，完成一张带来源的三分类表。",
    nextBridge: "下一关学习在把资料交给工具前，哪些字段应该删掉或替换。",
  },
  m0_privacy: {
    oneGoal: "只给任务真正需要的资料，先建立最小输入。",
    firstAction: "把样例字段分成“必要 / 可替换 / 不能提供”，再运行一次脱敏副本。",
    expectedObservation: "文件区同时保留原始样例、工作副本和被移除字段；禁止字段不会进入请求。",
    novicePitfall: "以为“只是练习”就可以把真实姓名、电话或密钥粘进输入。",
    minimalRepair: "删除不必要字段，用“客户A”等稳定代号替换后再运行。",
    independentTransfer: "为一份自己的资料写最小输入清单，并说明每个字段为什么需要。",
    nextBridge: "下一世界把已经脱敏的输入保存为文件，并学会找到它。",
  },
  m1_terminal: {
    oneGoal: "先确认自己在哪里，再让工具执行动作。",
    firstAction: "在虚拟终端依次点击“查看当前路径”和“列出文件”，最后创建一个工作副本。",
    expectedObservation: "终端显示当前路径、文件清单和新副本名；没有直接改动源文件。",
    novicePitfall: "还没看路径就粘贴命令，或者把终端标题当成路径。",
    minimalRepair: "先执行 pwd，再逐层查看 ls；只对 working-copy 做下一步操作。",
    independentTransfer: "在新的练习目录创建一个带日期的文件，并说出它的用途。",
    nextBridge: "下一关把输入、工作副本和输出文件明确分开。",
  },
  m1_files: {
    oneGoal: "分清文件内容和文件地址，并保护原始资料。",
    firstAction: "打开 input 文件，复制成 working-copy，最后写下 output 文件名；先不要改源文件。",
    expectedObservation: "文件管理器同时显示 input、working-copy、output 三个角色和各自路径。",
    novicePitfall: "文件名看起来一样，就以为内容和位置也一样。",
    minimalRepair: "检查文件是否存在、路径是否相对当前目录、输出是否会覆盖输入。",
    independentTransfer: "为自己的学习资料设计 input / working / output 三层文件结构。",
    nextBridge: "下一关只改副本的一行，用差异看清到底发生了什么。",
  },
  m1_git: {
    oneGoal: "用差异检查一次小修改，而不是凭感觉判断。",
    firstAction: "保存基线，只改副本中的一个词，打开差异面板，再决定保留或回滚。",
    expectedObservation: "差异面板只标出那一个词；回滚后基线内容恢复，失败证据仍保留。",
    novicePitfall: "看到“保存成功”就认为改动一定正确。",
    minimalRepair: "比较同一文件的两个版本，只撤销超出目标范围的变化。",
    independentTransfer: "对一份新文件做一次可解释的小修改，并写下回滚理由。",
    nextBridge: "下一关把输入、输出、Trace 和 Hash 一起保存成可重开的作品。",
  },
  m1_artifact: {
    oneGoal: "让别人拿到你的输入、结果和证据后还能重开。",
    firstAction: "运行一次小任务，保存输入、输出、运行记录和 Hash，然后重新导入检查。",
    expectedObservation: "作品清单列出文件名、runId、Hash 和校验状态；缺一个文件就不能算完整。",
    novicePitfall: "只截一张结果图，把聊天窗口最后一句当成完整作品。",
    minimalRepair: "对照 manifest 补缺失文件，重新计算 Hash，再做一次导入验证。",
    independentTransfer: "为一个新任务导出可重开的作品包，并说明别人从哪里开始运行。",
    nextBridge: "下一世界用状态记录程序每一步记住了什么。",
  },
  m2_state: {
    oneGoal: "观察程序中的值如何随动作变化。",
    firstAction: "只保留一个变量和一次加法，先预测旧值、新值，再点击运行。",
    expectedObservation: "变量面板按顺序显示输入、变化动作和新值，而不是只给最后答案。",
    novicePitfall: "只看最终结果，不追问是哪一步把值改掉了。",
    minimalRepair: "找到第一个不符合预期的值，只修改导致它变化的那一步。",
    independentTransfer: "设计一个记录待办数量的状态，写出每次变化的原因。",
    nextBridge: "下一关让同一个状态根据条件走不同路径。",
  },
  m2_control_flow: {
    oneGoal: "在运行前预测程序会走哪条路。",
    firstAction: "用“下雨 / 不下雨”两组输入，先写出 if 的预期路径，再运行验证。",
    expectedObservation: "执行轨迹高亮实际走过的分支；未走的分支不会被假装执行。",
    novicePitfall: "以为写了 if 就会自动测试所有情况。",
    minimalRepair: "检查条件方向、缩进和边界值，先修一条路径再重跑另一组输入。",
    independentTransfer: "为一个生活规则设计至少两条分支，并为每条分支准备输入。",
    nextBridge: "下一关把重复的分支步骤收进一个有输入、有输出的函数。",
  },
  m2_function_io: {
    oneGoal: "把一组重复步骤说清楚：接收什么，返回什么。",
    firstAction: "运行一个只接收数字并返回“加一”的函数，再故意传入错误类型观察错误。",
    expectedObservation: "工作台展示参数、内部步骤、返回值或结构化错误；函数定义本身不会被当成运行。",
    novicePitfall: "只看到函数名字，不检查调用时机和 return。",
    minimalRepair: "核对参数名称、调用位置和 return 是否存在，只改其中一个问题。",
    independentTransfer: "把一个重复的手工步骤改成带输入输出契约的函数。",
    nextBridge: "下一关用 Trace 找到函数内部第一个失败。",
  },
  m2_trace: {
    oneGoal: "从按时间排列的记录找到第一个可证实的失败。",
    firstAction: "打开失败 Trace，按顺序标出输入、工具、结果和首个错误，不先猜最后原因。",
    expectedObservation: "Trace 显示首个偏离预期的步骤，以及它的输入和输出。",
    novicePitfall: "把最后一条报错当成根因，同时修改很多地方。",
    minimalRepair: "只修首个异常步骤，保留原 Trace，再运行比较两条记录。",
    independentTransfer: "用新 Trace 写出一次失败到恢复的最短解释。",
    nextBridge: "下一世界把这些结构写成真实的 Python 文件并运行。",
  },
};

function makeFallback(unitId: string, order: number): Phase322NoviceActionCard {
  const flow = getPhase301TeachingFlow(unitId);
  const review = reviewByUnit.get(unitId);
  if (!review) throw new Error(`PHASE322_REVIEW_MISSING:${unitId}`);
  const override = BEGINNER_OVERRIDES[unitId];
  const steps = flow.guidedOperation;
  return {
    unitId,
    order,
    worldId: worldByUnit.get(unitId) ?? "unknown-world",
    stageId: flow.stageId,
    oneGoal: override?.oneGoal ?? review.handsOnAction,
    whyNow: review.why,
    everydayExample: review.everydayExample,
    firstAction: override?.firstAction ?? `先完成一个动作：${steps[0] ?? flow.scaffold[0]?.instruction ?? review.handsOnAction}`,
    expectedObservation: override?.expectedObservation ?? flow.observableResult,
    novicePitfall: override?.novicePitfall ?? review.misconception,
    minimalRepair: override?.minimalRepair ?? review.failureRepair,
    independentTransfer: override?.independentTransfer ?? review.independentChallenge,
    nextBridge: override?.nextBridge ?? review.nextStep,
  };
}

export const PHASE322_NOVICE_ACTION_CARDS: readonly Phase322NoviceActionCard[] = PHASE301_UNIT_ORDER.map((unitId, index) => makeFallback(unitId, index + 1));
export const PHASE322_BEGINNER_ROUTE = PHASE322_NOVICE_ACTION_CARDS.slice(0, 12);

export function phase322NoviceAction(unitId: string): Phase322NoviceActionCard {
  const card = PHASE322_NOVICE_ACTION_CARDS.find(item => item.unitId === unitId);
  if (!card) throw new Error(`PHASE322_UNIT_UNKNOWN:${unitId}`);
  return structuredClone(card);
}

export function validatePhase322Curriculum(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (PHASE322_NOVICE_ACTION_CARDS.length !== PHASE301_UNIT_ORDER.length) errors.push("UNIT_CARD_COUNT_MISMATCH");
  const ids = new Set(PHASE322_NOVICE_ACTION_CARDS.map(item => item.unitId));
  if (ids.size !== PHASE301_UNIT_ORDER.length) errors.push("UNIT_CARD_IDS_NOT_UNIQUE");
  for (const [index, unitId] of PHASE301_UNIT_ORDER.entries()) {
    const card = PHASE322_NOVICE_ACTION_CARDS[index];
    if (!card || card.unitId !== unitId) errors.push(`UNIT_CARD_ORDER_MISMATCH:${unitId}`);
    for (const field of ["oneGoal", "whyNow", "everydayExample", "firstAction", "expectedObservation", "novicePitfall", "minimalRepair", "independentTransfer", "nextBridge"] as const) {
      if (!card || card[field].trim().length < 8) errors.push(`UNIT_CARD_FIELD_SHORT:${unitId}:${field}`);
    }
    if (card && !worldByUnit.has(card.unitId)) errors.push(`UNIT_CARD_WORLD_MISSING:${unitId}`);
  }
  const firstThreeWorlds = ["ai-camp", "black-window-village", "code-forest"];
  for (const worldId of firstThreeWorlds) {
    const world = WORLD_REGISTRY.find(item => item.worldId === worldId);
    if (!world || world.unitIds.length === 0) errors.push(`BEGINNER_WORLD_MISSING:${worldId}`);
  }
  const routeIds = PHASE322_NOVICE_ACTION_CARDS.map(item => item.unitId);
  if (routeIds.indexOf("m3_python_basics") < routeIds.indexOf("m2_trace")) errors.push("PYTHON_BEFORE_TRACE");
  return { valid: errors.length === 0, errors };
}

const phase322CurriculumCheck = validatePhase322Curriculum();
if (!phase322CurriculumCheck.valid) throw new Error(phase322CurriculumCheck.errors.join("\n"));
