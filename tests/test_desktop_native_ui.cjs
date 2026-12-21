// tests/test_desktop_native_ui.cjs — macOS packaged Electron smoke/UAT boundary
// This is automated native UI coverage, not a substitute for a real beginner.
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

if (process.platform !== "darwin") {
  console.log("NATIVE_UI_SKIPPED=non-darwin host");
  process.exit(0);
}

const ROOT = path.resolve(__dirname, "..");
const APP = process.env.AGENT_VILLAGE_APP_PATH
  ? path.resolve(ROOT, process.env.AGENT_VILLAGE_APP_PATH)
  : path.join(ROOT, "release/phase324-desktop/mac-arm64/Agent新手村.app/Contents/MacOS/Agent新手村");
if (!fs.existsSync(APP)) throw new Error(`MAC_APP_MISSING:${APP}`);

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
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
  for (let i = 0; i < 120; i += 1) {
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
  for (let i = 0; i < 120; i += 1) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  throw new Error("APP_DID_NOT_EXIT_AFTER_IPC_QUIT");
}
async function waitForRendererPage(browser, port) {
  for (let i = 0; i < 150; i += 1) {
    const page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().includes(`127.0.0.1:${port}`));
    if (page) return page;
    await sleep(100);
  }
  throw new Error("RENDERER_PAGE_MISSING");
}
async function stopChild(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  for (let i = 0; i < 30; i += 1) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  child.kill("SIGKILL");
}

(async () => {
  const port = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync("/tmp/agent-village-native-ui.");
  const logPath = path.join(userData, "native-ui.log");
  const logFd = fs.openSync(logPath, "a");
  const child = spawn(APP, ["--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, `--remote-debugging-port=${debugPort}`], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    stdio: ["ignore", logFd, logFd],
  });
  let browser;
  try {
    await waitFor(`http://127.0.0.1:${port}/`, value => value.status === 200 && value.body.includes("Agent 新手村"), child);
    await waitFor(`http://127.0.0.1:${debugPort}/json/version`, value => value.status === 200, child);
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${debugPort}`);
    const page = await waitForRendererPage(browser, port);
    await page.waitForSelector('[data-testid="desktop-mode"]', { timeout: 15_000 });
    const initial = await page.evaluate(() => ({
      shell: document.querySelector('[data-testid="shell-state"]')?.textContent,
      desktopMode: document.querySelector('[data-testid="desktop-mode"]')?.textContent,
      health: document.querySelector('[data-testid="app-health"]')?.textContent,
      prologue: Boolean(document.querySelector('[data-testid="prologue-route"]')),
      bridge: Boolean(window.agentVillageDesktop),
    }));
    if (initial.shell !== "READY") throw new Error(`SHELL_NOT_READY:${initial.shell}`);
    if (!String(initial.desktopMode).includes("DESKTOP")) throw new Error(`DESKTOP_MODE_MISSING:${initial.desktopMode}`);
    if (initial.health !== "LOCAL_HTTP_READY") throw new Error(`HEALTH_MISSING:${initial.health}`);
    if (!initial.prologue || !initial.bridge) throw new Error("PROLOGUE_OR_BRIDGE_MISSING");
    await page.click('[data-nav="settings"]');
    await page.waitForSelector('[data-testid="desktop-settings"]', { timeout: 5_000 });
    const info = await page.evaluate(() => window.agentVillageDesktop.app.info());
    const backupStatus = await page.locator('[data-testid="desktop-backup-status"]').textContent();
    const backupPath = path.join(info.backupDirectory, "latest.json");
    if (!fs.existsSync(backupPath)) throw new Error(`AUTO_BACKUP_MISSING:${backupPath}`);
    console.log(`NATIVE_UI_SHELL=${initial.shell}`);
    console.log(`NATIVE_UI_DESKTOP_MODE=${initial.desktopMode}`);
    console.log(`NATIVE_UI_HEALTH=${initial.health}`);
    console.log(`NATIVE_UI_PROLOGUE=${initial.prologue}`);
    console.log(`NATIVE_UI_BRIDGE=${initial.bridge}`);
    console.log(`NATIVE_UI_SETTINGS_BACKUP_STATUS=${backupStatus}`);
    console.log("NATIVE_UI_BACKUP_FILE=true");
    await page.evaluate(() => window.agentVillageDesktop.app.quit());
    await waitForExit(child);
    console.log("NATIVE_UI_IPC_QUIT=PASS");
  } finally {
    if (browser) await browser.close().catch(() => {});
    await stopChild(child);
    fs.closeSync(logFd);
  }
  const portStillListening = await get(`http://127.0.0.1:${port}/`).then(() => true).catch(() => false);
  if (portStillListening) throw new Error("LOCAL_SERVER_ORPHANED");
  console.log("NATIVE_UI_PORT=RELEASED");
})().catch(error => {
  console.error(`[FAIL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
