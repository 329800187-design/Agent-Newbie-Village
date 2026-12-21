import { warmThemeStyle } from "./design-tokens";
import { LESSON_REGISTRY } from "../../../packages/course-schema/src/lesson-registry";
import { ExerciseEngine } from "../../../packages/exercise-engine/src/engine";
import { PROMPT_BUILDER_EXERCISE } from "../../../packages/exercise-engine/src/validators";
import {
  ArtifactStore,
  DEFAULT_FIXTURES,
  IndexedDbRepository,
  LearningRuntime,
  ProgressStore,
  type ArtifactBundle,
  type LabValue,
  type ProgressEvent,
  type PromptInput,
  type RuntimeState,
  type SemanticOutput,
} from "../../../packages/learning-runtime/src/index";
import type { ExerciseSnapshot } from "../../../packages/exercise-engine/src/types";
import { renderCharacterGuide } from "./character-guide";
import { renderWorkbench, defaultPromptInput, readPromptInput, type WorkbenchModel } from "./workbench";
import { renderWorldMap } from "./world-map";

const SLICE_LESSON_IDS = [
  "work-brief-prompt-contract",
  "work-brief-artifact-manifest",
  "work-brief-repair-trace",
] as const;

const SLICE_LESSONS = SLICE_LESSON_IDS.map(id => {
  const lesson = LESSON_REGISTRY.find(candidate => candidate.lessonId === id);
  if (!lesson) throw new Error(`LESSON_MISSING:${id}`);
  return lesson;
});

// The first slice embeds prerequisite micro-teaching. It is exposed in the UI but never
// written as a completion event; only this assessable slice graph can grant XP.
const SLICE_COURSE = SLICE_LESSONS.map((lesson, index) => ({
  unitId: lesson.unitId,
  prerequisites: index === 0 ? [] : [SLICE_LESSONS[index - 1].unitId],
}));

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

type AppPhase = "LOADING" | "READY" | "ERROR" | "SAVED" | "SUCCESS";

interface StoredBundle {
  manifest: ArtifactBundle["manifest"];
  files: ArtifactBundle["files"];
  fileHashes: ArtifactBundle["fileHashes"];
}
export function createProductShell(root: HTMLElement): void {
  const app = new ProductShell(root);
  app.renderLoading();
  void app.initialize();
}

class ProductShell {
  private readonly repository = new IndexedDbRepository();
  private readonly progress = new ProgressStore(this.repository, SLICE_COURSE);
  private readonly artifacts = new ArtifactStore(this.repository);
  private readonly runtime = new LearningRuntime({ providerVersion: "mock-provider-v1" });
  private readonly engine = new ExerciseEngine<SemanticOutput>().register(PROMPT_BUILDER_EXERCISE);
  private selectedLessonId: string = SLICE_LESSON_IDS[0];
  private exercise!: ExerciseSnapshot<SemanticOutput>;
  private draft: PromptInput = defaultPromptInput();
  private runtimeState!: RuntimeState;
  private progressSnapshot!: Awaited<ReturnType<ProgressStore["snapshot"]>>;
  private saved = false;
  private busy = false;
  private phase: AppPhase = "LOADING";
  private error?: string;
  private latestBundle?: ArtifactBundle;
  private latestRunId?: string;
  private hintRequested = false;

  constructor(private readonly root: HTMLElement) {}

  renderLoading(): void {
    this.root.innerHTML = `
      <style>${baseStyles()}</style>
      <main class="loading-shell"><div class="eyebrow">Agent 新手村 2.0 · Phase 3</div><h1>正在打开学习工作台…</h1><p data-testid="shell-state">LOADING · 正在连接本地 IndexedDB</p></main>`;
  }

  async initialize(): Promise<void> {
    try {
      if (!globalThis.indexedDB) throw new Error("INDEXEDDB_UNAVAILABLE");
      await this.repository.open();
      this.runtime.exposePrerequisites(["m0_ai_boundary", "m0_verify", "m1_terminal", "m1_files", "m2_state", "m2_control_flow", "m2_function_io"]);
      this.runtimeState = this.runtime.getState();
      this.exercise = this.engine.start(PROMPT_BUILDER_EXERCISE.exerciseId);
      await this.restoreExerciseState();
      await this.progress.recordEvent({ id: `start:${SLICE_LESSONS[0].unitId}`, unitId: SLICE_LESSONS[0].unitId, kind: "start" });
      this.progressSnapshot = await this.progress.snapshot();
      const stored = await this.artifacts.list();
      const record = [...stored].reverse().find(item => item.name === "artifact-bundle");
      if (record && isStoredBundle(record.value)) {
        this.latestBundle = record.value as unknown as StoredBundle;
        this.latestRunId = record.runId;
        this.saved = true;
      }
      this.phase = "READY";
      this.render();
    } catch (error) {
      this.phase = "ERROR";
      this.error = error instanceof Error ? error.message : String(error);
      this.root.innerHTML = `<style>${baseStyles()}</style><main class="error-shell"><div class="eyebrow">Agent 新手村 2.0 · Phase 3</div><h1>学习工作台暂时不可用</h1><p data-testid="shell-state">ERROR</p><pre>${esc(this.error)}</pre><p class="small">这是本地存储或运行环境错误，未把错误伪装成已完成。</p></main>`;
    }
  }

  private async restoreExerciseState(): Promise<void> {
    const latest = this.runtimeState.runs.at(-1);
    if (!latest) return;
    this.draft = {
      goal: latest.request.goal,
      sources: latest.request.sources.map((source) => ({ ...source })),
      outputSchema: latest.request.output_schema ? [...latest.request.output_schema] : [],
      constraints: [...latest.request.constraints],
      format: latest.request.format,
    };
    // The exercise session is ephemeral; replaying the latest deterministic request
    // restores the user-visible READY/FAILED/COMPLETED state without granting progress.
    this.exercise = await this.engine.submit(this.draft);
  }

  private render(): void {
    this.root.innerHTML = `
      <style>${baseStyles()}</style>
      <main class="app-shell" data-app="agent-village-phase3">
        <header class="hero">
          <div><div class="eyebrow">Agent 新手村 2.0 · 游戏化学习工作台</div><h1>资料整理航线</h1><p>把一个真实工作目标拆成 Prompt、证据、重试和可导出的作品。所有奖励都来自可观察验证结果。</p></div>
          <div class="hero-state"><span data-testid="app-health">LOCAL_HTTP_READY</span><span data-testid="shell-state">${this.phase}</span></div>
        </header>
        <section class="guide-row" data-testid="guide-panel"></section>
        <section class="map-section"><div class="section-heading"><div><span class="eyebrow">世界地图 · 资料整理航线</span><h2>三站学习路线</h2></div><span class="small">地图点击只切换视图，不授予完成</span></div><div class="map-grid" data-testid="world-map"></div></section>
        <section class="current-section"><div class="section-heading"><div><span class="eyebrow">当前任务</span><h2 data-testid="current-lesson"></h2></div><span class="saved-pill" data-testid="save-state">${this.saved ? "SAVED" : "LOCAL · 未导出"}</span></div><div data-testid="lesson-content"></div></section>
        <section class="workbench-section"><div data-testid="exercise-workbench"></div></section>
        <section class="progress-section" data-testid="progress-panel"></section>
      </main>`;

    const selected = SLICE_LESSONS.find(lesson => lesson.lessonId === this.selectedLessonId) ?? SLICE_LESSONS[0];
    renderWorldMap(this.root.querySelector<HTMLElement>('[data-testid="world-map"]')!, SLICE_LESSONS, this.progressSnapshot, this.selectedLessonId, lessonId => {
      this.selectedLessonId = lessonId;
      this.hintRequested = false;
      if (lessonId === SLICE_LESSON_IDS[0]) this.exercise = this.engine.start(PROMPT_BUILDER_EXERCISE.exerciseId);
      this.render();
    });
    renderCharacterGuide(this.root.querySelector<HTMLElement>('[data-testid="guide-panel"]')!, {
      phase: this.phase,
      message: this.exercise.state.status === "FAILED" ? "我把失败证据留下了，先看诊断，再修复输出结构。" : "失败不会消失；修复后再跑一次，才能知道改变是否有效。",
    });
    this.root.querySelector<HTMLElement>('[data-testid="current-lesson"]')!.textContent = selected.title;
    this.root.querySelector<HTMLElement>('[data-testid="lesson-content"]')!.innerHTML = `
      <div class="lesson-grid"><div><strong>学习目标</strong><ul>${selected.learningGoals.map(item => `<li>${esc(item)}</li>`).join("")}</ul></div><div><strong>操作说明</strong><p>${esc(selected.operation.instructions)}</p></div><div><strong>完成条件</strong><p>${esc(selected.completionConditions.join("；"))}</p></div></div>`;
    const progressPanel = this.root.querySelector<HTMLElement>('[data-testid="progress-panel"]')!;
    progressPanel.innerHTML = `<div class="section-heading"><div><span class="eyebrow">成长记录</span><h2>你的证据进度</h2></div><span class="xp-badge" data-testid="xp-value">XP ${this.progressSnapshot.xp}</span></div><div class="progress-grid"><div><strong>当前 Unit</strong><span data-testid="progress-status">${this.progressSnapshot.states[selected.unitId] ?? "LOCKED"}</span></div><div><strong>已获得成就</strong><span>${this.progressSnapshot.achievements.length ? this.progressSnapshot.achievements.join("、") : "尚无"}</span></div><div><strong>保存状态</strong><span>${this.saved ? "SAVED · IndexedDB" : "尚未收藏成功作品"}</span></div></div><p class="small" data-testid="prototype-status">${this.progressSnapshot.xp > 0 ? `已完成可验证任务 · 奖励 ${this.progressSnapshot.xp / 10}` : "切片进行中 · 尚未获得奖励"}</p>`;

    const model: WorkbenchModel = {
      lesson: selected,
      draft: this.draft,
      exercise: this.exercise,
      runtime: this.runtimeState,
      latestBundle: this.latestBundle,
      latestRunId: this.latestRunId,
      busy: this.busy,
      saved: this.saved,
      error: this.error,
    };
    renderWorkbench(this.root.querySelector<HTMLElement>('[data-testid="exercise-workbench"]')!, model, {
      submit: input => void this.submit(input),
      retry: () => this.retry(),
      showHint: () => this.showHint(),
      exportArtifact: () => void this.exportArtifact(),
      toggleFixtures: () => this.toggleFixtures(),
    });
  }

  private async submit(input: PromptInput): Promise<void> {
    this.draft = input;
    this.busy = true;
    this.error = undefined;
    this.render();
    try {
      const exercise = await this.engine.submit(input);
      const runtimeRecord = await this.runtime.run(input, { injectMissingSchema: input.outputSchema.length === 0 });
      this.latestRunId = runtimeRecord.runId;
      this.exercise = exercise;
      this.runtimeState = this.runtime.getState();
      const evidence = { valid: Boolean(exercise.evidence.at(-1)?.valid), runId: runtimeRecord.runId, taskId: PROMPT_BUILDER_EXERCISE.exerciseId, independent: false };
      const event: ProgressEvent = evidence.valid
        ? { id: `completion:${runtimeRecord.runId}`, unitId: SLICE_LESSONS[0].unitId, kind: "completion", evidence }
        : { id: `failure:${runtimeRecord.runId}`, unitId: SLICE_LESSONS[0].unitId, kind: "failure", evidence };
      if (evidence.valid && runtimeRecord.validator.valid) {
        const bundle = await this.runtime.exportArtifacts(runtimeRecord.runId);
        await this.artifacts.collect(runtimeRecord.runId, { name: "artifact-bundle", value: bundle as unknown as LabValue });
        this.latestBundle = bundle;
        this.saved = true;
      }
      await this.progress.recordEvent(event);
      this.progressSnapshot = await this.progress.snapshot();
      this.phase = evidence.valid ? "SUCCESS" : "READY";
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
      this.phase = "ERROR";
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private retry(): void {
    try { this.draft = readPromptInput(this.root); } catch { /* keep the last valid draft while the error state is visible */ }
    this.exercise = this.engine.retry();
    this.hintRequested = false;
    this.phase = "READY";
    this.error = undefined;
    this.render();
  }

  private showHint(): void {
    this.hintRequested = true;
    const snapshot = this.engine.hint();
    this.exercise = this.hintRequested && snapshot.hint ? snapshot : { ...snapshot, hint: undefined };
    this.render();
  }

  private toggleFixtures(): void {
    const drawer = this.root.querySelector<HTMLElement>('[data-testid="fixture-list"]');
    if (!drawer) return;
    drawer.hidden = !drawer.hidden;
    if (!drawer.hidden) drawer.innerHTML = `<div class="fixture-grid">${DEFAULT_FIXTURES.map(source => `<article><strong>${esc(source.path)}</strong><pre>${esc(source.content)}</pre></article>`).join("")}</div>`;
  }

  private async exportArtifact(): Promise<void> {
    if (!this.latestBundle) return;
    const payload = JSON.stringify({ schemaVersion: "phase3-artifact-bundle-v1", manifest: this.latestBundle.manifest, files: this.latestBundle.files, fileHashes: this.latestBundle.fileHashes }, null, 2) + "\n";
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "artifact-bundle.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    this.saved = true;
    this.phase = "SAVED";
    this.render();
  }
}

function isStoredBundle(value: LabValue): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, LabValue>;
  return record.manifest !== null && typeof record.manifest === "object"
    && record.files !== null && typeof record.files === "object"
    && record.fileHashes !== null && typeof record.fileHashes === "object";
}

function baseStyles(): string { return warmThemeStyle(`
    :root { color-scheme: dark; font-family: ui-sans-serif, system-ui, sans-serif; color: #f5f7ff; background: #101827; }
    * { box-sizing: border-box; }
    body { margin: 0; min-width: 320px; background: radial-gradient(circle at 85% 0%, #284574 0, #101827 42%, #0d1422 100%); }
    button, input, textarea, select { font: inherit; }
    button { cursor: pointer; border: 0; border-radius: 999px; background: #ffd078; color: #111827; font-weight: 800; padding: .72rem 1rem; }
    button.secondary { background: #9ec4ff; } button.ghost { background: transparent; color: #c9d8fa; border: 1px solid #4b6595; } button:disabled { opacity: .42; cursor: not-allowed; }
    textarea, input, select { width: 100%; color: #f5f7ff; background: #0b1220; border: 1px solid #405b8d; border-radius: 10px; padding: .72rem; }
    textarea { min-height: 76px; resize: vertical; } pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #08101d; border-radius: 10px; padding: .8rem; max-height: 320px; overflow: auto; }
    h1, h2, h3, p { margin-top: 0; } h1 { color: #ffe19b; font-size: clamp(1.8rem, 4vw, 3rem); } h2 { color: #f7d995; } h3 { margin-bottom: .3rem; }
    .app-shell, .loading-shell, .error-shell { width: min(1240px, 100%); margin: 0 auto; padding: clamp(1rem, 3vw, 2.5rem); }
    .hero, .map-section, .current-section, .workbench-section, .progress-section { background: rgba(20, 32, 55, .9); border: 1px solid #344d7d; border-radius: 20px; padding: clamp(1rem, 2.5vw, 1.5rem); margin-bottom: 1rem; box-shadow: 0 16px 40px rgba(0,0,0,.18); }
    .hero { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; } .hero-state { display:flex; flex-direction:column; align-items:flex-end; gap:.4rem; color:#9ff0c4; font-weight:700; white-space:nowrap; }
    .eyebrow { color:#9bbdff; font-size:.75rem; letter-spacing:.09em; text-transform:uppercase; } .small { color:#aabbd8; font-size:.86rem; } .section-heading, .workbench-heading, .panel-title { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; }
    .guide-row { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:1rem; margin-bottom:1rem; } .guide-card { display:flex; gap:.8rem; align-items:flex-start; background:rgba(20,32,55,.86); border:1px solid #344d7d; border-radius:16px; padding:1rem; } .guide-avatar { width:3rem; height:3rem; display:grid; place-items:center; position:relative; overflow:hidden; border-radius:50%; background:#ffcf78; color:#18233a; font-size:1.5rem; flex:none; } .guide-avatar img { width:100%; height:100%; object-fit:cover; border-radius:50%; } .guide-avatar .fallback-symbol[hidden] { display:none; } .guide-role { display:block; color:#9bbdff; font-size:.82rem; margin-top:.2rem; } .guide-card p { margin:.5rem 0; color:#d5def2; } .guide-card small { color:#8fa4c7; }
    .map-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:.75rem; } .map-node { display:flex; gap:.7rem; align-items:center; text-align:left; border-radius:14px; padding:.8rem; background:#172744; color:#f5f7ff; border:1px solid #3d5889; } .map-node:disabled { opacity:.55; } .map-node.is-selected { border-color:#ffd078; box-shadow:0 0 0 2px rgba(255,208,120,.18); } .map-node[data-status="COMPLETED"], .map-node[data-status="MASTERED"] { border-color:#68d7a2; } .map-node[data-status="FAILED"] { border-color:#ff9d9d; } .map-node__number { display:grid; place-items:center; width:2rem; height:2rem; border-radius:50%; background:#345182; color:#ffe19b; font-weight:800; } .map-node__body { display:flex; flex-direction:column; gap:.25rem; } .map-node__body small { color:#aabbd8; }
    .saved-pill, .status-pill, .xp-badge { border-radius:999px; padding:.4rem .7rem; color:#132036; background:#9ff0c4; font-size:.78rem; font-weight:800; white-space:nowrap; } .status-pill { background:#ffd078; } .xp-badge { background:#ffcf78; }
    .lesson-grid, .progress-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:1rem; } .lesson-grid > div, .progress-grid > div, .micro-lesson { border:1px solid #3c5687; border-radius:12px; padding:.8rem; background:#172744; } .lesson-grid ul { margin-bottom:0; padding-left:1.2rem; } .micro-lesson { margin:1rem 0; display:flex; flex-direction:column; gap:.3rem; color:#cdd9ef; }
    .workbench-layout { display:grid; grid-template-columns:minmax(0, 1.2fr) minmax(280px, .8fr); gap:1rem; } .workbench-main, .panel { background:#15233d; border:1px solid #344d7d; border-radius:16px; padding:1rem; } .field-label { display:block; margin:.8rem 0 .35rem; color:#afc2e5; font-size:.86rem; } .actions { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:1rem; } .actions button { margin:0; } .status-line { color:#9ff0c4; font-weight:800; margin:.9rem 0 0; } .hint-box, .diagnosis { display:flex; flex-direction:column; gap:.3rem; border-left:3px solid #ffd078; padding:.65rem .8rem; margin-top:.7rem; background:rgba(255,208,120,.08); color:#dbe5f8; } .error-box { color:#ffb2b2; border:1px solid #a75d65; border-radius:10px; padding:.7rem; } .fixture-drawer { margin-top:1rem; } .fixture-grid { display:grid; gap:.7rem; } .fixture-grid article { border:1px solid #3c5687; border-radius:10px; padding:.7rem; } .fixture-grid pre { margin-bottom:0; }
    .progress-grid > div { display:flex; flex-direction:column; gap:.35rem; } .progress-grid span { color:#9ff0c4; font-weight:700; }
    .loading-shell, .error-shell { min-height:100vh; display:grid; align-content:center; } .error-shell pre { color:#ffb2b2; }
    @media (max-width: 820px) { .hero, .workbench-layout { grid-template-columns:1fr; display:grid; } .hero-state { align-items:flex-start; } .map-grid, .lesson-grid, .progress-grid, .guide-row { grid-template-columns:1fr; } }
  `); }
