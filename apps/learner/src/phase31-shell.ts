import { warmThemeStyle } from "./design-tokens";
import { CORE_UNIT_IDS, COURSE_UNITS, FULL_LESSON_REGISTRY } from "../../../packages/course-schema/src";
import { createCoreExerciseEngine, type CoreExerciseInput, type CoreExerciseOutput } from "../../../packages/exercise-engine/src";
import {
  AgentRuntime,
  ArtifactStore,
  createBrowserPyodideWorker,
  IndexedDbRepository,
  ProgressStore,
  PythonRuntime,
  runLocalAgentProject,
  runPythonCleaningProject,
  runWorkBriefRepairScenario,
  ToolRegistry,
  WorkflowRuntime,
  type LabValue,
} from "../../../packages/learning-runtime/src";
import { createWorkflowTemplate } from "../../../packages/learning-runtime/src/workflow-editor-model";
import { parseSkill, validateSkill } from "../../../packages/learning-runtime/src/skill-lab";
import type { ExerciseSnapshot } from "../../../packages/exercise-engine/src/types";
import type { LessonContent } from "../../../packages/course-schema/src/content-types";
import { renderCharacterGuide } from "./character-guide";
import { renderWorldMap } from "./world-map";

type Phase = "LOADING" | "READY" | "ERROR" | "RUNNING";
const esc = (value: string): string => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const json = (value: unknown): string => esc(JSON.stringify(value, null, 2));

export function createPhase31Shell(root: HTMLElement): void {
  const app = new Phase31Shell(root);
  app.renderLoading();
  void app.initialize();
}

class Phase31Shell {
  private readonly repository = new IndexedDbRepository();
  private readonly progress = new ProgressStore(this.repository, COURSE_UNITS);
  private readonly artifacts = new ArtifactStore(this.repository);
  private readonly engine = createCoreExerciseEngine();
  private selectedLessonId = FULL_LESSON_REGISTRY[0].lessonId;
  private selectedExercise = CORE_UNIT_IDS[0];
  private progressSnapshot!: Awaited<ReturnType<ProgressStore["snapshot"]>>;
  private exercise!: ExerciseSnapshot<CoreExerciseOutput>;
  private phase: Phase = "LOADING";
  private lab = "course";
  private labOutput = "";
  private projectOutput = "";
  private projectRunning = false;
  private draftAnswer = "";
  private draftEvidence = "";
  private error?: string;

  constructor(private readonly root: HTMLElement) {}

  renderLoading(): void { this.root.innerHTML = `<style>${styles()}</style><main class="loading-shell"><div class="eyebrow">Agent 新手村 2.0 · Phase 3.1</div><h1>正在加载完整学习引擎…</h1><p data-testid="shell-state">LOADING</p></main>`; }

  async initialize(): Promise<void> {
    try {
      await this.repository.open();
      this.progressSnapshot = await this.progress.snapshot();
      this.exercise = this.engine.start(`phase31-${this.selectedExercise}`);
      this.phase = "READY";
      this.render();
    } catch (error) {
      this.phase = "ERROR";
      this.error = error instanceof Error ? error.message : String(error);
      this.root.innerHTML = `<style>${styles()}</style><main class="error-shell"><h1>完整学习引擎不可用</h1><p data-testid="shell-state">ERROR</p><pre>${esc(this.error)}</pre></main>`;
    }
  }

  private render(): void {
    const selected = this.lesson;
    this.root.innerHTML = `<style>${styles()}</style><main class="app-shell" data-app="agent-village-phase31">
      <header class="hero"><div><div class="eyebrow">Agent 新手村 2.0 · Phase 3.1</div><h1>从目标到 AI 应用作品</h1><p>课程由数据驱动；练习必须实际运行、失败、修复、验证并保存证据。</p></div><div class="hero-state"><span data-testid="app-health">LOCAL_HTTP_READY</span><span data-testid="shell-state">${this.phase}</span></div></header>
      <section class="guide-row" data-testid="guide-panel"></section>
      <section class="map-section"><div class="section-heading"><div><span class="eyebrow">世界地图 · 动态课程</span><h2>30 个核心 Unit</h2></div><span class="small">地图点击只切换视图，不授予完成</span></div><div class="map-grid" data-testid="world-map"></div></section>
      <section class="current-section"><div class="section-heading"><div><span class="eyebrow">当前课程</span><h2 data-testid="current-lesson">${esc(selected.title)}</h2></div><span class="status-pill">${esc(this.progressSnapshot.states[selected.unitId] ?? "LOCKED")}</span></div><div class="lesson-grid"><div><strong>学习目标</strong><p>${esc(selected.learningGoals.join("；"))}</p></div><div><strong>操作</strong><p>${esc(selected.operation.instructions)}</p></div><div><strong>验证</strong><p>${esc(selected.validationRules.join("；"))}</p></div></div></section>
      <section class="workbench-section"><div data-testid="exercise-workbench"></div></section>
      <section class="lab-section"><div class="section-heading"><div><span class="eyebrow">统一实验室</span><h2>把概念接到真实运行时</h2></div><span class="small">实验结果只显示可观察输入、输出和错误</span></div><nav class="lab-nav" data-testid="lab-nav">${["course", "python", "agent", "workflow", "skill", "mcp", "evals"].map(id => `<button class="${id === this.lab ? "active" : "ghost"}" data-lab="${id}">${id.toUpperCase()}</button>`).join("")}</nav><div data-testid="lab-panel"></div></section>
      <section class="projects-section"><div class="section-heading"><div><span class="eyebrow">作品项目</span><h2>三个可带走的作品</h2></div><span class="small">每个项目都会先失败，再修复并导出</span></div><div class="project-grid" data-testid="project-list">${this.projects()}</div><pre data-testid="project-output">${esc(this.projectOutput || "选择一个项目开始真实运行")}</pre></section>
      <section class="progress-section" data-testid="progress-panel"><div class="section-heading"><div><span class="eyebrow">成长记录</span><h2>证据驱动的成长</h2></div><span class="xp-badge" data-testid="xp-value">XP ${this.progressSnapshot.xp}</span></div><p data-testid="artifact-status">${this.progressSnapshot.achievements.length ? "SAVED · 成就已保存" : "EMPTY · 尚无完成作品"}</p></section>
    </main>`;
    renderWorldMap(this.root.querySelector<HTMLElement>('[data-testid="world-map"]')!, FULL_LESSON_REGISTRY, this.progressSnapshot, this.selectedLessonId, id => this.selectLesson(id));
    renderCharacterGuide(this.root.querySelector<HTMLElement>('[data-testid="guide-panel"]')!, { phase: this.phase === "ERROR" ? "ERROR" : this.phase === "RUNNING" ? "LOADING" : "READY", message: this.exercise?.state.status === "FAILED" ? "失败证据已经留下，先定位原因再修复。" : "每一次成长都来自一次可观察验证。" });
    this.renderExercise(this.root.querySelector<HTMLElement>('[data-testid="exercise-workbench"]')!);
    this.renderLab(this.root.querySelector<HTMLElement>('[data-testid="lab-panel"]')!);
    this.root.querySelectorAll<HTMLButtonElement>("[data-lab]").forEach(button => button.addEventListener("click", () => { this.lab = button.dataset.lab ?? "course"; this.render(); }));
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="run-project"]').forEach(button => button.addEventListener("click", () => void this.runProject(button.dataset.projectId ?? "")));
  }

  private get lesson(): LessonContent { return FULL_LESSON_REGISTRY.find(item => item.lessonId === this.selectedLessonId) ?? FULL_LESSON_REGISTRY[0]; }

  private selectLesson(lessonId: string): void {
    const lesson = FULL_LESSON_REGISTRY.find(item => item.lessonId === lessonId);
    if (!lesson || !CORE_UNIT_IDS.includes(lesson.unitId)) return;
    this.selectedLessonId = lessonId;
    this.selectedExercise = lesson.unitId;
    this.exercise = this.engine.start(`phase31-${lesson.unitId}`);
    this.lab = "course";
    this.render();
  }

  private renderExercise(container: HTMLElement): void {
    const snapshot = this.exercise;
    const status = snapshot.state.status;
    container.innerHTML = `<div class="workbench-layout"><div class="workbench-main"><div class="workbench-heading"><div><span class="eyebrow">可验证练习 · ${esc(this.selectedExercise)}</span><h2>失败 → 证据 → 修复 → 重试</h2></div><span class="status-pill" data-testid="exercise-status">${status}</span></div><p>把自己的回答和证据写入输入框；系统会按 Unit validator 检查，不会点击即完成。</p><label class="field-label">回答 answer</label><textarea data-field="answer" placeholder="写下你的处理决定、代码或配置">${esc(this.draftAnswer)}</textarea><label class="field-label">证据 evidence</label><input data-field="evidence" value="${esc(this.draftEvidence)}" placeholder="引用可观察证据字段"><div class="actions"><button data-action="run-core-exercise" ${status === "READY" ? "" : "disabled"}>运行并验证</button><button class="secondary" data-action="retry-core-exercise" ${status === "FAILED" ? "" : "disabled"}>修复后重试</button><button class="ghost" data-action="core-hint">显示提示</button></div><p class="status-line">${status === "COMPLETED" ? "COMPLETED · 作品已写入本地存储" : status === "FAILED" ? "FAILED · 请阅读证据并修复" : "READY · 等待一次真实输入"}</p><p data-testid="core-hint" class="hint-box"></p></div><aside class="workbench-side"><section class="panel" data-testid="trace-panel"><h3>Trace / Evidence</h3><pre>${json(snapshot.evidence)}</pre></section><section class="panel"><h3>Artifact</h3><pre data-testid="artifact-preview">${status === "COMPLETED" ? json(snapshot.evidence.at(-1)?.output) : "通过 validator 后生成 Unit artifact。"}</pre></section></aside></div>`;
    container.querySelector<HTMLTextAreaElement>('[data-field="answer"]')?.addEventListener("input", event => { this.draftAnswer = (event.target as HTMLTextAreaElement).value; });
    container.querySelector<HTMLInputElement>('[data-field="evidence"]')?.addEventListener("input", event => { this.draftEvidence = (event.target as HTMLInputElement).value; });
    container.querySelector<HTMLButtonElement>('[data-action="run-core-exercise"]')?.addEventListener("click", () => void this.submitCore(container));
    container.querySelector<HTMLButtonElement>('[data-action="retry-core-exercise"]')?.addEventListener("click", () => { this.exercise = this.engine.retry(); this.render(); });
    container.querySelector<HTMLButtonElement>('[data-action="core-hint"]')?.addEventListener("click", () => { const hint = this.engine.hint(); container.querySelector<HTMLElement>('[data-testid="core-hint"]')!.textContent = hint.hint ?? "先检查输入字段和证据来源。"; });
  }

  private async submitCore(container: HTMLElement): Promise<void> {
    const answer = container.querySelector<HTMLTextAreaElement>('[data-field="answer"]')?.value ?? "";
    const evidence = container.querySelector<HTMLInputElement>('[data-field="evidence"]')?.value ?? "";
    this.phase = "RUNNING";
    this.exercise = await this.engine.submit({ answer, evidence } satisfies CoreExerciseInput);
    const last = this.exercise.evidence.at(-1);
    const runId = `${this.selectedExercise}-${this.exercise.state.attempts.length}`;
    if (last?.valid) {
      await this.progress.recordEvent({ id: `completion:${this.selectedExercise}`, unitId: this.selectedExercise, kind: "completion", evidence: { valid: true, runId, taskId: `phase31-${this.selectedExercise}`, independent: false } });
      await this.artifacts.collect(runId, { name: `artifact-${this.selectedExercise}`, value: (last.output ?? {}) as LabValue });
    } else {
      await this.progress.recordEvent({ id: `failure:${this.selectedExercise}:${this.exercise.state.attempts.length}`, unitId: this.selectedExercise, kind: "failure", evidence: { valid: false, runId, taskId: `phase31-${this.selectedExercise}`, independent: false } });
    }
    this.progressSnapshot = await this.progress.snapshot();
    this.phase = "READY";
    this.render();
  }

  private projects(): string {
    return [
      ["work-brief", "工作资料整理与结构化简报 Agent", "brief.md · brief.json · source-map.json"],
      ["python-cleaning", "Python 数据处理工具", "main.py · cleaned.csv · summary.json"],
      ["local-agent", "工具型知识助手 Agent", "agent-config.json · workflow.json · eval-report.json"],
    ].map(([id, title, artifacts]) => `<article class="project-card" data-project-id="${id}"><h3>${title}</h3><p>${artifacts}</p><span class="small">从空白配置开始，必须经过失败修复和独立验证。</span><button data-action="run-project" data-project-id="${id}" ${this.projectRunning ? "disabled" : ""}>运行项目</button></article>`).join("");
  }

  private async runProject(projectId: string): Promise<void> {
    if (this.projectRunning) return;
    this.projectRunning = true;
    this.projectOutput = `RUNNING · ${projectId}`;
    this.render();
    try {
      if (projectId === "work-brief") {
        const scenario = await runWorkBriefRepairScenario();
        this.projectOutput = JSON.stringify({ projectId, failed: { status: scenario.failed.status, failureCode: scenario.failed.failureCode }, repaired: { status: scenario.repaired.status, artifactHash: scenario.repaired.artifactHash, files: Object.keys(scenario.repaired.files) } }, null, 2);
      } else if (projectId === "python-cleaning") {
        const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker, defaultTimeoutMs: 10_000 });
        const result = await runPythonCleaningProject(runtime);
        this.projectOutput = JSON.stringify({ projectId, status: result.status, failureCode: result.failureCode, pythonMode: result.python?.mode, artifactHash: result.artifactHash, files: Object.keys(result.files) }, null, 2);
      } else if (projectId === "local-agent") {
        const result = await runLocalAgentProject();
        this.projectOutput = JSON.stringify({ projectId, status: result.status, evaluation: result.evaluation, artifactHash: result.artifactHash, files: Object.keys(result.files) }, null, 2);
      } else {
        this.projectOutput = `UNKNOWN_PROJECT: ${projectId}`;
      }
    } catch (error) {
      this.projectOutput = `PROJECT_ERROR: ${error instanceof Error ? error.message : String(error)}`;
    }
    this.projectRunning = false;
    this.render();
  }

  private renderLab(container: HTMLElement): void {
    if (this.lab === "course") { container.innerHTML = `<p class="empty-state">选择一个实验室开始构建；课程练习的失败和修复会保留在上方证据面板。</p>`; return; }
    if (this.lab === "python") { container.innerHTML = `<h3>Python Lab · 本地 Pyodide Worker</h3><textarea data-field="python-code">print(input["value"] + 2)</textarea><input data-field="python-input" value='{"value":3}'><button data-action="run-python">运行 Python</button><pre data-testid="lab-output">${esc(this.labOutput || "PYODIDE · 尚未运行")}</pre>`; container.querySelector('[data-action="run-python"]')?.addEventListener("click", () => void this.runPython(container)); return; }
    if (this.lab === "agent") { container.innerHTML = `<h3>Agent Lab · Tool Calling</h3><button data-action="run-agent">运行本地 Agent</button><pre data-testid="lab-output">${esc(this.labOutput || "等待执行")}</pre>`; container.querySelector('[data-action="run-agent"]')?.addEventListener("click", () => void this.runAgent(container)); return; }
    if (this.lab === "workflow") { container.innerHTML = `<h3>Workflow Lab · WF02</h3><button data-action="run-workflow">运行可编辑模板</button><pre data-testid="lab-output">${esc(this.labOutput || "等待执行")}</pre>`; container.querySelector('[data-action="run-workflow"]')?.addEventListener("click", () => void this.runWorkflow(container)); return; }
    if (this.lab === "skill") { container.innerHTML = `<h3>Skill Lab · SKILL.md</h3><textarea data-field="skill-text">---\nname: local-brief\ndescription: Build a verified local brief from fictional sources.\n---\n# Trigger\nWhen a brief is requested.\n# Instructions\nRead and validate.\n# Inputs\n- sources\n# Outputs\n- brief.md\n# Tools\n- read_fixture\n# Safety\nNo external writes.\n# Example\nBrief task.</textarea><button data-action="validate-skill">校验 Skill</button><pre data-testid="lab-output">${esc(this.labOutput || "等待校验")}</pre>`; container.querySelector('[data-action="validate-skill"]')?.addEventListener("click", () => { const raw = container.querySelector<HTMLTextAreaElement>('[data-field="skill-text"]')!.value; this.labOutput = JSON.stringify(validateSkill(parseSkill(raw)), null, 2); this.render(); }); return; }
    if (this.lab === "mcp") { container.innerHTML = `<h3>MCP Lab · IN_MEMORY_MCP</h3><button data-action="run-mcp">初始化并调用官方 SDK Client/Server</button><pre data-testid="lab-output">${esc(this.labOutput || "等待协议实验")}</pre>`; container.querySelector('[data-action="run-mcp"]')?.addEventListener("click", () => void this.runMcp(container)); return; }
    container.innerHTML = `<h3>Evals Lab</h3><p>支持 Exact Match、结构字段、语义规则、工具调用顺序、权限和 artifact 完整性逐项检查。</p><pre data-testid="lab-output">${esc(this.labOutput || "逐条结果将在运行 Agent/Workflow 后显示")}</pre>`;
  }

  private async runPython(container: HTMLElement): Promise<void> { try { const runtime = new PythonRuntime({ mode: "PYODIDE", workerFactory: createBrowserPyodideWorker }); this.labOutput = JSON.stringify(await runtime.execute({ code: container.querySelector<HTMLTextAreaElement>('[data-field="python-code"]')!.value, input: JSON.parse(container.querySelector<HTMLInputElement>('[data-field="python-input"]')!.value), timeoutMs: 10_000 }), null, 2); } catch (error) { this.labOutput = `NOT_VERIFIED: ${error instanceof Error ? error.message : String(error)}`; } this.render(); }
  private async runAgent(container: HTMLElement): Promise<void> { this.labOutput = JSON.stringify(await new AgentRuntime(new ToolRegistry()).run({}, { fixture: "lantern", fields: ["count"] }), null, 2); this.render(); }
  private async runWorkflow(container: HTMLElement): Promise<void> { this.labOutput = JSON.stringify(await new WorkflowRuntime().run(createWorkflowTemplate("WF02"), null), null, 2); this.render(); }
  private async runMcp(container: HTMLElement): Promise<void> { try { const { runMcpLab } = await import("../../../packages/learning-runtime/src/mcp-lab"); this.labOutput = JSON.stringify(await runMcpLab("brief"), null, 2); } catch (error) { this.labOutput = `NOT_VERIFIED: ${error instanceof Error ? error.message : String(error)}`; } this.render(); }
}

function styles(): string { return warmThemeStyle(`:root{color-scheme:dark;font-family:system-ui,sans-serif;color:#f5f7ff;background:#101827}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 85% 0%,#284574,#101827 42%,#0d1422)}button,input,textarea{font:inherit}button{cursor:pointer;border:0;border-radius:999px;background:#ffd078;color:#111827;font-weight:800;padding:.7rem 1rem}button.ghost{background:transparent;color:#dbe5f8;border:1px solid #4b6595}button.active{background:#9ff0c4}textarea,input{width:100%;color:#f5f7ff;background:#0b1220;border:1px solid #405b8d;border-radius:10px;padding:.7rem}textarea{min-height:120px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#08101d;border-radius:10px;padding:.8rem;max-height:330px;overflow:auto}.app-shell,.loading-shell,.error-shell{width:min(1280px,100%);margin:0 auto;padding:clamp(1rem,3vw,2.5rem)}.hero,.map-section,.current-section,.workbench-section,.lab-section,.projects-section,.progress-section{background:rgba(20,32,55,.92);border:1px solid #344d7d;border-radius:20px;padding:1.2rem;margin-bottom:1rem}.hero{display:flex;justify-content:space-between;gap:1rem}.hero-state{display:flex;flex-direction:column;gap:.4rem;color:#9ff0c4}.eyebrow{color:#9bbdff;font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}.small{color:#aabbd8;font-size:.85rem}.section-heading,.workbench-heading{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.guide-row{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;margin-bottom:1rem}.map-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem}.map-node{display:flex;gap:.5rem;align-items:center;text-align:left;border-radius:12px;padding:.7rem;background:#172744;color:#f5f7ff;border:1px solid #3d5889}.map-node:disabled{opacity:.5}.map-node[data-status=COMPLETED],.map-node[data-status=MASTERED]{border-color:#68d7a2}.lesson-grid,.project-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.8rem}.lesson-grid>div,.project-card,.panel,.workbench-main{border:1px solid #3c5687;border-radius:12px;padding:.8rem;background:#172744}.workbench-layout{display:grid;grid-template-columns:1.2fr .8fr;gap:1rem}.field-label{display:block;margin:.7rem 0 .3rem}.actions,.lab-nav{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.8rem}.status-pill,.xp-badge{border-radius:999px;padding:.35rem .65rem;background:#ffd078;color:#132036;font-size:.78rem;font-weight:800}.status-line{color:#9ff0c4;font-weight:800}.hint-box{color:#dbe5f8;border-left:3px solid #ffd078;padding:.6rem;background:rgba(255,208,120,.08)}.empty-state{color:#aabbd8}.loading-shell,.error-shell{min-height:100vh;display:grid;align-content:center}@media(max-width:820px){.hero,.workbench-layout{display:grid;grid-template-columns:1fr}.map-grid,.lesson-grid,.project-grid,.guide-row{grid-template-columns:1fr 1fr}}@media(max-width:520px){.map-grid,.lesson-grid,.project-grid,.guide-row{grid-template-columns:1fr}}`); }
