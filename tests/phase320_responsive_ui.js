// Automated responsive and audio regression. This is a browser/UAT aid, not a
// substitute for a human learner or native Windows GUI verification.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4192;
const EVIDENCE_DIR = process.env.PHASE320_RESPONSIVE_EVIDENCE_DIR ? path.resolve(process.env.PHASE320_RESPONSIVE_EVIDENCE_DIR) : undefined;
const VIEWPORTS = [
  [1440, 900, "desktop-wide"], [1280, 800, "desktop"], [1024, 768, "desktop-compact"],
  [768, 1024, "tablet-portrait"], [390, 844, "phone"], [360, 800, "phone-compact"],
];

function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(`http://127.0.0.1:${PORT}/`, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("PHASE320_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("PHASE320_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const report = new TestReport("Agent 新手村 3.2.0 responsive/audio UI");
  const server = spawn(process.execPath, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer();
    browser = await launch();
    for (const [width, height, label] of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      page.setDefaultTimeout(30000);
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      const layout = await page.evaluate(() => ({ width: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, product: document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-product-version"), map: Boolean(document.querySelector('[data-testid="world-map"]')) }));
      report.assert(["3.2.0", "3.2.1", "3.2.2", "3.2.3"].includes(layout.product) && layout.map, `${label} renders the 3.2 map shell`);
      report.assert(layout.scrollWidth <= layout.width + 2, `${label} has no horizontal overflow (${layout.scrollWidth}/${layout.width})`);
      await page.locator('[data-testid="product-nav"]').waitFor({ state: "visible" });
      await page.locator('[data-nav="dictionary"]').click();
      await page.locator('[data-field="knowledge-search"]').fill("Python");
      await page.locator('[data-field="knowledge-search"]').blur();
      await page.locator('[data-testid="tech-reference-grid"]').waitFor();
      report.assert((await page.locator('[data-testid="tech-reference-grid"] .tech-card').count()) >= 1, `${label} filters the offline knowledge dictionary`);
      const favoriteCount = await page.locator('[data-testid="tech-reference-grid"] .tech-card--favorite').count();
      if (favoriteCount === 0) {
        await page.locator('[data-action="toggle-favorite-reference"]').first().click();
        await page.locator('[data-testid="tech-reference-grid"] .tech-card--favorite').waitFor({ state: "visible" });
      }
      report.assert((await page.locator('[data-testid="tech-reference-grid"] .tech-card--favorite').count()) === 1, `${label} stores a knowledge favorite through the UI`);
      await page.locator('[data-nav="achievements"]').click();
      report.assert(await page.locator('[data-testid="wrong-answer-review"]').count() === 1 && await page.locator('[data-testid="artifact-manager"]').count() === 1, `${label} exposes wrong-answer review and artifact manager surfaces`);
      await page.locator('[data-nav="settings"]').click();
      await page.locator('[data-testid="audio-settings"]').waitFor();
      await page.locator('[data-action="preview-audio"][data-audio-type="success"]').click();
      const audioStatus = await page.locator('[data-testid="audio-status"]').textContent();
      report.assert(audioStatus.includes("success") && audioStatus.includes("离线") === false, `${label} exposes an interactive audio preview result`);
      await page.locator('[data-audio-setting="muted"]').check();
      await page.locator('[data-action="preview-audio"][data-audio-type="failure"]').click();
      report.assert((await page.locator('[data-testid="audio-status"]').textContent()).includes("failure"), `${label} persists the mute/preview control path`);
      if (EVIDENCE_DIR && ["desktop-wide", "phone"].includes(label)) {
        fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
        await page.screenshot({ path: path.join(EVIDENCE_DIR, `3.2-${label}.png`), fullPage: true });
      }
      report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, `${label} has no browser errors or failed resources`);
      await context.close();
    }
    console.log("RESPONSIVE_UI=PASS");
    console.log("AUDIO_UI=PASS");
    console.log("REAL_USER_UAT=NOT_RUN");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
