import type { LessonContent } from "../../../packages/course-schema/src/content-types";
import type { ExerciseSnapshot } from "../../../packages/exercise-engine/src/types";
import { DEFAULT_FIXTURES, REQUIRED_OUTPUT_FIELDS, type PromptInput, type RuntimeState, type SemanticOutput } from "../../../packages/learning-runtime/src/index";
import type { ArtifactBundle } from "../../../packages/learning-runtime/src/types";

export interface WorkbenchModel {
  lesson: LessonContent;
  draft: PromptInput;
  exercise: ExerciseSnapshot<SemanticOutput>;
  runtime: RuntimeState;
  latestBundle?: ArtifactBundle;
  latestRunId?: string;
  busy: boolean;
  saved: boolean;
  error?: string;
}
export interface WorkbenchActions {
  submit: (input: PromptInput) => void;
  retry: () => void;
  showHint: () => void;
  exportArtifact: () => void;
  toggleFixtures: () => void;
}

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const json = (value: unknown): string => esc(JSON.stringify(value, null, 2));

export function defaultPromptInput(): PromptInput {
  return {
    goal: "把工作资料整理成结构化简报",
    sources: [...DEFAULT_FIXTURES],
    outputSchema: [...REQUIRED_OUTPUT_FIELDS],
    constraints: ["只使用内置资料", "标记未知项", "不要编造事实"],
    format: "brief",
  };
}

export function readPromptInput(root: ParentNode): PromptInput {
  const value = <T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(name: string): T => {
    const element = root.querySelector<T>(`[data-field="${name}"]`);
    if (!element) throw new Error(`FIELD_MISSING:${name}`);
    return element;
  };
  const sourcePaths = value<HTMLTextAreaElement>("sources").value.split("\n").map(item => item.trim()).filter(Boolean);
  const sources = DEFAULT_FIXTURES.filter(source => sourcePaths.includes(source.path));
  return {
    goal: value<HTMLTextAreaElement>("goal").value,
    sources,
    outputSchema: value<HTMLTextAreaElement>("output-schema").value.split(",").map(item => item.trim()).filter(Boolean),
    constraints: value<HTMLInputElement>("constraints").value.split(";").map(item => item.trim()).filter(Boolean),
    format: value<HTMLSelectElement>("format").value as PromptInput["format"],
  };
}

function statusLabel(model: WorkbenchModel): string {
  if (model.busy) return "VALIDATING";
  if (model.error) return "UI_ERROR";
  if (model.exercise.state.status === "COMPLETED") return "VALIDATOR_PASS · 可记录完成";
  if (model.exercise.state.status === "FAILED" || model.exercise.state.status === "STOPPED") {
    return `VALIDATOR_FAIL · ${model.exercise.evidence.at(-1)?.errorCode ?? "UNKNOWN"}`;
  }
  return "READY · 等待一次可观察运行";
}

function renderEvidence(model: WorkbenchModel): string {
  const attempts = model.exercise.evidence.map(attempt => ({
    attempt: attempt.attempt,
    valid: attempt.valid,
    errorCode: attempt.errorCode,
    details: attempt.details,
  }));
  const runs = model.runtime.runs.map(run => ({
    runId: run.runId,
    errorCode: run.errorCode,
    diagnosis: run.diagnosis,
    validator: run.validator,
    requestHash: run.provider.requestHash,
    semanticOutputHash: run.provider.semanticOutputHash,
  }));
  return json({ attempts, runs, repairs: model.runtime.repairs });
}

export function renderWorkbench(container: HTMLElement, model: WorkbenchModel, actions: WorkbenchActions): void {
  const playable = model.lesson.operation.exerciseId === "prompt-builder";
  if (!playable) {
    container.innerHTML = `
      <div class="workbench-layout">
        <div class="workbench-main spec-only-card"><div class="workbench-heading"><div><span class="eyebrow">课程内容已发布 · ${esc(model.lesson.unitId)}</span><h2>${esc(model.lesson.title)}</h2></div><span class="status-pill" data-testid="exercise-status">SPEC_ONLY</span></div><p>${esc(model.lesson.explanation)}</p><p class="small">这个单元已进入世界地图，但本轮尚未提供可验证的练习执行器。阅读、查看前置关系不会产生完成、XP 或成就。</p></div>
        <aside class="workbench-side"><section class="panel" data-testid="trace-panel"><div class="panel-title"><h3>Trace / Evidence</h3><span class="small">尚未运行</span></div><pre data-testid="evidence">SPEC_ONLY · NO_EXECUTION</pre></section><section class="panel" data-testid="artifact-panel"><div class="panel-title"><h3>Artifact</h3><span class="small">EMPTY</span></div><pre data-testid="artifact-preview">本单元尚未生成作品。</pre><p data-testid="artifact-status" class="small">EMPTY · 无可导出 artifact</p></section></aside>
      </div>`;
    return;
  }
  const lastAttempt = model.exercise.evidence.at(-1);
  const canRetry = model.exercise.state.status === "FAILED";
  const canSubmit = model.exercise.state.status === "READY" && !model.busy;
  const canExport = Boolean(model.latestBundle) && !model.busy;
  const hint = model.exercise.hint ?? (canRetry ? "点击查看提示，提示只会指出检查方向，不会给出完整答案。" : "完成一次失败运行后，这里会保留证据与提示。");
  container.innerHTML = `
    <div class="workbench-layout">
      <div class="workbench-main">
        <div class="workbench-heading">
          <div><span class="eyebrow">可验证练习 · ${esc(model.lesson.unitId)}</span><h2>${esc(model.lesson.title)}</h2></div>
          <span class="status-pill" data-testid="exercise-status">${esc(statusLabel(model))}</span>
        </div>
        <p class="lesson-explanation">${esc(model.lesson.explanation)}</p>
        <div class="micro-lesson"><strong>前置微教学</strong><span>输出契约、证据回查、失败后修复都在本次切片中嵌入；展示教学不等于能力已掌握。</span></div>
        <label class="field-label" for="goal">目标 goal</label>
        <textarea id="goal" data-field="goal">${esc(model.draft.goal)}</textarea>
        <label class="field-label" for="sources">资料 sources（每行一个内置路径）</label>
        <textarea id="sources" data-field="sources">${esc(model.draft.sources.map(source => source.path).join("\n"))}</textarea>
        <label class="field-label" for="output-schema">输出结构 output_schema（逗号分隔）</label>
        <textarea id="output-schema" data-field="output-schema">${esc(model.draft.outputSchema.join(","))}</textarea>
        <label class="field-label" for="constraints">约束 constraints（分号分隔）</label>
        <input id="constraints" data-field="constraints" value="${esc(model.draft.constraints.join(";"))}" />
        <label class="field-label" for="format">展示格式 format</label>
        <select id="format" data-field="format">
          <option value="brief" ${model.draft.format === "brief" ? "selected" : ""}>brief · 结构化简报</option>
          <option value="table" ${model.draft.format === "table" ? "selected" : ""}>table · 字段表格</option>
        </select>
        <div class="actions">
          <button data-action="submit-exercise" ${canSubmit ? "" : "disabled"}>${model.busy ? "运行中…" : "运行并验证"}</button>
          <button class="secondary" data-action="retry" ${canRetry && !model.busy ? "" : "disabled"}>修复后重试</button>
          <button class="ghost" data-action="show-hint" ${canRetry ? "" : "disabled"}>显示提示</button>
          <button class="ghost" data-action="toggle-files">查看内置资料</button>
          <button class="secondary" data-action="export-artifact" ${canExport ? "" : "disabled"}>导出 artifact bundle</button>
        </div>
        <p class="status-line" data-testid="run-status">${esc(statusLabel(model))}</p>
        ${model.error ? `<p class="error-box" data-testid="error-state">${esc(model.error)}</p>` : ""}
        <div class="hint-box" data-testid="hint-panel"><strong>提示</strong><span>${esc(hint)}</span></div>
        <div class="fixture-drawer" data-testid="fixture-list" hidden></div>
      </div>
      <aside class="workbench-side">
        <section class="panel" data-testid="trace-panel"><div class="panel-title"><h3>Trace / Evidence</h3><span class="small">只显示可观察事件</span></div><pre data-testid="evidence">${renderEvidence(model)}</pre><div class="diagnosis" data-testid="diagnosis-panel">${lastAttempt?.errorCode ? `<strong>${esc(lastAttempt.errorCode)}</strong><span>${esc(String(lastAttempt.details?.mode ?? "保留失败证据，可按提示修复后重试。"))}</span>` : "尚无失败诊断。"}</div></section>
        <section class="panel" data-testid="artifact-panel"><div class="panel-title"><h3>Artifact</h3><span class="small">保存状态：${model.saved ? "SAVED" : "未保存"}</span></div><pre data-testid="artifact-preview">${model.latestBundle ? json(model.latestBundle.manifest) : "通过验证后生成 prompt.md、work_brief.md、execution_trace.json 和 artifact-manifest.json。"}</pre><p data-testid="artifact-status" class="small">${model.latestBundle ? "SUCCESS · bundle 已收藏，可下载" : "EMPTY · 尚未有通过验证的作品"}</p></section>
      </aside>
    </div>
  `;
  container.querySelector<HTMLButtonElement>('[data-action="submit-exercise"]')?.addEventListener("click", () => {
    try { actions.submit(readPromptInput(container)); } catch (error) { actions.submit({ ...defaultPromptInput(), outputSchema: [] }); }
  });
  container.querySelector<HTMLButtonElement>('[data-action="retry"]')?.addEventListener("click", actions.retry);
  container.querySelector<HTMLButtonElement>('[data-action="show-hint"]')?.addEventListener("click", actions.showHint);
  container.querySelector<HTMLButtonElement>('[data-action="export-artifact"]')?.addEventListener("click", actions.exportArtifact);
  container.querySelector<HTMLButtonElement>('[data-action="toggle-files"]')?.addEventListener("click", actions.toggleFixtures);
}
