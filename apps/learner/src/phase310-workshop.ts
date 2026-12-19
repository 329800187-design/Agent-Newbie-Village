import {
  PHASE310_FIRST_SUCCESS_STEPS,
  PHASE310_RUNTIME_ANATOMY_LABELS,
  PHASE310_WORKSHOP_TASKS,
  type Phase310WorkshopTask,
} from "../../../packages/course-schema/src";
import type { ProjectDraft, ProjectWorkspaceRun } from "../../../packages/learning-runtime/src";

const esc = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const pretty = (value: unknown, empty = "等待真实运行"): string => value === undefined || value === null || value === "" ? empty : esc(typeof value === "string" ? value : JSON.stringify(value, null, 2));

export interface Phase310WorkshopViewModel {
  task: Phase310WorkshopTask;
  draft: ProjectDraft;
  allSources: readonly { path: string; content: string }[];
  currentRun?: ProjectWorkspaceRun;
  previousRun?: ProjectWorkspaceRun;
  running: boolean;
  message: string;
  completedStepIds: readonly string[];
}

export function renderPhase310RuntimeAnatomy(run?: ProjectWorkspaceRun, testId = "runtime-anatomy"): string {
  const result = run?.result;
  const draft = run?.draft;
  const trace = result?.trace ?? [];
  const files = result?.files ? Object.keys(result.files) : [];
  const provider = result?.provider;
  const sourcePaths = Array.isArray(draft?.inputs.sources)
    ? (draft?.inputs.sources as Array<{ path?: unknown }>).map(source => String(source.path ?? "")).filter(Boolean)
    : [];
  const panels: Record<string, unknown> = {
    Input: draft ? { goal: draft.config.goal, sources: sourcePaths, format: draft.config.format } : undefined,
    Context: draft ? { outputSchema: draft.config.outputSchema, constraints: draft.config.constraints, fixtureCount: sourcePaths.length } : undefined,
    Decision: result ? { rule: "本地确定性教学规则：先验证资料路径，再按输出 Schema 生成结构化结果", provider: provider ? "LOCAL_DETERMINISTIC_TEACHING_SIMULATION" : "LOCAL_RUNTIME" } : undefined,
    Tool: result ? { tool: "PromptBuilder + MockProvider", purpose: "读取受控样例并生成可验证结构" } : undefined,
    Parameters: draft ? { goal: draft.config.goal, outputSchema: draft.config.outputSchema, constraints: draft.config.constraints, format: draft.config.format } : undefined,
    Execution: result ? { status: result.status, runId: provider?.runId ?? "project-run", projectRevision: result.projectRevision } : undefined,
    Output: result?.output,
    Memory: { read: [], write: [], note: "本任务没有自动把生成内容写入长期记忆；需要用户确认后再保存。" },
    Validation: result ? { status: result.status === "COMPLETED" ? "PASSED" : "FAILED", failureCode: result.failureCode, diagnosis: result.diagnosis } : undefined,
    Artifact: result ? { artifactHash: result.artifactHash, files } : undefined,
    Trace: trace,
  };
  return `<section class="runtime-anatomy" data-testid="${testId}"><div class="section-heading"><div><span class="eyebrow">AI 运行解剖仪</span><h3>每一步都能被看见</h3></div><span class="small">只展示公开事件、模拟规则和真实本地执行；不展示伪造的隐藏思考。</span></div><div class="runtime-anatomy__grid">${PHASE310_RUNTIME_ANATOMY_LABELS.map(label => `<details class="runtime-anatomy__step" data-anatomy-field="${testId === "runtime-anatomy" ? label.toLowerCase() : `${testId}-${label.toLowerCase()}`}"><summary><span>${label}</span><b>${result ? (label === "Validation" ? (result.status === "COMPLETED" ? "PASS" : "FAIL") : "已记录") : "等待"}</b></summary><pre>${pretty(panels[label])}</pre></details>`).join("")}</div></section>`;
}

function renderFirstSuccessSteps(completedStepIds: readonly string[]): string {
  const completed = new Set(completedStepIds);
  return `<ol class="first-success-steps" data-testid="first-success-steps">${PHASE310_FIRST_SUCCESS_STEPS.map((step, index) => `<li class="first-success-step ${completed.has(step.id) ? "is-complete" : ""}" data-first-success-step="${esc(step.id)}"><span>${completed.has(step.id) ? "✓" : index + 1}</span><div><strong>${esc(step.title)}</strong><p>${esc(step.action)}</p><small>${esc(step.evidence)}</small></div></li>`).join("")}</ol>`;
}

function renderSourceList(model: Phase310WorkshopViewModel): string {
  const selected = Array.isArray(model.draft.inputs.sources) ? new Set((model.draft.inputs.sources as Array<{ path?: unknown }>).map(source => String(source.path ?? ""))) : new Set<string>();
  return `<div class="workshop-sources" data-testid="workshop-source-list">${model.allSources.filter(source => !source.path.endsWith("output_template.md")).map(source => `<details class="workshop-source"><summary><label><input type="checkbox" data-workshop-source value="${esc(source.path)}" ${selected.has(source.path) ? "checked" : ""}>${esc(source.path.split("/").at(-1) ?? source.path)}</label><small>本地样例资料</small></summary><pre>${esc(source.content)}</pre></details>`).join("")}</div>`;
}

function renderTaskCatalog(selectedId: string): string {
  return `<section class="workshop-task-catalog" data-testid="workshop-task-catalog"><div class="section-heading"><div><span class="eyebrow">日常工作任务工坊</span><h3>把学到的方法带进真实工作场景</h3></div><span class="small">六类任务共用同一套输入 → 运行 → 验证 → 导出的工作台</span></div><div class="workshop-task-grid">${PHASE310_WORKSHOP_TASKS.map(task => `<button type="button" class="workshop-task-card ${task.id === selectedId ? "is-selected" : ""}" data-action="select-workshop-task" data-workshop-task-id="${task.id}"><span>${task.runtime === "WORK_BRIEF" ? "资料" : task.runtime === "PYTHON" ? "代码" : task.runtime === "RETRIEVAL" ? "检索" : "Agent"}</span><strong>${esc(task.title)}</strong><small>${esc(task.everydayGoal)}</small></button>`).join("")}</div></section>`;
}

function renderComparison(current?: ProjectWorkspaceRun, previous?: ProjectWorkspaceRun): string {
  if (!current || !previous) return `<section class="workshop-compare" data-testid="workshop-compare"><strong>第一次运行后，这里会出现对比</strong><p>修改目标、输出格式或资料后再次运行，系统会比较配置 Hash、输入 Hash、状态和文件。</p></section>`;
  const currentFiles = Object.keys(current.result.files).join("、") || "无文件";
  const previousFiles = Object.keys(previous.result.files).join("、") || "无文件";
  return `<section class="workshop-compare" data-testid="workshop-compare"><div class="section-heading"><div><span class="eyebrow">两次运行对比</span><h3>变化来自哪里？</h3></div><span class="status-pill">${current.result.projectConfigHash === previous.result.projectConfigHash ? "配置未变" : "配置已变"}</span></div><div class="comparison-grid"><div><strong>上一次</strong><p>状态：${esc(previous.result.status)}</p><p>配置 Hash：<code>${esc(previous.result.projectConfigHash ?? "未生成")}</code></p><p>输入 Hash：<code>${esc(previous.result.inputFixtureHash ?? "未生成")}</code></p><p>文件：${esc(previousFiles)}</p></div><div><strong>这一次</strong><p>状态：${esc(current.result.status)}</p><p>配置 Hash：<code>${esc(current.result.projectConfigHash ?? "未生成")}</code></p><p>输入 Hash：<code>${esc(current.result.inputFixtureHash ?? "未生成")}</code></p><p>文件：${esc(currentFiles)}</p></div></div></section>`;
}

export function renderPhase310Workshop(model: Phase310WorkshopViewModel): string {
  const goal = String(model.draft.config.goal ?? "整理会议记录、项目进展和每周更新，生成工作简报与待办清单");
  const outputSchema = Array.isArray(model.draft.config.outputSchema) && model.draft.config.outputSchema.length
    ? model.draft.config.outputSchema.join(",")
    : "summary,facts,unknowns,next_steps";
  const constraints = Array.isArray(model.draft.config.constraints) && model.draft.config.constraints.length
    ? model.draft.config.constraints.join("；")
    : "只使用资料事实；未知项必须标记；保留来源";
  const result = model.currentRun?.result;
  const artifactFiles = result?.files ? Object.keys(result.files) : [];
  return `<section class="daily-workshop" data-testid="daily-workshop"><div class="daily-workshop__hero"><div><span class="eyebrow">今日学习 · 第一次成功体验</span><h2>${esc(model.task.title)}</h2><p>${esc(model.task.everydayGoal)}</p></div><div class="offline-badge"><span></span>本地确定性教学模拟 · 不需要 API Key</div></div><div class="daily-workshop__why"><strong>为什么从这里开始？</strong><p>${esc(model.task.why)}</p><small>你会得到：${esc(model.task.artifact)}</small></div>${renderTaskCatalog(model.task.id)}<section class="first-success-contract" data-testid="first-success-contract"><div class="section-heading"><div><span class="eyebrow">8 个小步骤</span><h3>先做出结果，再理解 Agent</h3></div><span class="small">完成证据来自真实运行，不来自点一下按钮</span></div>${renderFirstSuccessSteps(model.completedStepIds)}</section><section class="workshop-editor" data-testid="workshop-editor"><div class="section-heading"><div><span class="eyebrow">第 ${model.task.runtime === "WORK_BRIEF" ? "1" : "2"} 步 · 受控资料工作区</span><h3>选择资料，写清楚要求</h3></div><span class="small">软件只读取你在这里选择的样例或授权文件</span></div><div class="workshop-editor__layout"><div><h4>1. 打开并选择资料</h4>${renderSourceList(model)}</div><div><h4>2. 设置整理要求</h4><label>目标<input data-workshop-field="goal" value="${esc(goal)}"></label><label>输出字段<input data-workshop-field="outputSchema" value="${esc(outputSchema)}"></label><label>处理规则<textarea data-workshop-field="constraints">${esc(constraints)}</textarea></label><label>输出格式<select data-workshop-field="format"><option value="brief" ${model.draft.config.format === "table" ? "" : "selected"}>工作简报（Markdown + JSON）</option><option value="table" ${model.draft.config.format === "table" ? "selected" : ""}>结构化表格（JSON + 表格）</option></select></label><div class="actions"><button type="button" data-action="run-workshop" ${model.running ? "disabled" : ""}>${model.running ? "运行中…" : "运行并生成本地文件"}</button><button type="button" class="secondary" data-action="export-workshop-config" ${model.currentRun ? "" : "disabled"}>导出可复用配置</button><button type="button" class="ghost" data-action="open-daily-agent">配置 Agent</button></div><p class="status-line" data-testid="workshop-status">${esc(model.message || (result ? `${result.status} · 已生成 ${artifactFiles.length} 个文件` : "READY · 先选择资料，再运行"))}</p></div></div></section>${result ? `<section class="workshop-result" data-testid="workshop-result"><div class="section-heading"><div><span class="eyebrow">实际运行结果</span><h3>检查、修改，再运行一次</h3></div><span class="status-pill">${esc(result.status)}</span></div><div class="workshop-result__grid"><div><h4>生成的本地文件</h4><ul>${artifactFiles.map(file => `<li><button type="button" class="link-button" data-action="download-workshop-file" data-workshop-file="${esc(file)}">${esc(file)}</button></li>`).join("")}</ul></div><div><h4>结果检查</h4><p>${result.status === "COMPLETED" ? "✓ 输出结构完整" : "✕ 运行未通过"}</p><p>${result.output ? "✓ 有结构化输出" : "○ 等待输出"}</p><p>${result.trace?.length ? `✓ ${result.trace.length} 条公开 Trace` : "○ 没有 Trace"}</p><p>来源映射：${result.files["source-map.json"] ? "已生成" : "未生成"}</p></div></div><details open><summary>工作简报预览</summary><pre class="workshop-preview">${pretty(result.files["brief.md"] ?? result.files["brief.json"], "运行后会显示 brief.md")}</pre></details></section>` : ""}${renderComparison(model.currentRun, model.previousRun)}${renderPhase310RuntimeAnatomy(model.currentRun)}</section>`;
}

export interface Phase310GrowthProfileModel {
  completedUnits: number;
  totalUnits: number;
  evidence: number;
  artifacts: number;
  projects: Array<{ title: string; status: string }>;
  nextAction: string;
}

export function renderPhase310GrowthProfile(model: Phase310GrowthProfileModel): string {
  const capabilities = [
    ["理解 AI 与 Agent", "能区分普通聊天、目标、工具和运行证据"],
    ["使用文件和程序", "能在受控工作区创建、运行和修改程序"],
    ["配置 Agent", "能设置目标、角色、工具、权限和停止条件"],
    ["设计 Workflow", "能编辑节点、连接、审批和恢复路径"],
    ["验证与修复", "能查看失败原因，做最小修改并重新运行"],
    ["导出自己的作品", "能用新输入独立验收，再导出可恢复 Bundle"],
  ];
  return `<section class="growth-profile" data-testid="growth-profile"><div class="section-heading"><div><span class="eyebrow">成长档案 · 证据驱动</span><h3>我现在能做什么？</h3></div><span class="small">能力状态来自运行证据、Artifact 和独立挑战</span></div><div class="growth-profile__summary"><div><strong>${model.completedUnits}/${model.totalUnits}</strong><span>主线 Unit</span></div><div><strong>${model.evidence}</strong><span>条运行证据</span></div><div><strong>${model.artifacts}</strong><span>个本地产物</span></div></div><div class="growth-capability-grid">${capabilities.map(([title, description], index) => `<article class="growth-capability" data-growth-capability="${index}"><span>${index + 1}</span><div><strong>${title}</strong><p>${description}</p><small>${index < 2 ? "基础阶段" : index < 5 ? "建造阶段" : "独立阶段"}</small></div></article>`).join("")}</div><section class="growth-projects"><h4>作品进度</h4>${model.projects.map(project => `<div><strong>${esc(project.title)}</strong><span>${esc(project.status)}</span></div>`).join("")}</section><p class="growth-next"><strong>下一步：</strong>${esc(model.nextAction)}</p></section>`;
}
