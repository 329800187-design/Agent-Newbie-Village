const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(process.env.PHASE33_ROOT || path.join(__dirname, ".."));
const PORT = Number(process.env.PHASE33_PORT || 4183);
const MODE = process.env.PHASE33_BROWSER_MODE === "dev" ? "dev" : "prebuilt";
const SERVER_RUNTIME = process.env.PHASE33_RUNTIME || (MODE === "prebuilt" ? "node" : "npx");
const REPORT_ROOT = process.env.PHASE33_REPORT_ROOT || "reports/restart-2026-phase3.3/evidence/browser";
const REPORT_PATH = path.isAbsolute(REPORT_ROOT) ? REPORT_ROOT : path.join(ROOT, REPORT_ROOT);

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error(`server timeout: ${url}`));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error(`server timeout: ${url}`)) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const report = new TestReport(`Phase 3.3 playable product ${MODE} visual/responsive E2E`);
  const server = MODE === "prebuilt"
    ? spawn(SERVER_RUNTIME, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] })
    : spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  let context;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    context = await browser.newContext();
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return route.abort();
      return route.continue();
    });
    const viewports = [
      { name: "desktop-1440", width: 1440, height: 900 },
      { name: "desktop-1280", width: 1280, height: 800 },
      { name: "tablet-1024", width: 1024, height: 768 },
      { name: "mobile-390", width: 390, height: 844 },
    ];
    for (const viewport of viewports) {
      const page = await context.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      const visualResponses = [];
      page.on("response", response => { if (response.url().endsWith("/visual/agent-village.svg")) visualResponses.push(response.status()); });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      report.assert(await page.locator('[data-testid="home-dashboard"]').count() === 1, `${viewport.name}: 首页 Dashboard 可见`);
      report.assert((await page.locator('[data-testid="offline-status"]').textContent()).includes("MockProvider"), `${viewport.name}: 离线 MockProvider 状态明确`);
      report.assert(await page.locator('[data-testid="world-map"] .world-card').count() === 8, `${viewport.name}: 8 个世界卡片可见`);
      report.assert(await page.locator('[data-testid="world-map"] .world-card__visual svg').count() === 8, `${viewport.name}: 8 个正式世界 SVG 已接入`);
      report.assert(await page.locator('[data-testid="world-map"] .map-node').count() === 39, `${viewport.name}: 39 个 Unit 节点可进入或展示锁定态`);
      report.assert(await page.locator('[data-testid="guide-panel"] .guide-avatar__art').count() === 2, `${viewport.name}: 培培/小黑使用矢量角色`);
      report.assert(await page.locator('[data-testid="tech-reference-grid"] .tech-card').count() >= 6, `${viewport.name}: 2026 技术参考卡片非空`);
      report.assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${viewport.name}: 无横向溢出`);
      await page.screenshot({ path: path.join(REPORT_PATH, `${viewport.name}.png`), fullPage: true });
      report.assert(visualResponses.length >= 1 && visualResponses.every(status => status === 200), `${viewport.name}: SVG 资源请求成功`);
      report.assert(diagnostics.pageErrors?.length === 0, `${viewport.name}: 无 pageerror (${diagnostics.pageErrors?.join(" | ") || ""})`);
      report.assert(diagnostics.consoleErrors?.length === 0, `${viewport.name}: 无 console error (${diagnostics.consoleErrors?.join(" | ") || ""})`);
      report.assert(diagnostics.failedRequests?.length === 0, `${viewport.name}: 无资源请求失败 (${diagnostics.failedRequests?.join(" | ") || ""})`);
      if (viewport.name === "desktop-1440") {
        await page.click('[data-action="continue-learning"]');
        report.assert(await page.locator('[data-view="task"]').first().isVisible(), "继续学习按钮进入当前任务");
        await page.click('[data-nav="map"]');
        await page.click('[data-action="open-route"]');
        report.assert(await page.locator('[data-testid="world-map"]').count() === 1, "查看完整路线按钮保持地图路线可用");
      }
      await page.close();
    }
    fs.mkdirSync(REPORT_PATH, { recursive: true });
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
