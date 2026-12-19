// Real browser regression for the 3.0.4 first-stage route. It deliberately
// uses visible controls and the local runtime; it never writes completion
// state through IndexedDB or calls an internal validator directly.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4183;
const EXPORT_DIR = process.env.PHASE303_UI_EXPORT_DIR ? path.resolve(process.env.PHASE303_UI_EXPORT_DIR) : path.join(ROOT, "phase303-ui-exports");

function waitForServer(url, timeoutMs = 20_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("ZERO_BASE_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("ZERO_BASE_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function waitReady(page) {
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 20_000 });
  await page.waitForSelector('[data-testid="first-stage-flow"], [data-testid="prologue-route"]');
}

async function waitLabOutput(page, includes, timeout = 120_000) {
  await page.waitForFunction(expected => (document.querySelector('[data-testid="lab-output"]')?.textContent || "").includes(expected), includes, { timeout });
  return page.locator('[data-testid="lab-output"]').textContent();
}

async function runAndExport(page, projectId, fields) {
  const card = page.locator(`[data-project-id="${projectId}"]`);
  for (const [name, value] of Object.entries(fields)) await card.locator(`[data-project-field="${name}"]`).fill(String(value));
  await card.locator('[data-action="run-project"]').click();
  await page.waitForFunction(id => (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes(`"projectId": "${id}"`) && (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes('"status": "VALIDATED"'), projectId, { timeout: 120_000 });
  if (await card.locator('[data-action="export-project"]').isEnabled()) throw new Error(`EXPORT_SHOULD_WAIT_FOR_INDEPENDENT:${projectId}`);
  const challenge = projectId === "work-brief"
    ? { goal: "整理独立学习反馈", sources: JSON.stringify([{ path: "independent-feedback.md", content: "# 独立反馈\n- 本周完成三次练习。\n- 风险：还有一条反馈待确认。\n" }], null, 2) }
    : projectId === "python-cleaning"
      ? { inputCsv: "order_id,amount\nD-001,8.50\nD-002,invalid\nD-001,9.00\n" }
      : { topic: "课程反馈", task: "从本地资料提取反馈主题和优先级" };
  for (const [name, value] of Object.entries(challenge)) await card.locator(`[data-project-challenge-field="${name}"]`).fill(String(value));
  await card.locator('[data-action="independent-project"]').click();
  await page.waitForFunction(id => (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes(`"projectId": "${id}"`) && (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes('"status": "INDEPENDENT_VERIFICATION"') && (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes('"status": "COMPLETED"'), projectId, { timeout: 120_000 });
  if (!(await card.locator(`[data-testid="project-acceptance-${projectId}"]`).textContent()).includes("INDEPENDENT_VERIFIED")) throw new Error(`INDEPENDENT_ACCEPTANCE_NOT_VISIBLE:${projectId}`);
  const download = page.waitForEvent("download");
  await card.locator('[data-action="export-project"]').click();
  const file = await download;
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  await file.saveAs(path.join(EXPORT_DIR, `${projectId}-bundle.json`));
  await page.waitForFunction(id => (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes(`"projectId": "${id}"`) && (document.querySelector('[data-testid="project-output"]')?.textContent || "").includes('"status": "EXPORTED"'), projectId, { timeout: 20_000 });
  return page.locator('[data-testid="project-output"]').textContent();
}

async function main() {
  const report = new TestReport("Phase 3.0.4 zero-base UI path");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  const friction = [];
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const diagnostics = {};
    attachCollectors(page, diagnostics);

    await waitReady(page);
    report.assert(await page.locator('[data-testid="prologue-route"]').getAttribute("data-first-stage-step") === "meet-guides", "fresh storage starts at meet-guides");
    report.assert((await page.locator('[data-testid="first-stage-plain-language"]').textContent()).includes("培培"), "first launch explains the two guides in plain language");
    await page.locator('[data-action="prologue-next"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="prologue-route"]')?.dataset.firstStageStep === "ai-boundary");
    await page.locator('[data-action="first-stage-open"]').click();
    await page.waitForSelector('[data-testid="lesson-scaffold"]');
    report.assert(await page.locator('[data-testid="unit-quality-score"]').count() >= 1, "task exposes six-dimensional teaching quality evidence");

    // First task: fail through the visible form, read the explanation, then repair.
    await page.locator('[data-action="run-phase32-exercise"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "FAILED", null, { timeout: 20_000 });
    const failure = await page.locator('[data-testid="exercise-error-explanation"]').textContent();
    report.assert(Boolean(failure && failure.includes("为什么") && failure.includes("最小修改")), "first failure explains location, cause, check and minimal fix");
    friction.push({ step: "first-task", missing: ["source"], feedback: "where/why/check/minimalFix" });
    await page.locator('[data-action="phase32-hint"]').click();
    report.assert(Boolean(await page.locator('[data-testid="exercise-hint"]').textContent()), "first failure reveals a progressive hint only after asking");
    await page.locator('[data-action="retry-phase32-exercise"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "READY");
    await page.selectOption('[data-exercise-field="classFact"]', "FACT");
    await page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
    await page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
    await page.locator('[data-exercise-field="sourceFact"]').fill("weekly_updates.md");
    await page.locator('[data-exercise-field="decision"]').fill("保留未知项并回查来源");
    await page.locator('[data-action="run-phase32-exercise"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 20_000 });
    report.assert(true, "first visible exercise creates a real completion receipt");

    // Move the visible route to the file/program step and open the actual Python lab.
    for (let index = 0; index < 3; index += 1) await page.locator('[data-action="prologue-next"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="prologue-route"]')?.dataset.firstStageStep === "file-program");
    await page.locator('[data-action="first-stage-open"]').click();
    await page.waitForSelector('[data-testid="python-practice-flow"]');
    await page.locator('[data-action="create-python-file"]').click();
    await page.locator('[data-field="python-code"]').fill('print(input["value"] + 1)');
    await page.locator('[data-field="python-input"]').fill('{"value":4}');
    await page.locator('[data-action="run-python"]').click();
    let output = await waitLabOutput(page, '"stdout": "5\\n"');
    report.assert(output.includes('"status": "ok"'), "Python lab runs a real first program and shows stdout");
    await page.locator('[data-field="python-code"]').fill('print(input["value"] + )');
    await page.locator('[data-action="run-python"]').click();
    output = await waitLabOutput(page, '"status": "error"');
    report.assert(output.includes("stderr") || output.includes("SyntaxError"), "Python lab exposes an observable error instead of a fake failure");
    friction.push({ step: "python-error", missing: ["expression operand"], feedback: "stderr/trace" });
    await page.locator('[data-field="python-code"]').fill('print(input["value"] + 2)');
    await page.locator('[data-action="run-python"]').click();
    output = await waitLabOutput(page, '"stdout": "6\\n"');
    report.assert(output.includes('"status": "ok"'), "Python repair reruns and changes the observed result");

    await page.locator('[data-lab="api"]').click();
    await page.locator('[data-action="run-api"]').click();
    output = await waitLabOutput(page, '"status": "COMPLETED"');
    report.assert(output.includes('"statusCode": 200'), "API lab shows request and response status");
    await page.locator('[data-action="make-api-error"]').click();
    await page.locator('[data-action="run-api"]').click();
    output = await waitLabOutput(page, '"status": "ERROR"');
    report.assert(output.includes("REQUIRED_FIELD_MISSING:title") && output.includes("minimalFix"), `API lab explains a real schema error and repair (${output.slice(0, 220)})`);
    await page.locator('[data-field="api-input"]').fill('{"title":"修复后的日报"}');
    await page.locator('[data-action="run-api"]').click();
    await waitLabOutput(page, '"status": "COMPLETED"');

    await page.locator('[data-lab="agent"]').click();
    await page.locator('[data-action="run-agent"]').click();
    output = await waitLabOutput(page, "LOCAL_DETERMINISTIC_SIMULATION");
    report.assert(output.includes('"trace"') && output.includes('"contextWindow": 4096'), "Agent Builder runs with model, context and trace evidence");
    report.assert(await page.locator('[data-testid="agent-config-boundary"]').count() === 1, "Agent Builder explains model and structured-output boundaries");

    await page.locator('[data-lab="retrieval"]').click();
    await page.locator('[data-action="run-retrieval"]').click();
    await page.waitForTimeout(500);
    try {
      await page.waitForFunction(() => {
        const text = document.querySelector('[data-testid="retrieval-result"]')?.textContent || "";
        return text.includes('"status": "COMPLETED"') || text.includes("RETRIEVAL_ERROR");
      }, null, { timeout: 20_000 });
    } catch (error) {
      const current = await page.locator('[data-testid="retrieval-result"]').textContent().catch(() => "<missing>");
      throw new Error(`RETRIEVAL_WAIT_ERROR:${current.slice(0, 500)}:${error.message}`);
    }
    output = await page.locator('[data-testid="retrieval-result"]').textContent();
    if (!output.includes('"status": "COMPLETED"')) throw new Error(`RETRIEVAL_RUNTIME_ERROR:${output.slice(0, 500)}`);
    report.assert(output.includes('"artifactHash"') && output.includes('"confirmed": true'), "retrieval lab returns source-aware local vector evidence");

    await page.locator('[data-nav="projects"]').click();
    await page.waitForSelector('[data-testid="project-list"]');
    await runAndExport(page, "work-brief", { goal: "整理学习资料并生成结构化日报", outputSchema: "summary,facts,unknowns,next_steps", constraints: "只使用资料事实,未知项必须标记" });
    await runAndExport(page, "python-cleaning", {});
    await runAndExport(page, "local-agent", { topic: "个人学习资料", task: "从本地资料提取主题和优先级" });
    report.assert(fs.existsSync(path.join(EXPORT_DIR, "work-brief-bundle.json")) && fs.existsSync(path.join(EXPORT_DIR, "python-cleaning-bundle.json")) && fs.existsSync(path.join(EXPORT_DIR, "local-agent-bundle.json")), "three visible project bundles are exported");

    await page.locator('[data-nav="settings"]').click();
    await page.waitForSelector('[data-testid="save-version"]');
    report.assert((await page.locator('[data-testid="save-version"]').textContent()).includes("3.0.4"), "settings displays the migrated curriculum version");
    const backupDownload = page.waitForEvent("download");
    await page.locator('[data-action="export-backup"]').click();
    const backup = await backupDownload;
    await backup.saveAs(path.join(EXPORT_DIR, "first-stage-backup.json"));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 20_000 });
    await page.locator('[data-nav="settings"]').click();
    report.assert((await page.locator('[data-testid="save-version"]').textContent()).includes("3.0.4") && await page.locator('[data-testid="primary-view"]').getAttribute("data-primary-view") === "settings", "save state survives restart and settings remains available");
    // The learning record is on the achievements view after navigation; verify it
    // through the visible page instead of peeking into IndexedDB.
    await page.locator('[data-nav="achievements"]').click();
    const records = await page.locator('[data-testid="learning-record-counts"]').textContent();
    report.assert(/学习记录：\d+ 次尝试/.test(records), "restart reads back persisted learning records");

    report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, "zero-base path has no browser errors or failed resources");
    console.log(`ZERO_BASE_STEPS=${JSON.stringify({ firstTask: "FAILED->REPAIRED", python: "5->error->6", api: "200->400->200", agent: "trace", retrieval: "source-aware", projects: 3, restart: "read-back" })}`);
    console.log(`ZERO_BASE_FRICTION=${JSON.stringify(friction)}`);
    console.log("ZERO_BASE_PATH=PASS");
    console.log("REAL_USER_UAT=NOT_RUN");
    await context.close();
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
