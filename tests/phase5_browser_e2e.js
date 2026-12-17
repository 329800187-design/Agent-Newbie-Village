const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4185;
const ORIGIN = `http://127.0.0.1:${PORT}`;

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("PHASE5_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("PHASE5_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function fresh(page) {
  await page.goto(`${ORIGIN}/__phase5_blank__`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => new Promise(resolve => {
    const request = indexedDB.deleteDatabase("agent-village-phase3-prototype");
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  }));
  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
}

async function completeFirstLaunch(page, goal) {
  await page.click('[data-action="onboarding-next"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "LEARNER_GOAL");
  await page.locator('[data-field="onboarding-goal"]').selectOption(goal);
  await page.click('[data-action="onboarding-goal"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "LEARNING_PATH_INTRODUCTION");
  await page.click('[data-action="onboarding-next"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "FIRST_LESSON");
  await page.click('[data-action="onboarding-open-task"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "FIRST_EXERCISE");
  await page.click('[data-action="onboarding-open-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "FIRST_EXECUTION");
  await page.locator('[data-exercise-field="classFact"]').selectOption("INFERENCE");
  await page.locator('[data-exercise-field="classInference"]').selectOption("INFERENCE");
  await page.locator('[data-exercise-field="classUnknown"]').selectOption("UNKNOWN");
  await page.locator('[data-exercise-field="sourceFact"]').fill("fresh-profile-notes.md");
  await page.locator('[data-exercise-field="decision"]').fill("保留未知项并回查新资料");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("FAILED"));
  await page.click('[data-action="phase32-hint"]');
  await page.click('[data-action="retry-phase32-exercise"]');
  await page.locator('[data-exercise-field="classInference"]').selectOption("INFERENCE");
  await page.locator('[data-exercise-field="classUnknown"]').selectOption("UNKNOWN");
  await page.locator('[data-exercise-field="classFact"]').selectOption("FACT");
  await page.click('[data-action="run-phase32-exercise"]');
  try {
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"));
  } catch (error) {
    console.error("[FIRST_EXECUTION_DEBUG]", await page.locator('[data-testid="exercise-status"]').textContent().catch(() => "missing"), await page.locator('[data-testid="trace-panel"]').textContent().catch(() => "missing"));
    throw error;
  }
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "FIRST_REWARD");
  await page.click('[data-action="onboarding-next"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === "FIRST_SAVE");
  await page.click('[data-action="onboarding-next"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="onboarding-panel"]') === null);
}

async function main() {
  const report = new TestReport("Phase 5 first-launch and novice profiles");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer(`${ORIGIN}/`);
    browser = await launch();
    for (const [profile, goal] of [["A_ZERO_PROGRAMMING", "work-brief"], ["B_COPY_BUT_CANNOT_DEBUG", "python-cleaning"], ["C_AI_USER_NO_AGENT", "local-agent"]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      await fresh(page);
      report.assert(await page.locator('[data-testid="onboarding-panel"]').count() === 1, `${profile}: 全新存档显示首启引导`);
      report.assert((await page.locator('[data-testid="onboarding-panel"]').getAttribute("data-onboarding-step")) === "FIRST_LAUNCH_GUIDE", `${profile}: 首步是产品介绍而非术语列表`);
      await completeFirstLaunch(page, goal);
      report.assert(await page.locator('[data-testid="learning-record-counts"]').textContent().then(text => text.includes("2 次尝试") && text.includes("2 条证据")), `${profile}: 真实练习产生失败、修复和证据记录`);
      report.assert((await page.locator('[data-testid="achievement-list"]').textContent()).includes("completed:m0_ai_boundary"), `${profile}: 完成状态来自 Unit validator`);
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      report.assert(await page.locator('[data-testid="onboarding-panel"]').count() === 0, `${profile}: 刷新后首启不重复播放`);
      report.assert(await page.locator('[data-testid="learning-record-counts"]').textContent().then(text => text.includes("2 条证据")), `${profile}: 刷新后学习记录一致`);
      const realFailedRequests = diagnostics.failedRequests.filter(item => !item.includes("net::ERR_ABORTED"));
      if (diagnostics.pageErrors.length || diagnostics.consoleErrors.length || realFailedRequests.length) console.error(`[${profile}_DIAGNOSTICS]`, { ...diagnostics, abortedLazyRequests: diagnostics.failedRequests.length - realFailedRequests.length, failedRequests: realFailedRequests });
      report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && realFailedRequests.length === 0, `${profile}: 无浏览器错误或资源失败（懒加载取消不计入失败）`);
      await context.close();
    }
    console.log("FIRST_LAUNCH=PASS");
    console.log("FIRST_EXECUTION=PASS");
    console.log("FIRST_SAVE=PASS");
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
