// Automated curriculum regression for three learner profiles. These browser
// flows exercise the real local UI/runtime; they are not a substitute for a
// human zero-knowledge UAT session.
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4182;

function waitForServer(url, timeoutMs = 20_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("VIRTUAL_LEARNER_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("VIRTUAL_LEARNER_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function ready(page) {
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 20_000 });
  await page.waitForSelector('[data-testid="first-stage-plain-language"]');
  await page.click('[data-action="prologue-next"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="prologue-route"]')?.dataset.firstStageStep === "ai-boundary", null, { timeout: 5_000 });
  if (await page.locator('[data-testid="world-learning-contract"]').count() !== 8) throw new Error("WORLD_CONTRACT_UI_COUNT_MISMATCH");
  await page.click('[data-nav="task"]');
  await page.waitForSelector('[data-testid="lesson-scaffold"]');
}

async function fillClassifier(page, source) {
  await page.selectOption('[data-exercise-field="classFact"]', "FACT");
  await page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
  await page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
  await page.fill('[data-exercise-field="sourceFact"]', source);
  await page.fill('[data-exercise-field="decision"]', "保留未知项并回查来源");
}

async function guidedRepair(page) {
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "FAILED", null, { timeout: 15_000 });
  const failure = await page.locator('[data-testid="exercise-error-explanation"]').textContent();
  if (!failure || !failure.includes("为什么") || !failure.includes("最小修改")) throw new Error("FAILURE_REPAIR_TEACHING_MISSING");
  await page.click('[data-action="phase32-hint"]');
  const hint = await page.locator('[data-testid="exercise-hint"]').textContent();
  if (!hint) throw new Error("PROGRESSIVE_HINT_MISSING");
  await page.click('[data-action="retry-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "READY", null, { timeout: 5_000 });
  await fillClassifier(page, "weekly_updates.md");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 15_000 });
  return { failure, hint };
}

async function learnerNoCode(page) {
  await ready(page);
  const firstStage = await page.locator('[data-testid="first-stage-action"]').textContent();
  const contract = await page.locator('[data-testid="teaching-contract"]').textContent();
  const term = await page.locator('[data-testid="lesson-term"]').textContent();
  const operation = await page.locator('[data-testid="lesson-operation"]').textContent();
  if (!firstStage || !contract || !term || !operation) throw new Error("BEGINNER_FIRST_STAGE_CONTRACT_MISSING");
  const repair = await guidedRepair(page);
  const evidence = await page.evaluate(() => ({
    workbench: Boolean(document.querySelector('[data-testid="workbench-link"]')),
    runRecord: Boolean(document.querySelector('[data-testid="environment-run-record"]')),
    trace: Boolean(document.querySelector('[data-testid="environment-tool-trace"]')),
    artifact: Boolean(document.querySelector('[data-testid="artifact-preview"]')?.textContent?.includes("receipt")),
  }));
  if (!Object.values(evidence).every(Boolean)) throw new Error(`BEGINNER_EVIDENCE_MISSING:${JSON.stringify(evidence)}`);
  return { profile: "NO_CODE", hints: 1, failureExplained: repair.failure.includes("为什么") && repair.failure.includes("最小修改"), evidence };
}

async function learnerAiUser(page) {
  await ready(page);
  await page.click('[data-action="lesson-mode"][data-teaching-mode="ASSISTED"]');
  await page.waitForSelector('[data-testid="mode-help"]');
  await fillClassifier(page, "weekly_updates.md");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 15_000 });
  await page.click('[data-action="lesson-mode"][data-teaching-mode="INDEPENDENT"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="independent-proof"]') !== null && document.querySelector('[data-testid="exercise-status"]')?.textContent === "READY", null, { timeout: 5_000 });
  const emptyProof = await page.locator('[data-testid="independent-proof"]').textContent();
  await page.fill('[data-exercise-field="independentContext"]', "把方法迁移到新的项目周报");
  await page.check('[data-exercise-field="independentInput"]');
  await fillClassifier(page, "weekly_updates.md");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="mode-message"]')?.textContent?.includes("INDEPENDENT_INPUT_REUSED"), null, { timeout: 5_000 });
  const reusedMessage = await page.locator('[data-testid="mode-message"]').textContent();
  if (!reusedMessage.includes("INDEPENDENT_INPUT_REUSED")) throw new Error(`INDEPENDENT_REUSE_NOT_BLOCKED:${reusedMessage}`);
  await fillClassifier(page, "new_project_weekly.md");
  await page.fill('[data-exercise-field="independentContext"]', "把方法迁移到一份新的项目周报");
  await page.check('[data-exercise-field="independentInput"]');
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 15_000 });
  return { profile: "AI_USER_NO_CODE", assisted: true, independentProof: Boolean(emptyProof), reuseBlocked: true, independentCompleted: true };
}

async function learnerPythonBeginner(page) {
  await ready(page);
  await page.click('[data-nav="labs"]');
  await page.click('[data-lab="python"]');
  await page.waitForSelector('[data-testid="python-practice-flow"]');
  await page.click('[data-action="create-python-file"]');
  await page.fill('[data-field="python-code"]', 'print(input["value"] + 1)');
  await page.fill('[data-field="python-input"]', '{"value":4}');
  await page.click('[data-action="run-python"]');
  await page.waitForFunction(() => {
    const output = document.querySelector('[data-testid="lab-output"]')?.textContent ?? "";
    return output.includes('"status": "ok"') || output.includes("PYTHON_ERROR");
  }, null, { timeout: 120_000 });
  const first = await page.locator('[data-testid="lab-output"]').textContent();
  if (!first.includes('"status": "ok"')) throw new Error(`PYTHON_FIRST_RUN_FAILED:${first.slice(0, 400)}`);
  await page.fill('[data-field="python-code"]', 'print(input["value"] + 2)');
  await page.click('[data-action="run-python"]');
  await page.waitForFunction(() => {
    const output = document.querySelector('[data-testid="lab-output"]')?.textContent ?? "";
    return output.includes('"stdout": "6\\n"') || output.includes("PYTHON_ERROR");
  }, null, { timeout: 120_000 });
  const second = await page.locator('[data-testid="lab-output"]').textContent();
  if (second.includes("PYTHON_ERROR")) throw new Error(`PYTHON_SECOND_RUN_FAILED:${second.slice(0, 400)}`);
  if (!first.includes('"stdout": "5\\n"') || !second.includes('"stdout": "6\\n"')) throw new Error("PYTHON_OUTPUT_CHANGE_NOT_OBSERVED");
  return { profile: "PYTHON_BEGINNER", flow: true, firstOutput: "5", secondOutput: "6", fileCreated: second.includes("input.txt") };
}

async function main() {
  const report = new TestReport("Phase 3.0.3 virtual learner regression");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  const results = {};
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    for (const [id, flow] of [["NO_CODE", learnerNoCode], ["AI_USER_NO_CODE", learnerAiUser], ["PYTHON_BEGINNER", learnerPythonBeginner]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      try {
        results[id] = await flow(page);
        report.assert(results[id].profile === id, `${id} 使用真实 UI/runtime 完成画像流程`);
        report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, `${id} 无浏览器错误或资源失败`);
      } catch (error) {
        report.fail(`${id} ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  for (const [id, result] of Object.entries(results)) console.log(`VIRTUAL_LEARNER_${id}=${JSON.stringify(result)}`);
  console.log("AUTOMATED_LEARNER_FLOW=true");
  console.log("REAL_USER_UAT=NOT_RUN");
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
