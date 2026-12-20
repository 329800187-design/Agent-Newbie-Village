// Windows CI smoke for the packaged x64 application.  On non-Windows hosts it
// reports NOT_RUN rather than pretending that native GUI behavior was tested.
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

if (process.platform !== "win32") {
  console.log("WINDOWS_CI_SMOKE=NOT_RUN_NON_WINDOWS");
  process.exit(0);
}

const ROOT = path.resolve(__dirname, "..");
const APP = process.env.AGENT_VILLAGE_WINDOWS_APP_PATH
  ? path.resolve(ROOT, process.env.AGENT_VILLAGE_WINDOWS_APP_PATH)
  : path.join(ROOT, "release/phase323-desktop/win-unpacked/Agent新手村.exe");
if (!fs.existsSync(APP)) throw new Error(`WINDOWS_APP_MISSING:${APP}`);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}
function get(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, body }));
    });
    request.setTimeout(1_500, () => request.destroy(new Error("HTTP_TIMEOUT")));
    request.on("error", reject);
  });
}
async function waitFor(url, predicate, child) {
  for (let i = 0; i < 180; i += 1) {
    if (child.exitCode !== null) throw new Error(`APP_EXITED:${child.exitCode}`);
    try {
      const value = await get(url);
      if (predicate(value)) return value;
    } catch {}
    await sleep(100);
  }
  throw new Error(`TIMEOUT:${url}`);
}
async function waitForExit(child) {
  for (let i = 0; i < 180; i += 1) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  throw new Error("APP_DID_NOT_EXIT");
}
async function stop(child) {
  if (child.exitCode !== null) return;
  spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  await waitForExit(child).catch(() => {});
}
async function launch(userData, requestedPort) {
  const port = requestedPort ?? await freePort();
  const debugPort = await freePort();
  const child = spawn(APP, ["--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, `--remote-debugging-port=${debugPort}`], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    windowsHide: true,
    stdio: "ignore",
  });
  await waitFor(`http://127.0.0.1:${port}/`, value => value.status === 200 && value.body.includes("Agent 新手村"), child);
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, value => value.status === 200, child);
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${debugPort}`);
  for (let i = 0; i < 180; i += 1) {
    const page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().includes(`127.0.0.1:${port}`));
    if (page) return { browser, page, child, port };
    await sleep(100);
  }
  throw new Error("RENDERER_PAGE_MISSING");
}
async function closeSession(session) {
  try { await session.page.evaluate(() => window.agentVillageDesktop.app.quit()); } catch {}
  await waitForExit(session.child).catch(async () => stop(session.child));
  await session.browser.close().catch(() => {});
}

(async () => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), "agent-village-windows-ci-"));
  const persistedPort = await freePort();
  const first = await launch(userData, persistedPort);
  try {
    await first.page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 20_000 });
    await first.page.click('[data-nav="task"]');
    await first.page.waitForSelector('[data-testid="lesson-scaffold"]', { timeout: 5_000 });
    await first.page.selectOption('[data-exercise-field="classFact"]', "FACT");
    await first.page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
    await first.page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
    await first.page.fill('[data-exercise-field="sourceFact"]', "weekly_updates.md");
    await first.page.fill('[data-exercise-field="decision"]', "保留未知项并回查来源");
    await first.page.click('[data-action="run-phase32-exercise"]');
    await first.page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 20_000 });
    const info = await first.page.evaluate(() => window.agentVillageDesktop.app.info());
    if (!fs.existsSync(path.join(info.backupDirectory, "latest.json"))) throw new Error("AUTO_BACKUP_MISSING");
    console.log("WINDOWS_CI_SMOKE_FIRST_LESSON=PASS");
    console.log("WINDOWS_CI_SMOKE_AUTOBACKUP=PASS");
  } finally {
    await closeSession(first);
  }
  const second = await launch(userData, persistedPort);
  try {
    await second.page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 20_000 });
    await second.page.click('[data-nav="task"]');
    await second.page.waitForSelector('[data-testid="unit-status"]', { timeout: 5_000 });
    const status = await second.page.locator('[data-testid="unit-status"]').textContent();
    if (status !== "COMPLETED") throw new Error(`PROGRESS_NOT_RESTORED:${status}`);
    console.log("WINDOWS_CI_SMOKE_RESTART_READBACK=PASS");
  } finally {
    await closeSession(second);
  }
  console.log("WINDOWS_CI_SMOKE=PASS");
})().catch(error => {
  console.error(`[FAIL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
