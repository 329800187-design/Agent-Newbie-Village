const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch } = require("./_pw.js");

const PORT = 4178;

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => { response.resume(); if (response.statusCode && response.statusCode < 500) resolve(); else setTimeout(poll, 100); });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("NOVICE_SIMULATION_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: path.resolve(__dirname, ".."), env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  const events = [];
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(`http://127.0.0.1:${PORT}/?phase31=novice`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    events.push({ type: "open", visibleUnits: await page.locator('[data-testid="world-map"] .map-node').count() });
    await page.locator('[data-action="core-hint"]').click();
    events.push({ type: "hint" });
    await page.locator('[data-field="answer"]').fill("我先随便写一个答案");
    await page.locator('[data-action="run-core-exercise"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("FAILED"));
    events.push({ type: "failed", evidenceVisible: (await page.locator('[data-testid="trace-panel"]').textContent()).includes("REPAIR_REQUIRED") });
    await page.locator('[data-field="answer"]').fill("保留来源支持的事实，并把未知项标记为待确认。 evidence=source-boundary");
    await page.locator('[data-field="evidence"]').fill("source-boundary");
    await page.locator('[data-action="retry-core-exercise"]').click();
    events.push({ type: "repair" });
    await page.locator('[data-action="run-core-exercise"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"));
    events.push({ type: "complete", artifactSaved: (await page.locator('[data-testid="artifact-status"]').textContent()).includes("SAVED") });
    if (errors.length || events.at(-1)?.artifactSaved !== true || events[0].visibleUnits !== 30) throw new Error(JSON.stringify({ errors, events }));
    console.log(JSON.stringify({ simulation: "AUTOMATED_NOVICE_SIMULATION", status: "PASS", events }, null, 2));
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
