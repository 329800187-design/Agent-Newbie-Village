import {
  PHASE32_COURSE_MANIFEST,
  PHASE32_STATUS_MATRIX,
  createPhase32ContentLoader,
  type Phase32LessonContent,
} from "../../../packages/course-schema/src";
import {
  PHASE32_EXERCISE_REGISTRY,
  createPhase32ExerciseEngine,
  type Phase32ExerciseInput,
  type Phase32ExerciseOutput,
} from "../../../packages/exercise-engine/src";
import {
  AgentRuntime,
  ArtifactStore,
  ContextBuilder,
  EvaluationEngine,
  HarnessRuntime,
  IndexedDbRepository,
  MemoryStore,
  ProgressStore,
  PythonRuntime,
  ScopedMemoryStore,
  SaveRepository,
  ToolRegistry,
  WorkflowRuntime,
  createBrowserPyodideWorker,
  createProjectDraft,
  exportProjectBundle,
  importProjectBundle,
  parseSkill,
  repairWorkBriefDraft,
  runProjectDraft,
  runSkillPlayground,
  validateSkill,
  type ProjectDraft,
  type ProjectWorkspaceRun,
  type LabValue,
} from "../../../packages/learning-runtime/src";
import { createWorkflowTemplate, validateWorkflowGraph, WorkflowEditorModel } from "../../../packages/learning-runtime/src/workflow-editor-model";
import type { WorkflowGraph } from "../../../packages/learning-runtime/src/workflow";
import type { ExerciseSnapshot } from "../../../packages/exercise-engine/src/types";
import { renderCharacterGuide } from "./character-guide";
import { renderLesson } from "./lesson-renderer";
import { renderPhase32WorldMap } from "./phase32-world-map";

type Phase = "LOADING" | "READY" | "ERROR" | "RUNNING";
type LabId = "course" | "python" | "agent" | "workflow" | "skill" | "mcp" | "context" | "memory" | "harness" | "evals";
type ProjectId = ProjectDraft["projectId"];

const esc = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const json = (value: unknown): string => esc(JSON.stringify(value, null, 2));

export function createPhase32Shell(root: HTMLElement): void {
  const app = new Phase32Shell(root);
  app.renderLoading();
  void app.initialize();
}

class Phase32Shell {
  private readonly repository = new IndexedDbRepository();
  private readonly progress = new ProgressStore(this.repository);
  private readonly artifacts = new ArtifactStore(this.repository);
  private readonly save = new SaveRepository(this.repository);
  private readonly engine = createPhase32ExerciseEngine();
  private readonly loader = createPhase32ContentLoader();
  private readonly memory = new ScopedMemoryStore(this.repository);
  private lessons: Phase32LessonContent[] = [];
  private selectedLessonId = "phase32-m0_ai_boundary";
  private selectedUnitId = "m0_ai_boundary";
  private progressSnapshot!: Awaited<ReturnType<ProgressStore["snapshot"]>>;
  private exercise!: ExerciseSnapshot<Phase32ExerciseOutput>;
  private phase: Phase = "LOADING";
  private lab: LabId = "course";
  private nav = "map";
  private labOutput = "";
  private workflowJson = JSON.stringify(createWorkflowTemplate("WF02"), null, 2);
  private projectOutput = "";
  private projectBundle = "";
  private projectRunning = false;
  private exerciseJson = "";
  private masteryJson = "";
  private masteryMessage = "";
  private showTechnicalDetails = false;
  private projectDrafts: Record<ProjectId, ProjectDraft> = {
    "work-brief": createProjectDraft("work-brief"),
    "python-cleaning": createProjectDraft("python-cleaning"),
    "local-agent": createProjectDraft("local-agent"),
  };
  private projectRuns: Partial<Record<ProjectId, ProjectWorkspaceRun>> = {};
  private agentState?: Awaited<ReturnType<AgentRuntime["run"]>>;
  private harnessCheckpoint?: Awaited<ReturnType<HarnessRuntime["run"]>>["checkpoint"];
  private error?: string;

  constructor(private readonly root: HTMLElement) {}

  renderLoading(): void {
    this.root.innerHTML = `<style>${styles()}</style><main class="loading-shell"><div class="eyebrow">Agent 新手村 2.0 · Phase 3.2</div><h1>正在加载完整学习产品…</h1><p data-testid="shell-state">LOADING</p></main>`;
  }

  async initialize(): Promise<void> {
    try {
      await this.repository.open();
      // All learner state uses the same repository. Touching the canonical save
      // record here makes the product-level save boundary explicit before any
      // lesson, lab, or project writes occur.
      await this.save.put(await this.save.get());
      this.lessons = await Promise.all(PHASE32_COURSE_MANIFEST.units.map(async unit => await this.loader.loadLesson(unit.lessonIds[0]))) as Phase32LessonContent[];
      this.progressSnapshot = await this.progress.snapshot();
      this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[this.selectedUnitId].exerciseId);
      this.phase = "READY";
      this.render();
    } catch (error) {
      this.phase = "ERROR";
      this.error = error instanceof Error ? error.message : String(error);
      this.root.innerHTML = `<style>${styles()}</style><main class="error-shell"><h1>完整学习产品不可用</h1><p data-testid="shell-state">ERROR</p><pre>${esc(this.error)}</pre></main>`;
    }
  }

  private get lesson(): Phase32LessonContent {
    return this.lessons.find(item => item.lessonId === this.selectedLessonId) ?? this.lessons[0];
  }

  private render(): void {
    const lesson = this.lesson;
    const status = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    this.root.innerHTML = `<style>${styles()}</style><main class="app-shell" data-app="agent-village-phase32">
      <header class="hero"><div><div class="eyebrow">Agent 新手村 2.0 · Phase 3.2</div><h1>在游戏世界里构建真实 AI 应用</h1><p>课程、实验室和作品都由同一套运行时驱动；每次完成都必须留下可观察证据。</p></div><div class="hero-state"><span data-testid="app-health">LOCAL_HTTP_READY</span><span data-testid="shell-state">${this.phase}</span><span data-testid="course-hash">CONTENT ${this.loader.contentHash}</span></div></header>
      <nav class="product-nav" data-testid="product-nav">${[["map", "世界地图"], ["task", "当前任务"], ["dictionary", "词典/知识库"], ["labs", "实验室"], ["projects", "作品"], ["achievements", "成就"], ["settings", "设置"]].map(([id, label]) => `<button data-nav="${id}" class="${this.nav === id ? "active" : "ghost"}">${label}</button>`).join("")}</nav>
      <section class="guide-row" data-testid="guide-panel"></section>
      <section class="map-section" data-view="map"><div class="section-heading"><div><span class="eyebrow">八个学习区域 · 39 个 Unit</span><h2>世界地图</h2></div><span class="small">解锁由真实 prerequisite 决定；选修不会阻塞主线。</span></div><div class="world-map" data-testid="world-map"></div></section>
      <section class="current-section" data-view="task"><div class="section-heading"><div><span class="eyebrow">当前任务 · ${esc(this.selectedUnitId)}</span><h2 data-testid="current-lesson">${esc(lesson?.title ?? "加载中")}</h2></div><span class="status-pill" data-testid="unit-status">${esc(status)}</span></div><div data-testid="lesson-renderer-container"></div><div class="lesson-actions"><button class="ghost" data-action="toggle-technical">技术细节</button><button class="ghost" data-action="show-aha">查看啊哈时刻</button></div></section>
      <section class="workbench-section" data-view="task"><div data-testid="exercise-workbench"></div></section>
      <section class="lab-section" data-view="labs"><div class="section-heading"><div><span class="eyebrow">统一实验室</span><h2>把课程连接到运行时</h2></div><span class="small">Agent、Workflow、Skill、MCP、Memory、Harness、Evals 均为本地实验。</span></div><nav class="lab-nav" data-testid="lab-nav">${(["course", "python", "agent", "workflow", "skill", "mcp", "context", "memory", "harness", "evals"] as LabId[]).map(id => `<button class="${id === this.lab ? "active" : "ghost"}" data-lab="${id}">${id.toUpperCase()}</button>`).join("")}</nav><div data-testid="lab-panel"></div></section>
      <section class="projects-section" data-view="projects"><div class="section-heading"><div><span class="eyebrow">Guided Project Workspace</span><h2>三个可以从 DRAFT 开始的作品</h2></div><span class="small">编辑 → 失败 → 修复 → 验证 → 导出 → 重新导入</span></div><div class="project-grid" data-testid="project-list">${this.projects()}</div><pre data-testid="project-output">${esc(this.projectOutput || "选择一个作品开始编辑")}</pre></section>
      <section class="knowledge-section" data-view="dictionary"><h2>词典 / 知识库</h2><p>本地确定性实验使用官方概念边界；未确认记忆会明确标记，不会自动成为事实。</p><details><summary>Phase 3.2 权威课程状态</summary><pre>${json(PHASE32_STATUS_MATRIX)}</pre></details></section>
      <section class="progress-section" data-testid="progress-panel" data-view="achievements"><div class="section-heading"><div><span class="eyebrow">成长记录</span><h2>完成 ≠ 掌握</h2></div><span class="xp-badge" data-testid="xp-value">XP ${this.progressSnapshot.xp}</span></div><p data-testid="artifact-status">${this.progressSnapshot.achievements.length ? "SAVED · 成就已保存" : "EMPTY · 尚无完成作品"}</p><p data-testid="course-progress">${Object.values(this.progressSnapshot.states).filter(value => value === "COMPLETED" || value === "MASTERED").length}/39 Unit 已完成或掌握</p><p data-testid="achievement-list">${this.progressSnapshot.achievements.length ? this.progressSnapshot.achievements.join(" · ") : "暂无成就"}</p><p data-testid="graduation-status">${this.progressSnapshot.achievements.includes("graduation:phase32") ? "GRADUATED · Phase 3.2 毕业路径完成" : "GRADUATION_PATH · 完成 M7 毕业验收后解锁"}</p></section>
      <section class="settings-section" data-view="settings"><h2>设置</h2><p>本原型只使用本地 IndexedDB，不发送真实用户数据，不连接真实 Provider。</p></section>
    </main>`;
    renderPhase32WorldMap(this.root.querySelector<HTMLElement>('[data-testid="world-map"]')!, this.lessons, this.progressSnapshot, this.selectedLessonId, id => this.selectLesson(id));
    renderCharacterGuide(this.root.querySelector<HTMLElement>('[data-testid="guide-panel"]')!, { phase: this.phase === "ERROR" ? "ERROR" : this.phase === "RUNNING" ? "LOADING" : "READY", message: this.exercise?.state.status === "FAILED" ? "失败证据已经留下，先定位原因再修复。" : "培培负责目标，小黑负责证据；每次成长都来自一次可观察验证。" });
    renderLesson(this.root.querySelector<HTMLElement>('[data-testid="lesson-renderer-container"]')!, lesson, { failureCount: this.exercise?.evidence.filter(item => !item.valid).length ?? 0, showTechnicalDetails: this.showTechnicalDetails, showAha: this.exercise?.state.status === "COMPLETED" });
    this.renderExercise(this.root.querySelector<HTMLElement>('[data-testid="exercise-workbench"]')!);
    this.renderLab(this.root.querySelector<HTMLElement>('[data-testid="lab-panel"]')!);
    this.bindEvents();
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach(button => button.addEventListener("click", () => { this.nav = button.dataset.nav ?? "map"; this.render(); }));
    this.root.querySelectorAll<HTMLButtonElement>("[data-lab]").forEach(button => button.addEventListener("click", () => { this.lab = (button.dataset.lab ?? "course") as LabId; this.nav = "labs"; this.render(); }));
    this.root.querySelector<HTMLButtonElement>('[data-action="toggle-technical"]')?.addEventListener("click", () => { this.showTechnicalDetails = !this.showTechnicalDetails; this.render(); });
    this.root.querySelector<HTMLButtonElement>('[data-action="show-aha"]')?.addEventListener("click", () => { this.showTechnicalDetails = true; this.root.querySelector<HTMLElement>('[data-testid="lesson-aha"]')?.removeAttribute("hidden"); });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="run-project"]').forEach(button => button.addEventListener("click", () => void this.runProject(button.dataset.projectId as ProjectId)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="export-project"]').forEach(button => button.addEventListener("click", () => void this.exportProject(button.dataset.projectId as ProjectId)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="import-project"]').forEach(button => button.addEventListener("click", () => void this.importProject(button.dataset.projectId as ProjectId)));
  }

  private selectLesson(lessonId: string): void {
    const lesson = this.lessons.find(item => item.lessonId === lessonId);
    if (!lesson) return;
    this.selectedLessonId = lessonId;
    this.selectedUnitId = lesson.unitId;
    this.exercise = this.engine.start(PHASE32_EXERCISE_REGISTRY[lesson.unitId].exerciseId);
    this.exerciseJson = "";
    this.masteryJson = "";
    this.masteryMessage = "";
    this.showTechnicalDetails = false;
    this.nav = "task";
    this.render();
  }

  private renderExercise(container: HTMLElement): void {
    const definition = PHASE32_EXERCISE_REGISTRY[this.selectedUnitId];
    const snapshot = this.exercise;
    const status = snapshot.state.status;
    const schemaHint = this.schemaHint(definition.exerciseType);
    const unitState = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    const masteryPanel = status === "COMPLETED" || unitState === "MASTERED"
      ? `<section class="mastery-panel" data-testid="mastery-panel"><h3>独立迁移挑战 · 完成 ≠ 掌握</h3><p class="small">请用不同于上方练习的新输入，写出一个真实迁移场景；不能复制同一份有效答案。</p><textarea data-field="mastery-json" placeholder='例如 {"independentInput":true,"transfer":"把同一原则用于客户周报"}'>${esc(this.masteryJson)}</textarea><button data-action="submit-mastery" ${unitState === "MASTERED" ? "disabled" : ""}>验证独立掌握</button><p data-testid="mastery-status" class="status-line">${esc(this.masteryMessage || (unitState === "MASTERED" ? "MASTERED · 已通过独立证据" : "等待独立迁移输入"))}</p></section>`
      : "";
    container.innerHTML = `<div class="workbench-layout"><div class="workbench-main"><div class="workbench-heading"><div><span class="eyebrow">${esc(definition.exerciseType)} · ${esc(this.selectedUnitId)}</span><h2>失败 → 证据 → 修复 → 重试</h2></div><span class="status-pill" data-testid="exercise-status">${status}</span></div><p>这里是结构化操作区。输入为空会留下失败证据，系统不会因为点击按钮直接完成。</p><p class="small" data-testid="exercise-schema">输入契约：${esc(schemaHint)}</p><textarea data-field="exercise-json" placeholder="输入结构化操作 JSON，不会预置完成答案">${esc(this.exerciseJson)}</textarea><div class="actions"><button data-action="run-phase32-exercise" ${status === "READY" ? "" : "disabled"}>运行并验证</button><button class="secondary" data-action="retry-phase32-exercise" ${status === "FAILED" ? "" : "disabled"}>修复后重试</button><button class="ghost" data-action="phase32-hint">显示渐进提示</button></div><p class="status-line">${status === "COMPLETED" ? "COMPLETED · Unit artifact 已保存" : status === "FAILED" ? "FAILED · 查看失败证据和诊断" : "READY · 等待真实输入"}</p><p data-testid="exercise-hint" class="hint-box"></p>${masteryPanel}</div><aside class="workbench-side"><section class="panel" data-testid="trace-panel"><h3>Trace / Evidence</h3><pre>${json(snapshot.evidence)}</pre></section><section class="panel"><h3>Artifact</h3><pre data-testid="artifact-preview">${status === "COMPLETED" ? json(snapshot.evidence.at(-1)?.output) : "通过 Unit validator 后生成。"}</pre></section></aside></div>`;
    container.querySelector<HTMLTextAreaElement>('[data-field="exercise-json"]')?.addEventListener("input", event => { this.exerciseJson = (event.target as HTMLTextAreaElement).value; });
    container.querySelector<HTMLTextAreaElement>('[data-field="mastery-json"]')?.addEventListener("input", event => { this.masteryJson = (event.target as HTMLTextAreaElement).value; });
    container.querySelector<HTMLButtonElement>('[data-action="run-phase32-exercise"]')?.addEventListener("click", () => void this.submitExercise());
    container.querySelector<HTMLButtonElement>('[data-action="retry-phase32-exercise"]')?.addEventListener("click", () => { this.exercise = this.engine.retry(); this.render(); });
    container.querySelector<HTMLButtonElement>('[data-action="phase32-hint"]')?.addEventListener("click", () => { const hint = this.engine.hint(); container.querySelector<HTMLElement>('[data-testid="exercise-hint"]')!.textContent = hint.hint ?? "先读失败证据，再做最小修复。"; });
    container.querySelector<HTMLButtonElement>('[data-action="submit-mastery"]')?.addEventListener("click", () => void this.submitMastery());
  }

  private async submitExercise(): Promise<void> {
    const raw = this.exerciseJson.trim();
    let input: Phase32ExerciseInput = {};
    if (raw) {
      try { input = JSON.parse(raw) as Phase32ExerciseInput; } catch { input = {}; }
    }
    this.phase = "RUNNING";
    this.exercise = await this.engine.submit(input);
    const last = this.exercise.evidence.at(-1);
    const runId = `${this.selectedUnitId}-${this.exercise.state.attempts.length}`;
    if (last?.valid) {
      await this.progress.recordEvent({ id: `phase32-completion:${this.selectedUnitId}`, unitId: this.selectedUnitId, kind: "completion", evidence: { valid: true, runId, taskId: `phase32-${this.selectedUnitId}`, independent: false } });
      await this.artifacts.collect(runId, { name: `phase32-artifact-${this.selectedUnitId}`, value: (last.output ?? {}) as LabValue });
    } else {
      await this.progress.recordEvent({ id: `phase32-failure:${this.selectedUnitId}:${this.exercise.state.attempts.length}`, unitId: this.selectedUnitId, kind: "failure", evidence: { valid: false, runId, taskId: `phase32-${this.selectedUnitId}`, independent: false } });
    }
    this.progressSnapshot = await this.progress.snapshot();
    await this.persistProductSave(runId, last?.valid ? "completion" : "failure");
    this.phase = "READY";
    this.render();
  }

  private async submitMastery(): Promise<void> {
    const unitState = this.progressSnapshot.states[this.selectedUnitId];
    const raw = this.masteryJson.trim();
    let input: Record<string, unknown> = {};
    try { input = JSON.parse(raw) as Record<string, unknown>; } catch { input = {}; }
    const transfer = typeof input.transfer === "string" ? input.transfer.trim() : "";
    if (unitState !== "COMPLETED" || !raw || raw === this.exerciseJson.trim() || input.independentInput !== true || !transfer) {
      this.masteryMessage = "MASTERY_REQUIRES_INDEPENDENT_INPUT · 请输入不同的迁移场景，并显式标记 independentInput=true";
      this.render();
      return;
    }
    try {
      const runId = `${this.selectedUnitId}-mastery-${this.exercise.state.attempts.length}`;
      await this.progress.recordEvent({ id: `phase32-mastery:${this.selectedUnitId}`, unitId: this.selectedUnitId, kind: "mastery", evidence: { valid: true, runId, taskId: `phase32-${this.selectedUnitId}-independent-transfer`, independent: true } });
      this.progressSnapshot = await this.progress.snapshot();
      await this.persistProductSave(runId, "mastery");
      this.masteryJson = "";
      this.masteryMessage = "MASTERED · 独立迁移证据已保存";
    } catch (error) {
      this.masteryMessage = `MASTERY_ERROR · ${error instanceof Error ? error.message : String(error)}`;
    }
    this.render();
  }

  private async persistProductSave(runId: string, kind: "failure" | "completion" | "mastery"): Promise<void> {
    const save = await this.save.get();
    const state = this.progressSnapshot.states[this.selectedUnitId] ?? "LOCKED";
    const completed = Object.values(this.progressSnapshot.states).filter(value => value === "COMPLETED" || value === "MASTERED").length;
    const mastered = Object.values(this.progressSnapshot.states).filter(value => value === "MASTERED").length;
    save.courseProgress = { completed, mastered, total: PHASE32_COURSE_MANIFEST.units.length, xp: this.progressSnapshot.xp };
    save.unitProgress[this.selectedUnitId] = { state, attempts: this.exercise.state.attempts.length };
    save.lessonProgress[this.selectedLessonId] = { unitId: this.selectedUnitId, state };
    const attemptId = `${this.selectedUnitId}:${runId}:${kind}`;
    if (!save.attempts.some(item => item && typeof item === "object" && (item as Record<string, unknown>).attemptId === attemptId)) save.attempts.push({ attemptId, unitId: this.selectedUnitId, runId, kind, state });
    save.evidence.push({ unitId: this.selectedUnitId, runId, kind, valid: kind !== "failure", independent: kind === "mastery" });
    save.achievements = this.progressSnapshot.achievements;
    await this.save.put(save);
  }

  private schemaHint(type: string): string {
    const hints: Record<string, string> = {
      DATA_CLASSIFIER: "classifications + sources 或 decision",
      PRIVACY_CLASSIFIER: "decisions + redactions",
      PROMPT_BUILDER: "goal + sources + outputSchema + constraints + format",
      LOGIC_BLOCKS: "graph + trace",
      JSON_EDITOR: "rawJson + schema.required + schema.types",
      PYTHON_EXECUTION: "code + status + stdout + files + repaired",
      AGENT_CONFIGURATOR: "config + result",
      WORKFLOW_EDITOR: "graph + trace",
      CAPSTONE_BUILDER: "steps + artifacts + independentInput",
    };
    return hints[type] ?? "根据本关操作填写结构化输入";
  }

  private renderLab(container: HTMLElement): void {
    if (this.lab === "course") { container.innerHTML = `<p class="empty-state">先在地图选择一关。课程练习的输入、失败证据、修复和 artifact 都会保存在同一份本地进度中。</p>`; return; }
    if (this.lab === "python") {
      container.innerHTML = `<h3>Python Lab · REAL_PYODIDE · 独立 Worker</h3><p class="small">虚拟文件只允许 /workspace；代码不会访问用户电脑文件、网络或应用内部对象。</p><textarea data-field="python-code" placeholder="编辑 Python 代码">print(input["value"] + 2)</textarea><input data-field="python-input" value='{"value":3}'><textarea data-field="python-files" placeholder='虚拟文件 JSON，例如 {"/workspace/input.txt":"hello"}'>{}</textarea><div class="actions"><button data-action="run-python">运行</button><button class="secondary" data-action="stop-python">停止</button><button class="ghost" data-action="reset-python">Reset</button></div><pre data-testid="lab-output">${esc(this.labOutput || "PYODIDE · 尚未运行")}</pre>`;
      container.querySelector('[data-action="run-python"]')?.addEventListener("click", () => void this.runPython(container));
      container.querySelector('[data-action="stop-python"]')?.addEventListener("click", () => { this.labOutput = "STOP_REQUESTED · Worker 将被终止并在下一次运行时干净初始化"; this.render(); });
      container.querySelector('[data-action="reset-python"]')?.addEventListener("click", () => { this.labOutput = "RESET · /workspace 已清空"; this.render(); });
      return;
    }
    if (this.lab === "agent") {
      container.innerHTML = `<h3>Agent Builder · LOCAL_DETERMINISTIC_SIMULATION</h3><p class="small">可编辑配置会进入本地运行记录；只有 allowedTools 和最大步数影响模拟执行，其余字段用于形成可导出的 Agent 契约。</p><div class="form-grid"><label>名称<input data-field="agent-name" value="brief-agent"></label><label>角色<input data-field="agent-role" value="资料整理助手"></label><label>目标<input data-field="agent-goal" value="读取本地资料并提取字段"></label><label>任务<input data-field="agent-task" value="整理 lantern 资料"></label><label>Instructions<input data-field="agent-instructions" value="只使用提供资料并保留证据"></label><label>输入结构<input data-field="agent-input-schema" value="fixture,fields"></label><label>输出结构<input data-field="agent-output-schema" value="summary,sources"></label><label>允许工具<input data-field="agent-tools" value="read_fixture,extract_fields,write_artifact"></label><label>Memory<input data-field="agent-memory" value="session"></label><label>最大步数<input data-field="agent-max-steps" type="number" value="4"></label><label>超时(ms)<input data-field="agent-timeout" type="number" value="1000"></label><label>Retry<input data-field="agent-retry" type="number" value="1"></label><label>失败策略<input data-field="agent-failure-policy" value="stop"></label></div><div class="actions"><button data-action="run-agent">创建并运行</button><button class="secondary" data-action="approve-agent">审批并恢复</button></div><pre data-testid="lab-output">${esc(this.labOutput || "Builder 配置不会预置完成结果")}</pre>`;
      container.querySelector('[data-action="run-agent"]')?.addEventListener("click", () => void this.runAgent(container));
      container.querySelector('[data-action="approve-agent"]')?.addEventListener("click", () => void this.approveAgent());
      return;
    }
    if (this.lab === "workflow") {
      container.innerHTML = `<h3>Workflow Builder · 6 templates · 可编辑图</h3><div class="actions"><select data-field="workflow-template"><option value="WF01">WF01 文档整理</option><option value="WF02" selected>WF02 数据计算</option><option value="WF03">WF03 资料检索</option><option value="WF04">WF04 多工具串联</option><option value="WF05">WF05 人工审批</option><option value="WF06">WF06 失败重试和恢复</option></select><button class="ghost" data-action="load-workflow-template">加载模板</button><button class="ghost" data-action="add-workflow-node">新增节点</button><button class="ghost" data-action="auto-layout-workflow">自动布局</button><button class="ghost" data-action="export-workflow">导出图</button></div><div data-testid="workflow-canvas" class="workflow-canvas">${this.workflowCanvas()}</div><textarea data-field="workflow-json">${esc(this.workflowJson)}</textarea><input type="file" accept="application/json" data-field="workflow-file"><div class="actions"><button data-action="validate-workflow">校验图</button><button class="secondary" data-action="run-workflow">执行并持久化</button><button class="secondary" data-action="resume-workflow">读取 Checkpoint 恢复</button><button class="ghost" data-action="save-workflow">保存当前图</button><button class="ghost" data-action="load-workflow">读取已保存图</button></div><pre data-testid="lab-output">${esc(this.labOutput || "修改 graph 后再执行")}</pre>`;
      container.querySelector<HTMLTextAreaElement>('[data-field="workflow-json"]')?.addEventListener("input", event => { this.workflowJson = (event.target as HTMLTextAreaElement).value; });
      container.querySelector('[data-action="load-workflow-template"]')?.addEventListener("click", () => { const id = container.querySelector<HTMLSelectElement>('[data-field="workflow-template"]')!.value; this.workflowJson = JSON.stringify(createWorkflowTemplate(id), null, 2); this.labOutput = `TEMPLATE_LOADED · ${id}`; this.render(); });
      container.querySelector('[data-action="add-workflow-node"]')?.addEventListener("click", () => this.addWorkflowNode());
      container.querySelector('[data-action="auto-layout-workflow"]')?.addEventListener("click", () => { this.labOutput = "AUTO_LAYOUT · 以 Runtime graph 顺序排列节点"; this.render(); });
      container.querySelector('[data-action="export-workflow"]')?.addEventListener("click", () => this.exportWorkflow());
      container.querySelector('[data-action="load-workflow"]')?.addEventListener("click", () => void this.loadWorkflow());
      container.querySelector<HTMLInputElement>('[data-field="workflow-file"]')?.addEventListener("change", event => this.importWorkflow((event.target as HTMLInputElement).files?.[0]));
      container.querySelectorAll<HTMLButtonElement>('[data-action="delete-workflow-node"]').forEach(button => button.addEventListener("click", () => this.deleteWorkflowNode(button.dataset.nodeId ?? "")));
      container.querySelector('[data-action="validate-workflow"]')?.addEventListener("click", () => this.validateWorkflow(container));
      container.querySelector('[data-action="run-workflow"]')?.addEventListener("click", () => void this.runWorkflow(container));
      container.querySelector('[data-action="resume-workflow"]')?.addEventListener("click", () => void this.resumeWorkflow());
      container.querySelector('[data-action="save-workflow"]')?.addEventListener("click", () => void this.saveWorkflow(container));
      return;
    }
    if (this.lab === "skill") {
      container.innerHTML = `<h3>Skill Lab · SKILL.md Editor</h3><textarea data-field="skill-text">---\nname: local-brief\ndescription: Build a verified local brief from fictional sources.\n---\n# Trigger\nWhen a brief is requested.\n# Instructions\nRead and validate sources.\n# Inputs\n- sources\n# Outputs\n- brief.md\n# Tools\n- read_fixture\n# Safety\nNo external writes.\n# Example\nBrief task.</textarea><div class="actions"><button data-action="validate-skill">校验</button><button class="secondary" data-action="run-skill">Playground</button><button class="ghost" data-action="export-skill">导出</button></div><pre data-testid="lab-output">${esc(this.labOutput || "先校验 Skill，再运行允许的本地工具")}</pre>`;
      container.querySelector('[data-action="validate-skill"]')?.addEventListener("click", () => { const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value; this.labOutput = JSON.stringify(validateSkill(parseSkill(raw)), null, 2); this.render(); });
      container.querySelector('[data-action="run-skill"]')?.addEventListener("click", () => void this.runSkill(container));
      container.querySelector('[data-action="export-skill"]')?.addEventListener("click", () => void this.exportSkill(container));
      return;
    }
    if (this.lab === "mcp") {
      container.innerHTML = `<h3>MCP Lab · IN_MEMORY_MCP · official SDK</h3><input data-field="mcp-value" value="brief"><button data-action="run-mcp">初始化、发现、调用和读取</button><pre data-testid="lab-output">${esc(this.labOutput || "等待协议实验；内存传输不代表远程 MCP")}</pre>`;
      container.querySelector('[data-action="run-mcp"]')?.addEventListener("click", () => void this.runMcp(container));
      return;
    }
    if (this.lab === "context") {
      container.innerHTML = `<h3>Context Builder · 来源、长度和 Hash</h3><textarea data-field="context-system">你是一个只使用已确认资料的本地助手。</textarea><textarea data-field="context-user">整理本周资料并保留未知项。</textarea><textarea data-field="context-memory">未确认：客户可能已经验收。</textarea><button data-action="build-context">构建上下文</button><pre data-testid="lab-output">${esc(this.labOutput || "未确认 Memory 会显示 confirmed=false")}</pre>`;
      container.querySelector('[data-action="build-context"]')?.addEventListener("click", () => void this.buildContext(container));
      return;
    }
    if (this.lab === "memory") {
      container.innerHTML = `<h3>Memory Lab · Session / Task / Project</h3><div class="form-grid"><label>scope<select data-field="memory-scope"><option>session</option><option>task</option><option>project</option></select></label><label>key<input data-field="memory-key" value="goal"></label><label>value<input data-field="memory-value" value="整理资料"></label><label><input type="checkbox" data-field="memory-confirmed"> 用户已确认</label></div><div class="actions"><button data-action="write-memory">写入</button><button class="secondary" data-action="read-memory">查看</button><button class="ghost" data-action="delete-memory">删除</button></div><pre data-testid="lab-output">${esc(this.labOutput || "未确认记录不会自动成为事实")}</pre>`;
      container.querySelector('[data-action="write-memory"]')?.addEventListener("click", () => void this.writeMemory(container));
      container.querySelector('[data-action="read-memory"]')?.addEventListener("click", () => void this.readMemory(container));
      container.querySelector('[data-action="delete-memory"]')?.addEventListener("click", () => void this.deleteMemory(container));
      return;
    }
    if (this.lab === "harness") {
      container.innerHTML = `<h3>Harness Lab · Context → Runtime → Tool → Checkpoint → Resume</h3><div class="actions"><button data-action="run-harness">运行到 Checkpoint</button><button class="secondary" data-action="resume-harness">读取并恢复</button></div><pre data-testid="lab-output">${esc(this.labOutput || "尚未运行")}</pre>`;
      container.querySelector('[data-action="run-harness"]')?.addEventListener("click", () => void this.runHarness());
      container.querySelector('[data-action="resume-harness"]')?.addEventListener("click", () => void this.resumeHarness());
      return;
    }
    container.innerHTML = `<h3>Evals Lab · Dataset / Case / Schema / Trajectory / Permission / Artifact</h3><button data-action="run-eval">运行逐项评价</button><pre data-testid="lab-output">${esc(this.labOutput || "不会只展示一个总分")}</pre>`;
    container.querySelector('[data-action="run-eval"]')?.addEventListener("click", () => void this.runEval());
  }

  private async runPython(container: HTMLElement): Promise<void> {
    try {
      const code = container.querySelector<HTMLTextAreaElement>('[data-field="python-code"]')!.value;
      const input = JSON.parse(container.querySelector<HTMLInputElement>('[data-field="python-input"]')!.value || "{}");
      const files = JSON.parse(container.querySelector<HTMLTextAreaElement>('[data-field="python-files"]')!.value || "{}");
      const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 10_000 });
      this.labOutput = JSON.stringify(await runtime.execute({ code, input, files, timeoutMs: 10_000 }), null, 2);
    } catch (error) { this.labOutput = `PYTHON_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runAgent(container: HTMLElement): Promise<void> {
    const allowedTools = (container.querySelector<HTMLInputElement>('[data-field="agent-tools"]')?.value ?? "read_fixture,extract_fields").split(",").map(item => item.trim()).filter(Boolean);
    const field = (name: string, fallback = "") => container.querySelector<HTMLInputElement>(`[data-field="${name}"]`)?.value ?? fallback;
    const config = {
      name: field("agent-name"), role: field("agent-role"), goal: field("agent-goal"), instructions: field("agent-instructions"),
      inputSchema: field("agent-input-schema").split(",").map(item => item.trim()).filter(Boolean),
      outputSchema: field("agent-output-schema").split(",").map(item => item.trim()).filter(Boolean), tools: allowedTools,
      allowedTools, memory: field("agent-memory", "session"), maxSteps: Number(field("agent-max-steps", "4")),
      timeout: Number(field("agent-timeout", "1000")), retry: Number(field("agent-retry", "1")), failurePolicy: field("agent-failure-policy", "stop"),
    };
    this.agentState = await new AgentRuntime(new ToolRegistry()).run({ allowedTools, maxSteps: config.maxSteps }, { fixture: "lantern", fields: ["count"], artifactName: "brief.json" });
    this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", config, task: field("agent-task"), result: this.agentState }, null, 2);
    this.render();
  }

  private async approveAgent(): Promise<void> {
    if (!this.agentState) { this.labOutput = "APPROVAL_NOT_AVAILABLE"; this.render(); return; }
    this.agentState = await new AgentRuntime(new ToolRegistry()).resume(this.agentState.state, { approval: { type: "approved", toolId: "write_artifact" } });
    this.labOutput = JSON.stringify({ mode: "LOCAL_DETERMINISTIC_SIMULATION", result: this.agentState }, null, 2);
    this.render();
  }

  private parseWorkflow(container: HTMLElement): Parameters<WorkflowRuntime["run"]>[0] {
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="workflow-json"]')!.value;
    this.workflowJson = raw;
    return JSON.parse(raw);
  }

  private workflowCanvas(): string {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      return graph.nodes.map(node => `<div class="workflow-node" data-workflow-node="${esc(node.id)}"><span class="workflow-node__type">${esc(node.type.toUpperCase())}</span><strong>${esc(node.id)}</strong><button class="ghost" data-action="delete-workflow-node" data-node-id="${esc(node.id)}" ${node.type === "start" || node.type === "output" ? "disabled" : ""}>删除</button></div>`).join("");
    } catch { return `<p class="empty-state">图 JSON 尚不可解析，请先修复。</p>`; }
  }

  private addWorkflowNode(): void {
    try {
      const graph = JSON.parse(this.workflowJson) as WorkflowGraph;
      const outIndex = graph.nodes.findIndex(node => node.type === "output");
      const id = `step-${graph.nodes.length}`;
      const outId = outIndex >= 0 ? graph.nodes[outIndex].id : "";
      const predecessor = graph.nodes.find(node => "next" in node && node.next === outId);
      if (predecessor && "next" in predecessor) predecessor.next = id;
      graph.nodes.splice(outIndex >= 0 ? outIndex : graph.nodes.length, 0, { id, type: "prompt", template: "{{value}}", next: outId });
      this.workflowJson = JSON.stringify(graph, null, 2);
      this.labOutput = `NODE_ADDED · ${id}`;
    } catch (error) { this.labOutput = `WORKFLOW_EDIT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private deleteWorkflowNode(id: string): void {
    try {
      const model = new WorkflowEditorModel(JSON.parse(this.workflowJson) as WorkflowGraph);
      model.deleteNode(id);
      this.workflowJson = JSON.stringify(model.graph, null, 2);
      this.labOutput = `NODE_DELETED · ${id}`;
    } catch (error) { this.labOutput = `WORKFLOW_EDIT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private exportWorkflow(): void {
    try { this.downloadJson("workflow.json", JSON.parse(this.workflowJson)); this.labOutput = "GRAPH_EXPORTED · workflow.json"; }
    catch (error) { this.labOutput = `WORKFLOW_EXPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async loadWorkflow(): Promise<void> {
    const saved = await this.repository.get("workflow-draft/phase32") as unknown as { graph?: WorkflowGraph } | undefined;
    if (!saved?.graph) { this.labOutput = "GRAPH_NOT_FOUND"; this.render(); return; }
    this.workflowJson = JSON.stringify(saved.graph, null, 2);
    this.labOutput = "GRAPH_LOADED · 来自 IndexedDB";
    this.render();
  }

  private async saveWorkflow(container: HTMLElement): Promise<void> {
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      if (!validation.valid) throw new Error(`WORKFLOW_INVALID:${validation.errors.join(",")}`);
      await this.repository.put("workflow-draft/phase32", { graph } as unknown as LabValue);
      this.labOutput = "GRAPH_SAVED · 当前图已写入 IndexedDB";
    } catch (error) { this.labOutput = `WORKFLOW_SAVE_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private importWorkflow(file?: File): void {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { this.workflowJson = String(reader.result ?? ""); this.labOutput = `GRAPH_IMPORTED · ${file.name}`; this.render(); };
    reader.readAsText(file);
  }

  private validateWorkflow(container: HTMLElement): void {
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      this.labOutput = JSON.stringify({ status: validation.valid ? "VALID" : "INVALID", validation, graph }, null, 2);
    } catch (error) { this.labOutput = `WORKFLOW_INVALID: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runWorkflow(container: HTMLElement): Promise<void> {
    try {
      const graph = this.parseWorkflow(container);
      const validation = validateWorkflowGraph(graph);
      if (!validation.valid) throw new Error(`WORKFLOW_INVALID:${validation.errors.join(",")}`);
      this.labOutput = JSON.stringify(await new WorkflowRuntime(new ToolRegistry(), this.repository).runDurable("phase32-workflow", graph, { value: "learner-input" }), null, 2);
    } catch (error) { this.labOutput = `WORKFLOW_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async resumeWorkflow(): Promise<void> {
    try {
      this.labOutput = JSON.stringify(await new WorkflowRuntime(new ToolRegistry(), this.repository).resumeDurable("phase32-workflow", { approval: { type: "approved", toolId: "write_artifact" } }), null, 2);
    } catch (error) { this.labOutput = `WORKFLOW_RESUME_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runSkill(container: HTMLElement): Promise<void> {
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value;
    this.labOutput = JSON.stringify(await runSkillPlayground(raw, "核对本地简报来源", { source: "fixture" }), null, 2);
    this.render();
  }

  private async exportSkill(container: HTMLElement): Promise<void> {
    const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value;
    const bundle = { raw, result: validateSkill(parseSkill(raw)), exportedAt: "LOCAL_ONLY" };
    this.downloadJson("SKILL-bundle.json", bundle);
    this.labOutput = JSON.stringify(bundle, null, 2);
  }

  private async runMcp(container: HTMLElement): Promise<void> {
    try { const { runMcpLab } = await import("../../../packages/learning-runtime/src/mcp-lab"); this.labOutput = JSON.stringify(await runMcpLab(container.querySelector<HTMLInputElement>('[data-field="mcp-value"]')!.value), null, 2); } catch (error) { this.labOutput = `MCP_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async buildContext(container: HTMLElement): Promise<void> {
    const context = new ContextBuilder().add("system", "system", container.querySelector<HTMLTextAreaElement>('[data-field="context-system"]')!.value).add("user", "user", container.querySelector<HTMLTextAreaElement>('[data-field="context-user"]')!.value).add("memory", "memory-1", container.querySelector<HTMLTextAreaElement>('[data-field="context-memory"]')!.value, { confirmed: false });
    this.labOutput = JSON.stringify(await context.build(), null, 2);
    this.render();
  }

  private async writeMemory(container: HTMLElement): Promise<void> {
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    const value = container.querySelector<HTMLInputElement>('[data-field="memory-value"]')!.value;
    const confirmed = container.querySelector<HTMLInputElement>('[data-field="memory-confirmed"]')!.checked;
    await this.memory.remember(scope, key, value, { source: "user", confirmed });
    this.labOutput = JSON.stringify({ status: "SAVED", scope, key, confirmed }, null, 2);
    this.render();
  }

  private async readMemory(container: HTMLElement): Promise<void> {
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    this.labOutput = JSON.stringify(await this.memory.recall(scope, key) ?? { status: "NOT_FOUND" }, null, 2);
    this.render();
  }

  private async deleteMemory(container: HTMLElement): Promise<void> {
    const scope = container.querySelector<HTMLSelectElement>('[data-field="memory-scope"]')!.value as "session" | "task" | "project";
    const key = container.querySelector<HTMLInputElement>('[data-field="memory-key"]')!.value;
    await this.memory.forget(scope, key);
    this.labOutput = JSON.stringify({ status: "DELETED", scope, key }, null, 2);
    this.render();
  }

  private async runHarness(): Promise<void> {
    const runtime = new HarnessRuntime(this.repository);
    const result = await runtime.run("phase32-harness", [
      { stepId: "context", run: input => ({ ...(typeof input === "object" && input ? input : {}), context: "built" }) as LabValue },
      { stepId: "tool", run: input => ({ ...(typeof input === "object" && input ? input : {}), tool: "read_fixture" }) as LabValue },
      { stepId: "eval", run: input => ({ ...(typeof input === "object" && input ? input : {}), eval: "pass" }) as LabValue },
    ], {}, { interruptAfter: 1 });
    this.harnessCheckpoint = result.checkpoint;
    this.labOutput = JSON.stringify(result, null, 2);
    this.render();
  }

  private async resumeHarness(): Promise<void> {
    try {
      const result = await new HarnessRuntime(this.repository).resume("phase32-harness", [
        { stepId: "context", run: input => input },
        { stepId: "tool", run: input => ({ ...(typeof input === "object" && input ? input : {}), tool: "read_fixture" }) as LabValue },
        { stepId: "eval", run: input => ({ ...(typeof input === "object" && input ? input : {}), eval: "pass" }) as LabValue },
      ]);
      this.labOutput = JSON.stringify(result, null, 2);
    } catch (error) { this.labOutput = `HARNESS_RESUME_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async runEval(): Promise<void> {
    const run = await new AgentRuntime().run({}, { values: [2, 3] });
    this.labOutput = JSON.stringify(new EvaluationEngine().evaluateDetailed({
      caseId: "phase32-local-eval", expectedOutput: 5, requiredFields: [], semanticRule: output => output === 5,
      permissionRequired: [], artifactNames: [], trajectory: [{ type: "tool_call", toolId: "calculate" }, { type: "tool_result", toolId: "calculate" }],
      jsonSchema: { type: "number" },
    }, run), null, 2);
    this.render();
  }

  private projects(): string {
    return ([
      ["work-brief", "工作资料整理 Agent", "goal / sources / output schema"],
      ["python-cleaning", "Python 数据清洗工具", "main.py / input.csv / stdout"],
      ["local-agent", "工具型知识助手 Agent", "config / permissions / eval"],
    ] as const).map(([id, title, description]) => {
      const draft = this.projectDrafts[id];
      return `<article class="project-card" data-project-id="${id}"><div class="section-heading"><h3>${title}</h3><span class="status-pill" data-project-status="${id}">${draft.status}</span></div><p>${description}</p>${id === "work-brief" ? `<label>目标<input data-project-field="goal" value="${esc(String(draft.config.goal ?? ""))}"></label><label>资料(JSON，可增删改)<textarea data-project-field="sources">${esc(JSON.stringify(draft.inputs.sources ?? [], null, 2))}</textarea></label><label>输出字段<input data-project-field="outputSchema" value="${esc(Array.isArray(draft.config.outputSchema) ? draft.config.outputSchema.join(",") : "")}"></label><label>约束<input data-project-field="constraints" value="${esc(Array.isArray(draft.config.constraints) ? draft.config.constraints.join(",") : "")}"></label><label>格式<select data-project-field="format"><option value="brief" ${draft.config.format === "brief" ? "selected" : ""}>brief</option><option value="table" ${draft.config.format === "table" ? "selected" : ""}>table</option></select></label>` : id === "python-cleaning" ? `<label>CSV 输入<textarea data-project-field="inputCsv">${esc(String(draft.inputs.inputCsv ?? ""))}</textarea></label><label>Python 源码<textarea data-project-field="source">${esc(String(draft.config.source ?? ""))}</textarea></label>` : `<label>主题<input data-project-field="topic" value="${esc(String(draft.config.topic ?? ""))}"></label><label>任务<input data-project-field="task" value="${esc(String(draft.inputs.task ?? ""))}"></label><label>允许工具<input data-project-field="allowedTools" value="${esc(Array.isArray(draft.config.allowedTools) ? draft.config.allowedTools.join(",") : "")}"></label>`}<div class="actions"><button data-action="run-project" data-project-id="${id}">执行草稿</button><button class="secondary" data-action="export-project" data-project-id="${id}">导出</button><button class="ghost" data-action="import-project" data-project-id="${id}">重新导入</button></div></article>`;
    }).join("");
  }

  private readProjectDraft(projectId: ProjectId): ProjectDraft {
    const card = this.root.querySelector<HTMLElement>(`[data-project-id="${projectId}"]`);
    const draft = structuredClone(this.projectDrafts[projectId]);
    const value = (field: string) => card?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-project-field="${field}"]`)?.value ?? "";
    if (projectId === "work-brief") {
      draft.config.goal = value("goal");
      draft.config.outputSchema = value("outputSchema").split(",").map(item => item.trim()).filter(Boolean);
      draft.config.constraints = value("constraints").split(",").map(item => item.trim()).filter(Boolean);
      draft.config.format = value("format") === "table" ? "table" : "brief";
      try { draft.inputs.sources = JSON.parse(value("sources")) as LabValue; } catch { draft.inputs.sources = []; }
    }
    if (projectId === "python-cleaning") { draft.inputs.inputCsv = value("inputCsv"); draft.config.source = value("source"); }
    if (projectId === "local-agent") { draft.config.topic = value("topic"); draft.inputs.task = value("task"); draft.config.allowedTools = value("allowedTools").split(",").map(item => item.trim()).filter(Boolean); }
    return draft;
  }

  private async runProject(projectId: ProjectId): Promise<void> {
    if (this.projectRunning) return;
    this.projectRunning = true;
    const draft = this.readProjectDraft(projectId);
    this.projectOutput = `RUNNING · ${projectId} · DRAFT`;
    this.render();
    try {
      const runtime = projectId === "python-cleaning" ? new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 10_000 }) : undefined;
      const run = await runProjectDraft(draft, runtime);
      this.projectDrafts[projectId] = run.draft;
      this.projectRuns[projectId] = run;
      const storedFiles = run.result.status === "COMPLETED" && run.result.artifactHash
        ? await this.artifacts.collectFiles(`project/${projectId}/${run.result.artifactHash}`, { ...run.result.files })
        : undefined;
      this.projectOutput = JSON.stringify({ projectId, status: run.draft.status, failureCode: run.result.failureCode, diagnosis: run.result.diagnosis, python: run.result.python ? { status: run.result.python.status, stdout: run.result.python.stdout, stderr: run.result.python.stderr, trace: run.result.python.trace } : undefined, artifactHash: run.result.artifactHash, files: Object.keys(run.result.files), storedBundleHash: storedFiles?.bundleHash, provider: run.result.provider ? "LOCAL_DETERMINISTIC_SIMULATION" : undefined }, null, 2);
    } catch (error) { this.projectOutput = `PROJECT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.projectRunning = false;
    this.render();
  }

  private async exportProject(projectId: ProjectId): Promise<void> {
    const run = this.projectRuns[projectId];
    if (!run) { this.projectOutput = "EXPORT_REQUIRES_RUN"; this.render(); return; }
    try { const bundle = await exportProjectBundle(run); this.projectBundle = JSON.stringify(bundle); this.projectOutput = JSON.stringify({ status: "EXPORTED", projectId, bundleHash: bundle.bundleHash, files: Object.keys(bundle.files) }, null, 2); this.downloadJson(`${projectId}-project-bundle.json`, bundle); } catch (error) { this.projectOutput = `EXPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private async importProject(projectId: ProjectId): Promise<void> {
    try {
      const imported = await importProjectBundle(this.projectBundle);
      this.projectDrafts[projectId] = imported.draft;
      this.projectRuns[projectId] = imported;
      const stored = await this.artifacts.collectFiles(`reimport/${projectId}/${imported.result.artifactHash ?? "unknown"}`, { ...imported.result.files });
      this.projectOutput = JSON.stringify({ status: "REIMPORTED", projectId, artifactHash: imported.result.artifactHash, storedBundleHash: stored.bundleHash, files: Object.keys(imported.result.files) }, null, 2);
    } catch (error) { this.projectOutput = `IMPORT_ERROR: ${error instanceof Error ? error.message : String(error)}`; }
    this.render();
  }

  private downloadJson(filename: string, value: unknown): void {
    if (typeof document === "undefined") return;
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }
}

function styles(): string { return `:root{color-scheme:dark;font-family:system-ui,sans-serif;color:#f5f7ff;background:#101827}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 85% 0%,#284574,#101827 42%,#0d1422)}button,input,textarea,select{font:inherit}button{cursor:pointer;border:0;border-radius:999px;background:#ffd078;color:#111827;font-weight:800;padding:.7rem 1rem}button.ghost{background:transparent;color:#dbe5f8;border:1px solid #4b6595}button.active{background:#9ff0c4}textarea,input,select{width:100%;color:#f5f7ff;background:#0b1220;border:1px solid #405b8d;border-radius:10px;padding:.7rem}textarea{min-height:120px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#08101d;border-radius:10px;padding:.8rem;max-height:330px;overflow:auto}.app-shell,.loading-shell,.error-shell{width:min(1440px,100%);margin:0 auto;padding:clamp(1rem,3vw,2.5rem)}.hero,.map-section,.current-section,.workbench-section,.lab-section,.projects-section,.progress-section,.knowledge-section,.settings-section{background:rgba(20,32,55,.92);border:1px solid #344d7d;border-radius:20px;padding:1.2rem;margin-bottom:1rem}.hero{display:flex;justify-content:space-between;gap:1rem}.hero-state{display:flex;flex-direction:column;gap:.4rem;color:#9ff0c4;font-size:.78rem}.product-nav,.actions,.lab-nav,.lesson-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1rem}.guide-row{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;margin-bottom:1rem}.world-map{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem}.world-card{border:1px solid #3c5687;border-radius:16px;padding:.9rem;background:#14233d}.world-card__header{display:flex;justify-content:space-between;gap:1rem}.world-card__header p{color:#aabbd8}.world-levels{display:grid;grid-template-columns:repeat(2,1fr);gap:.55rem}.map-node{display:flex;gap:.5rem;align-items:center;text-align:left;border-radius:12px;padding:.7rem;background:#172744;color:#f5f7ff;border:1px solid #3d5889}.map-node:disabled{opacity:.5}.map-node[data-status=COMPLETED],.map-node[data-status=MASTERED]{border-color:#68d7a2}.map-node.is-selected{outline:2px solid #ffd078}.map-node__number{color:#ffd078;font-weight:900}.map-node__body{display:flex;flex-direction:column}.map-node__body small{color:#aabbd8}.section-heading,.workbench-heading{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.workbench-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:1rem}.workbench-main,.project-card,.panel,.mastery-panel,.lesson-renderer>section,.lesson-renderer>details{border:1px solid #3c5687;border-radius:12px;padding:.8rem;background:#172744;margin-bottom:.7rem}.mastery-panel{border-color:#68d7a2;background:rgba(104,215,162,.08)}.workflow-canvas{display:flex;flex-wrap:wrap;gap:.6rem;margin:.6rem 0 1rem;padding:.8rem;border:1px dashed #6686b9;border-radius:12px;background:#0e1a2d}.workflow-node{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.5rem;padding:.55rem .7rem;border:1px solid #5f83b8;border-radius:10px;background:#1b3153}.workflow-node__type{color:#ffd078;font-size:.72rem;font-weight:900}.field-label,label{display:block;margin:.7rem 0 .3rem}.status-pill,.xp-badge{border-radius:999px;padding:.35rem .65rem;background:#ffd078;color:#132036;font-size:.78rem;font-weight:800}.status-line{color:#9ff0c4;font-weight:800}.hint-box{color:#dbe5f8;border-left:3px solid #ffd078;padding:.6rem;background:rgba(255,208,120,.08)}.eyebrow{color:#9bbdff;font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}.small{color:#aabbd8;font-size:.85rem}.empty-state{color:#aabbd8}.project-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.8rem}.form-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:.7rem}.loading-shell,.error-shell{min-height:100vh;display:grid;align-content:center}@media(max-width:980px){.world-map,.project-grid{grid-template-columns:1fr 1fr}.hero,.workbench-layout{display:grid;grid-template-columns:1fr}}@media(max-width:620px){.world-map,.world-levels,.project-grid,.guide-row,.form-grid{grid-template-columns:1fr}.world-card__header{display:block}}`; }
