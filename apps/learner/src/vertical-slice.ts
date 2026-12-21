import { warmThemeStyle } from "./design-tokens";
import {
  DEFAULT_FIXTURES,
  LearningRuntime,
  REQUIRED_OUTPUT_FIELDS,
  type PromptFormat,
  type PromptInput,
} from "../../../packages/learning-runtime/src/index";

const MICROTEACH = [
  ["m0_ai_boundary", "AI 能力边界：模型输出需要证据核验。"],
  ["m0_verify", "输出验证：来源、未知项和验收条件要分开看。"],
  ["m1_terminal", "虚拟终端：路径和命令回显不是同一件事。"],
  ["m1_files", "文件边界：输入、工作文件和输出 artifact 不覆盖。"],
  ["m2_state", "状态：先表示资料是否读取、字段是否存在。"],
  ["m2_control_flow", "控制流：先检查，再生成；缺信息就暂停。"],
  ["m2_function_io", "输入输出：每一步都要有最小契约和错误返回。"],
] as const;

const esc = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function createVerticalSlice(root: HTMLElement): void {
  const runtime = new LearningRuntime({ providerVersion: "mock-provider-v1" });
  runtime.exposePrerequisites(MICROTEACH.map(([unitId]) => unitId));
  let latestRunId = runtime.getState().runs.at(-1)?.runId;

  root.innerHTML = `
    <style>${warmThemeStyle(`
      :root { color-scheme: dark; font-family: ui-sans-serif, system-ui, sans-serif; background: #101624; color: #edf2ff; }
      * { box-sizing: border-box; }
      body { margin: 0; background: radial-gradient(circle at top right, #23375e, #101624 50%); }
      main { max-width: 1180px; margin: 0 auto; padding: 28px; }
      header, section { background: rgba(20, 30, 52, .88); border: 1px solid #344b78; border-radius: 18px; padding: 20px; margin-bottom: 18px; box-shadow: 0 14px 32px rgba(0,0,0,.18); }
      h1, h2, h3 { margin-top: 0; }
      h1 { color: #ffdd9a; }
      .eyebrow { color: #8cb5ff; letter-spacing: .08em; text-transform: uppercase; font-size: .78rem; }
      .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .card { border: 1px solid #435b8b; border-radius: 14px; padding: 14px; background: #182542; }
      .map-card[data-status="已完成"] { border-color: #67d6a1; }
      .map-card[data-status="进行中"] { border-color: #ffca6e; }
      .label { display: block; color: #aab9d7; font-size: .86rem; margin: 12px 0 6px; }
      input, textarea, select { width: 100%; color: #f5f8ff; background: #0d1526; border: 1px solid #48639a; border-radius: 9px; padding: 10px; font: inherit; }
      textarea { min-height: 78px; resize: vertical; }
      button { color: #101624; background: #ffcf7a; border: 0; border-radius: 999px; padding: 10px 16px; margin: 8px 8px 0 0; font-weight: 700; cursor: pointer; }
      button.secondary { background: #91b7ff; }
      button.danger { background: #ff9d9d; }
      button:disabled { cursor: not-allowed; opacity: .45; }
      pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #0a1120; border-radius: 10px; padding: 12px; min-height: 78px; }
      .status { color: #9ff0c4; font-weight: 700; }
      .warning { color: #ffcf7a; }
      .small { color: #aab9d7; font-size: .9rem; }
      @media (max-width: 680px) { main { padding: 14px; } }
    `)}</style>
    <main data-app="agent-village-phase2">
      <header>
        <div class="eyebrow">Agent 新手村 2.0 · Phase 2 Prototype</div>
        <h1>工作资料整理与结构化简报</h1>
        <p>这是一个离线可运行的 AI 工作流设计与验证切片，不是完整可独立部署的 AI 应用。</p>
        <p class="status" data-testid="app-health">LOCAL_HTTP_READY</p>
      </header>
      <section>
        <h2>世界地图 · 资料整理航线</h2>
        <div class="grid" data-testid="map-status"></div>
        <p class="small">培培：先把目标和输出契约说清楚。小黑：失败证据要留下，修复后再跑一次。</p>
        <p data-testid="prototype-status" class="status"></p>
      </section>
      <section>
        <h2>前置微教学（仅记录 exposed）</h2>
        <div class="grid" data-testid="microteach-list"></div>
      </section>
      <section>
        <h2>1. 查看虚拟资料</h2>
        <button class="secondary" data-action="toggle-files">显示 / 隐藏资料</button>
        <div data-testid="fixture-list" hidden></div>
      </section>
      <section>
        <h2>2. Prompt Builder</h2>
        <p class="small">编辑真实字段：goal、sources、output_schema、constraints、format。</p>
        <label class="label" for="goal">goal</label>
        <textarea id="goal" data-field="goal">把工作资料整理成结构化简报</textarea>
        <label class="label" for="sources">sources</label>
        <textarea id="sources" data-field="sources">${DEFAULT_FIXTURES.map((source) => source.path).join("\n")}</textarea>
        <label class="label" for="output-schema">output_schema</label>
        <input id="output-schema" data-field="output-schema" value="${REQUIRED_OUTPUT_FIELDS.join(",")}" />
        <label class="label" for="constraints">constraints（用分号分隔）</label>
        <input id="constraints" data-field="constraints" value="只使用内置资料;标记未知项;不要编造事实" />
        <label class="label" for="format">format</label>
        <select id="format" data-field="format"><option value="brief">brief</option><option value="table">table</option></select>
        <div>
          <button data-action="run">运行 MockProvider</button>
          <button class="danger" data-action="inject-failure">注入 OUTPUT_SCHEMA_MISSING</button>
          <button class="secondary" data-action="complete" disabled>完成本次原型</button>
          <button class="secondary" data-action="export" disabled>导出 artifact-manifest.json</button>
        </div>
        <p data-testid="run-status" class="warning">NOT_RUN</p>
      </section>
      <section>
        <h2>3. Evidence / Diagnosis / Repair / Retry</h2>
        <pre data-testid="evidence">尚未运行。</pre>
      </section>
      <section>
        <h2>4. Artifact Preview</h2>
        <pre data-testid="artifact-preview">尚未生成。</pre>
      </section>
    </main>
  `;

  const field = <T extends HTMLElement>(name: string): T => {
    const element = root.querySelector<T>(`[data-field="${name}"]`);
    if (!element) throw new Error(`FIELD_MISSING:${name}`);
    return element;
  };
  const runButton = root.querySelector<HTMLButtonElement>('[data-action="run"]')!;
  const failureButton = root.querySelector<HTMLButtonElement>('[data-action="inject-failure"]')!;
  const completeButton = root.querySelector<HTMLButtonElement>('[data-action="complete"]')!;
  const exportButton = root.querySelector<HTMLButtonElement>('[data-action="export"]')!;
  const evidence = root.querySelector<HTMLElement>('[data-testid="evidence"]')!;
  const runStatus = root.querySelector<HTMLElement>('[data-testid="run-status"]')!;
  const artifactPreview = root.querySelector<HTMLElement>('[data-testid="artifact-preview"]')!;
  const prototypeStatus = root.querySelector<HTMLElement>('[data-testid="prototype-status"]')!;

  const readInput = (): PromptInput => ({
    goal: field<HTMLTextAreaElement>("goal").value,
    sources: DEFAULT_FIXTURES.filter((source) => field<HTMLTextAreaElement>("sources").value.split("\n").includes(source.path)),
    outputSchema: field<HTMLInputElement>("output-schema").value.split(",").map((item) => item.trim()).filter(Boolean),
    constraints: field<HTMLInputElement>("constraints").value.split(";").map((item) => item.trim()).filter(Boolean),
    format: field<HTMLSelectElement>("format").value as PromptFormat,
  });

  const render = (lastRun?: { runId: string }): void => {
    const state = runtime.getState();
    const latest = state.runs.at(-1);
    const valid = Boolean(latest?.validator.valid);
    latestRunId = lastRun?.runId ?? latestRunId ?? latest?.runId;
    root.querySelector<HTMLElement>('[data-testid="microteach-list"]')!.innerHTML = MICROTEACH.map(([unitId, text]) => `<div class="card" data-exposed="${state.exposedPrerequisites.includes(unitId)}"><strong>${unitId}</strong><p>${text}</p><span class="small">exposed · 不自动 mastered</span></div>`).join("");
    root.querySelector<HTMLElement>('[data-testid="map-status"]')!.innerHTML = ["m0_prompt_context", "m1_artifact", "m2_trace"].map((unitId) => {
      const done = state.prototypeProgress.completedUnitIds.includes(unitId);
      const current = state.prototypeProgress.currentUnitId === unitId && !done;
      const status = done ? "已完成" : current ? "进行中" : "未解锁";
      return `<div class="card map-card" data-status="${status}"><strong>${unitId}</strong><p>${status}</p></div>`;
    }).join("");
    root.querySelector<HTMLElement>('[data-testid="map-status"]')!.setAttribute("aria-label", state.prototypeProgress.completedUnitIds.join(","));
    prototypeStatus.textContent = state.completion.prototypeCompleted ? `原型切片已完成 · 奖励 ${state.completion.rewardCount}` : "原型切片进行中 · 尚未获得奖励";
    runStatus.textContent = latest ? (latest.validator.valid ? "VALIDATOR_PASS" : `VALIDATOR_FAIL:${latest.errorCode ?? "UNKNOWN"}`) : "NOT_RUN";
    completeButton.disabled = !valid;
    exportButton.disabled = !latest;
    evidence.textContent = JSON.stringify({ status: state.status, runs: state.runs.map((run) => ({ runId: run.runId, errorCode: run.errorCode, diagnosis: run.diagnosis, validator: run.validator, requestHash: run.provider.requestHash, semanticOutputHash: run.provider.semanticOutputHash })), repairs: state.repairs, exposedPrerequisites: state.exposedPrerequisites }, null, 2);
    artifactPreview.textContent = latest?.provider.output ? JSON.stringify(latest.provider.output, null, 2) : "尚未生成成功 artifact。";
  };

  const run = async (injectMissingSchema = false): Promise<void> => {
    try {
      const result = await runtime.run(readInput(), { injectMissingSchema });
      latestRunId = result.runId;
      if (injectMissingSchema) field<HTMLInputElement>("output-schema").value = "";
      render(result);
    } catch (error) {
      evidence.textContent = String(error);
      runStatus.textContent = "RUN_ERROR";
    }
  };

  root.querySelector('[data-action="toggle-files"]')!.addEventListener("click", () => {
    const list = root.querySelector<HTMLElement>('[data-testid="fixture-list"]')!;
    list.hidden = !list.hidden;
    list.innerHTML = `<div class="card">${DEFAULT_FIXTURES.map((source) => `<strong>${esc(source.path)}</strong><pre>${esc(source.content)}</pre>`).join("")}</div>`;
  });
  runButton.addEventListener("click", () => void run(false));
  failureButton.addEventListener("click", () => void run(true));
  completeButton.addEventListener("click", async () => {
    if (!latestRunId) return;
    try { await runtime.submitCompletion(latestRunId); render(); } catch (error) { evidence.textContent = String(error); }
  });
  exportButton.addEventListener("click", async () => {
    if (!latestRunId) return;
    try {
      const bundle = await runtime.exportArtifacts(latestRunId);
      const blob = new Blob([bundle.files["artifact-manifest.json"]], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "artifact-manifest.json";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) { evidence.textContent = String(error); }
  });
  render();
}
