const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const PORT = 4175;
function waitForServer(url, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => { response.resume(); if (response.statusCode && response.statusCode < 500) return resolve(); setTimeout(poll, 100); });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error(`server timeout: ${url}`)) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const report = new TestReport("Phase 3.1 full product browser E2E");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: path.resolve(__dirname, ".."), env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/?phase31=e2e`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert(await page.locator('[data-testid="world-map"]').isVisible(), "30 Unit 动态地图可见");
    report.assert(await page.locator('[data-testid="world-map"] .map-node').count() === 30, "核心 Unit 由课程数据生成");
    report.assert(await page.locator('[data-testid="lab-nav"]').isVisible(), "统一实验室导航可见");
    report.assert(await page.locator('[data-testid="project-list"] .project-card').count() === 3, "三个综合项目可见");
    await page.locator('[data-field="answer"]').fill("错误答案");
    await page.locator('[data-field="evidence"]').fill("");
    await page.click('[data-action="run-core-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("FAILED"));
    report.assert((await page.locator('[data-testid="trace-panel"]').textContent()).includes("REPAIR_REQUIRED"), "失败证据保留");
    await page.locator('[data-field="answer"]').fill("保留来源支持的事实，并把未知项标记为待确认。 evidence=source-boundary");
    await page.locator('[data-field="evidence"]').fill("source-boundary");
    await page.click('[data-action="retry-core-exercise"]');
    await page.click('[data-action="run-core-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"));
    report.assert((await page.locator('[data-testid="xp-value"]').textContent()) === "XP 10", "通过验证后 XP 只增加一次");
    report.assert((await page.locator('[data-testid="artifact-status"]').textContent()).includes("SAVED"), "核心 Unit 生成作品");
    report.assert((await page.locator('[data-testid="project-list"]').textContent()).includes("工作资料整理"), "项目 A 显示具体产物");
    for (const projectId of ["work-brief", "python-cleaning", "local-agent"]) {
      await page.click('[data-action="run-project"][data-project-id="' + projectId + '"]');
      await page.waitForFunction((id) => document.querySelector('[data-testid="project-output"]')?.textContent?.includes('"status": "COMPLETED"') && document.querySelector('[data-testid="project-output"]')?.textContent?.includes(id), projectId, { timeout: 30_000 });
    }
    report.assert((await page.locator('[data-testid="project-output"]').textContent()).includes("artifactHash"), "综合项目导出 Hash 可见");
    report.assert(diagnostics.pageErrors?.length === 0, "无 pageerror");
    report.assert(diagnostics.consoleErrors?.length === 0, "无 console error");
    report.assert(diagnostics.failedRequests?.length === 0, "无资源失败");
    await context.close();
  } finally { if (browser) await browser.close(); vite.kill("SIGTERM"); }
  process.exitCode = report.finish();
}
main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
