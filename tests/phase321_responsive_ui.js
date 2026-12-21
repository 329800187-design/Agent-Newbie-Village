// 3.2.1 UI regression: novice rescue, real animation hooks, touch-sized controls,
// audio channels and the six product viewports. This remains an automation aid,
// not a substitute for a human beginner.
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4193;
const VIEWPORTS = [[1440, 900, "desktop-wide"], [1280, 800, "desktop"], [1024, 768, "desktop-compact"], [768, 1024, "tablet-portrait"], [390, 844, "phone"], [360, 800, "phone-compact"]];

function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(`http://127.0.0.1:${PORT}/`, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("PHASE321_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("PHASE321_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const report = new TestReport("Agent 新手村 3.2.1 quality/responsive UI");
  const server = spawn(process.execPath, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer();
    browser = await launch();
    for (const [width, height, label] of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: label.includes("phone") || label === "tablet-portrait" });
      const page = await context.newPage();
      page.setDefaultTimeout(30000);
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      const initial = await page.evaluate(() => ({
        product: document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-product-version"),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        transition: document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-transition-status"),
        animation: document.querySelector('[data-testid="character-peipei"] .character-stage')?.getAttribute("data-animation-name"),
        navButtons: document.querySelectorAll('[data-testid="product-nav"] [data-nav]').length,
      }));
      report.assert(["3.2.1", "3.2.2", "3.2.3", "3.2.4"].includes(initial.product), `${label} renders the 3.2.1 product shell`);
      report.assert(initial.overflow <= 2, `${label} has no horizontal overflow (${initial.overflow})`);
      report.assert(initial.navButtons === 7, `${label} keeps all product navigation actions available`);
      report.assert(["PLAYING", "COMPLETED", "SKIPPED", "SKIPPED_REDUCED_MOTION"].includes(initial.transition), `${label} has a page transition status`);
      report.assert(["idle", "talk", "think", "walk", "hint"].includes(initial.animation), `${label} has a real character animation hook (${initial.animation})`);
      await page.click('[data-nav="task"]');
      await page.locator('[data-testid="novice-support"]').waitFor();
      await page.locator('[data-testid="phase322-action-card"]').waitFor();
      report.assert((await page.locator('[data-testid="phase322-first-action"]').textContent()).length > 20, `${label} exposes a one-action 3.2.2 novice card`);
      report.assert(await page.locator('[data-testid="course-decision"]').count() === 1, `${label} exposes a per-Unit KEEP/REWRITE/MERGE/REMOVE decision`);
      await page.click('[data-action="novice-stuck"]');
      report.assert((await page.locator('[data-testid="novice-support-feedback"]').textContent()).length > 20, `${label} shows progressive stuck rescue guidance`);
      await page.click('[data-action="novice-ask"]');
      report.assert((await page.locator('[data-testid="novice-support"]').getAttribute("data-support-mode")) === "ASK", `${label} shows a reusable question template`);
      await page.click('[data-action="novice-ai-error"]');
      report.assert((await page.locator('[data-testid="novice-support"]').getAttribute("data-support-mode")) === "AI_ERROR", `${label} explains how to handle a wrong AI answer`);
      const buttonSize = await page.locator('[data-action="novice-stuck"]').evaluate(element => { const rect = element.getBoundingClientRect(); return { width: rect.width, height: rect.height }; });
      report.assert(buttonSize.width >= 36 && buttonSize.height >= 32, `${label} keeps touch-sized novice controls`);
      await page.click('[data-nav="settings"]');
      await page.locator('[data-testid="audio-settings"]').waitFor();
      report.assert(await page.locator('[data-audio-setting$="Volume"]').count() === 7, `${label} exposes all seven audio channels`);
      await page.click('[data-action="preview-audio"][data-audio-type="bgm"]');
      report.assert((await page.locator('[data-testid="audio-status"]').textContent()).includes("bgm"), `${label} starts the real background audio event`);
      await page.locator('[data-audio-setting="muted"]').check();
      await page.waitForFunction(() => document.querySelector('[data-testid="audio-runtime"]')?.textContent?.includes("MUTED"));
      report.assert((await page.locator('[data-testid="audio-runtime"]').textContent()).includes("MUTED"), `${label} persists mute state`);
      report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, `${label} has no browser errors or failed resources`);
      await context.close();
    }
    console.log("PHASE321_UI=PASS");
    console.log("REAL_USER_UAT=NOT_RUN");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
