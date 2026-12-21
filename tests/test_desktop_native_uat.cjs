// Packaged macOS beginner-path smoke: first lesson, real runtime evidence,
// automatic backup, quit, restart and progress read-back.
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

if (process.platform !== "darwin") {
  console.log("NATIVE_UAT_SKIPPED=non-darwin host");
  process.exit(0);
}

const ROOT = path.resolve(__dirname, "..");
const requestedApp = process.env.AGENT_VILLAGE_APP_PATH
  ? path.resolve(ROOT, process.env.AGENT_VILLAGE_APP_PATH)
  : path.join(ROOT, "release/phase324-desktop/mac-arm64/Agent新手村.app");
const APP = requestedApp.endsWith(".app")
  ? path.join(requestedApp, "Contents/MacOS/Agent新手村")
  : requestedApp;
if (!fs.existsSync(APP)) throw new Error(`MAC_APP_MISSING:${APP}`);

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
  for (let i = 0; i < 150; i += 1) {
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
  for (let i = 0; i < 150; i += 1) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  throw new Error("APP_DID_NOT_EXIT");
}
async function stop(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  await sleep(500);
  if (child.exitCode === null) child.kill("SIGKILL");
}
async function launch(userData, requestedPort) {
  const port = requestedPort ?? await freePort();
  const debugPort = await freePort();
  const child = spawn(APP, ["--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, `--remote-debugging-port=${debugPort}`], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    stdio: "ignore",
  });
  await waitFor(`http://127.0.0.1:${port}/`, value => value.status === 200 && value.body.includes("Agent 新手村"), child);
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, value => value.status === 200, child);
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${debugPort}`);
  for (let i = 0; i < 150; i += 1) {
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
  const userData = fs.mkdtempSync("/tmp/agent-village-native-uat.");
  const persistedPort = await freePort();
  const first = await launch(userData, persistedPort);
  try {
    await first.page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 15_000 });
    await first.page.click('[data-nav="task"]');
    await first.page.waitForSelector('[data-testid="lesson-scaffold"]', { timeout: 5_000 });
    const lessonContract = await first.page.evaluate(() => ({
      why: Boolean(document.querySelector('[data-testid="lesson-why"]')),
      minimum: Boolean(document.querySelector('[data-testid="lesson-minimum-example"]')),
      guided: Boolean(document.querySelector('[data-action="lesson-mode"][data-teaching-mode="GUIDED"]')),
      independent: Boolean(document.querySelector('[data-action="lesson-mode"][data-teaching-mode="INDEPENDENT"]')),
      environment: Boolean(document.querySelector('[data-testid="practice-environment"]')),
    }));
    if (!Object.values(lessonContract).every(Boolean)) throw new Error(`BEGINNER_CONTRACT_MISSING:${JSON.stringify(lessonContract)}`);
    await first.page.selectOption('[data-exercise-field="classFact"]', "FACT");
    await first.page.selectOption('[data-exercise-field="classInference"]', "INFERENCE");
    await first.page.selectOption('[data-exercise-field="classUnknown"]', "UNKNOWN");
    await first.page.fill('[data-exercise-field="sourceFact"]', "weekly_updates.md");
    await first.page.fill('[data-exercise-field="decision"]', "保留未知项并回查来源");
    await first.page.click('[data-action="run-phase32-exercise"]');
    await first.page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 15_000 });
    const completed = await first.page.evaluate(() => ({
      status: document.querySelector('[data-testid="exercise-status"]')?.textContent,
      progress: document.querySelector('[data-testid="home-progress"]')?.textContent,
      environment: Boolean(document.querySelector('[data-testid="environment-console"]')),
    }));
    if (completed.status !== "COMPLETED" || !completed.environment) throw new Error(`FIRST_EXERCISE_NOT_COMPLETED:${JSON.stringify(completed)}`);
    await first.page.click('[data-nav="settings"]');
    const info = await first.page.evaluate(() => window.agentVillageDesktop.app.info());
    const backupFile = path.join(info.backupDirectory, "latest.json");
    if (!fs.existsSync(backupFile)) throw new Error(`AUTO_BACKUP_MISSING:${backupFile}`);
    await first.page.locator('[data-action="import-backup-file"]').setInputFiles(backupFile);
    await first.page.waitForFunction(() => String(document.querySelector('[data-testid="backup-status"]')?.textContent).includes("BACKUP_LOADED"), null, { timeout: 5_000 });
    await first.page.click('[data-action="verify-backup"]');
    await first.page.waitForFunction(() => String(document.querySelector('[data-testid="backup-status"]')?.textContent).includes("BACKUP_VERIFIED"), null, { timeout: 5_000 });
    first.page.once("dialog", dialog => dialog.accept());
    await first.page.click('[data-action="restore-backup"]');
    try {
      await first.page.waitForFunction(() => String(document.querySelector('[data-testid="backup-status"]')?.textContent).includes("RESTORED_AND_VERIFIED"), null, { timeout: 10_000 });
    } catch (error) {
      throw new Error(`BACKUP_RESTORE_STATUS:${await first.page.locator('[data-testid="backup-status"]').textContent()} · ${error instanceof Error ? error.message : String(error)}`);
    }
    console.log(`NATIVE_UAT_BEGINNER_CONTRACT=${JSON.stringify(lessonContract)}`);
    console.log(`NATIVE_UAT_FIRST_EXERCISE=${completed.status}`);
    console.log(`NATIVE_UAT_BACKUP_FILE=${fs.existsSync(backupFile)}`);
    console.log("NATIVE_UAT_BACKUP_VERIFY_RESTORE=PASS");
  } finally {
    await closeSession(first);
  }

  const second = await launch(userData, persistedPort);
  try {
    await second.page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 15_000 });
    await second.page.click('[data-nav="task"]');
    await second.page.waitForSelector('[data-testid="unit-status"]', { timeout: 5_000 });
    const restored = await second.page.evaluate(() => ({
      status: document.querySelector('[data-testid="unit-status"]')?.textContent,
      progressText: document.querySelector('[data-testid="home-progress"]')?.textContent,
      curriculum: document.querySelector('[data-testid="course-hash"]')?.textContent,
    }));
    if (restored.status !== "COMPLETED") throw new Error(`PROGRESS_NOT_RESTORED:${JSON.stringify(restored)}`);
    console.log(`NATIVE_UAT_RESTART_STATUS=${restored.status}`);
    console.log(`NATIVE_UAT_RESTART_CURRICULUM=${restored.curriculum}`);
    await closeSession(second);
  } catch (error) {
    await closeSession(second);
    throw error;
  }
  console.log("NATIVE_UAT_RESTART_AND_READBACK=PASS");
})().catch(error => {
  console.error(`[FAIL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
