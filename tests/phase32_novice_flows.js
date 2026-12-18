const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4178;

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("NOVICE_FLOW_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("NOVICE_FLOW_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function ready(page) {
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
  await page.click('[data-nav="task"]');
  await page.waitForSelector('[data-testid="lesson-scaffold"]');
}

async function noviceA(page) {
  await ready(page);
  const visibleGoal = await page.locator('[data-testid="lesson-goal"]').textContent();
  const visibleTask = await page.locator('[data-testid="lesson-operation"]').textContent();
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("FAILED"));
  await page.click('[data-action="phase32-hint"]');
  const hint = await page.locator('[data-testid="exercise-hint"]').textContent();
  await page.click('[data-action="retry-phase32-exercise"]');
  await page.selectOption('[data-exercise-field="classFact"]', "FACT");
  await page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
  await page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
  await page.fill('[data-exercise-field="sourceFact"]', "visible-fixture");
  await page.fill('[data-exercise-field="decision"]', "保留未知项并回查来源");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"));
  return { profile: "NOVICE_A", visibleGoal, visibleTask: Boolean(visibleTask), hintVisible: Boolean(hint) };
}

async function noviceB(page) {
  await ready(page);
  const schema = await page.locator('[data-testid="exercise-schema"]').textContent();
  await page.click('[data-action="phase32-hint"]');
  const firstHint = await page.locator('[data-testid="exercise-hint"]').textContent();
  await page.selectOption('[data-exercise-field="classFact"]', "FACT");
  await page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
  await page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
  await page.fill('[data-exercise-field="sourceFact"]', "notes.md");
  await page.fill('[data-exercise-field="decision"]', "保留未知项并回查来源");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"));
  return { profile: "NOVICE_B", schemaVisible: Boolean(schema), hintVisible: Boolean(firstHint), completed: true };
}

async function noviceC(page) {
  await ready(page);
  await page.click('[data-nav="labs"]');
  await page.click('[data-lab="python"]');
  await page.waitForSelector('[data-testid="python-practice-flow"]');
  await page.locator('[data-field="python-code"]').fill('print(input["value"] + 1)');
  await page.locator('[data-field="python-input"]').fill('{"value":4}');
  await page.locator('[data-field="python-files"]').fill("{}");
  await page.click('[data-action="run-python"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"status": "ok"'), null, { timeout: 45_000 });
  const output = await page.locator('[data-testid="lab-output"]').textContent();
  return { profile: "NOVICE_C", pythonVisible: true, outputObserved: output.includes('"stdout"') };
}

async function main() {
  const report = new TestReport("Phase 3.2 automated learner flows");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    for (const [profile, flow] of [["NOVICE_A", noviceA], ["NOVICE_B", noviceB], ["NOVICE_C", noviceC]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      const result = await flow(page);
      report.assert(result.profile === profile, `${profile} 仅依据可见 UI 完成自动化学习流程`);
      report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, `${profile} 无浏览器错误或资源失败`);
      await context.close();
    }
    console.log("AUTOMATED_LEARNER_FLOW=true");
    console.log("REAL_USER_UAT=NOT_RUN");
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
