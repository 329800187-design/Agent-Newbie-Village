// Phase 3.1 practical workshop path. This is browser automation over visible
// controls; it is not a human UAT claim and does not write completion state
// through internal APIs.
const { spawn } = require("node:child_process");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4187;
const EVIDENCE_DIR = process.env.PHASE310_UI_EXPORT_DIR ? path.resolve(process.env.PHASE310_UI_EXPORT_DIR) : undefined;

function waitForServer() {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(`http://127.0.0.1:${PORT}/`, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (Date.now() - started > 20_000) return reject(new Error("PHASE310_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > 20_000 ? reject(new Error("PHASE310_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function waitForText(page, selector, expected, timeout = 30_000) {
  await page.waitForFunction(({ selector: query, expected: value }) => document.querySelector(query)?.textContent?.includes(value), { selector, expected }, { timeout });
  return page.locator(selector).textContent();
}

async function main() {
  const report = new TestReport("Agent 新手村 3.1 practical workshop UI");
  const server = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer();
    browser = await launch();
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert(await page.locator('[data-product-version="3.1.0"]').count() === 1, "3.1 product identity is visible while retaining the 3.0.4 compatibility shell");
    await page.locator('[data-nav="task"]').click();
    report.assert(await page.locator('[data-testid="daily-workshop"]').count() === 1, "今日学习 is connected to the formal task view");
    report.assert(await page.locator('[data-testid="workshop-task-catalog"] [data-workshop-task-id]').count() === 6, "six daily work task categories are visible");
    report.assert(await page.locator('[data-testid="first-success-steps"] [data-first-success-step]').count() === 8, "first success is an eight-step observable flow");
    report.assert(await page.locator('[data-testid="workshop-source-list"] input[type="checkbox"]:checked').count() === 3, "three local sample sources are selected by default");

    await page.locator('[data-action="run-workshop"]').click();
    await waitForText(page, '[data-testid="workshop-status"]', "COMPLETED", 45_000);
    report.assert(await page.locator('[data-testid="workshop-result"]').count() === 1, "first task generated a visible result section");
    report.assert(await page.locator('[data-testid="runtime-anatomy"]').count() === 1 && await page.locator('[data-anatomy-field="tool"]').count() === 1, "runtime anatomy exposes tool and execution evidence");
    report.assert((await page.locator('[data-testid="workshop-result"]').textContent()).includes("brief.md"), "first task exposes a real local brief artifact");

    await page.locator('[data-workshop-field="goal"]').fill("生成本周工作周报并列出待确认风险");
    await page.locator('[data-action="run-workshop"]').click();
    await waitForText(page, '[data-testid="workshop-compare"]', "两次运行对比", 45_000);
    report.assert((await page.locator('[data-testid="workshop-compare"]').textContent()).includes("配置 Hash"), "changed requirement produces a comparison with configuration and input hashes");

    const download = page.waitForEvent("download");
    await page.locator('[data-action="export-workshop-config"]').click();
    const file = await download;
    report.assert(file.suggestedFilename() === "daily-workshop-config.json", "workshop exports a reusable configuration");
    if (EVIDENCE_DIR) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "今日学习-工作简报.png"), fullPage: true });
    }
    await page.locator('[data-nav="labs"]').click();
    await page.locator('[data-lab="workbench"]').click();
    report.assert(await page.locator('[data-testid="workbench-panel"]').count() === 1, "实践工坊 has a unified landing surface");
    await page.locator('[data-action="open-workshop-agent"]').click();
    report.assert(await page.locator('[data-testid="agent-builder"]').count() === 1, "unified workshop opens the real Agent Builder");
    await page.locator('[data-nav="achievements"]').click();
    report.assert(await page.locator('[data-testid="growth-profile"]').count() === 1, "growth profile is connected to persisted evidence");
    report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, "3.1 workshop path has no browser errors or failed resources");
    console.log("PHASE310_WORKSHOP_UI=PASS");
    console.log("REAL_USER_UAT=NOT_RUN");
    await context.close();
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
