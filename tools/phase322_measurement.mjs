import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const ROOT = path.resolve(decodeURIComponent(new URL("..", import.meta.url).pathname));
const APP = process.env.AGENT_VILLAGE_APP_PATH
  ? path.resolve(ROOT, process.env.AGENT_VILLAGE_APP_PATH)
  : path.join(ROOT, "release/phase322-desktop/mac-arm64/Agent新手村.app/Contents/MacOS/Agent新手村");
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), "agent-village-phase322-metrics-"));

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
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
    request.setTimeout(1500, () => request.destroy(new Error("HTTP_TIMEOUT")));
    request.on("error", reject);
  });
}
async function waitFor(url, predicate, child, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`APP_EXITED:${child.exitCode}`);
    try {
      const value = await get(url);
      if (predicate(value)) return value;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`TIMEOUT:${url}`);
}
function rssFor(pid) {
  try {
    const output = execFileSync("ps", ["-axo", "pid=,ppid=,rss=,command="], { encoding: "utf8" });
    const rows = output.split("\n").map(line => {
      const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/);
      return match ? { pid: Number(match[1]), ppid: Number(match[2]), rss: Number(match[3]), command: match[4] } : undefined;
    }).filter(Boolean);
    const descendants = new Set([Number(pid)]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const row of rows) if (row && descendants.has(row.ppid) && !descendants.has(row.pid)) { descendants.add(row.pid); changed = true; }
    }
    return rows.reduce((sum, row) => row && descendants.has(row.pid) ? sum + row.rss : sum, 0);
  } catch { return 0; }
}
async function waitForExit(child) {
  if (child.exitCode !== null) return;
  await new Promise(resolve => {
    const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} resolve(); }, 5000);
    child.once("exit", () => { clearTimeout(timer); resolve(); });
  });
}
async function launchOnce() {
  const port = await freePort();
  const debugPort = await freePort();
  const started = Date.now();
  const child = spawn(APP, ["--no-sandbox", "--disable-gpu", `--user-data-dir=${USER_DATA}`, `--remote-debugging-port=${debugPort}`], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    stdio: "ignore",
  });
  await waitFor(`http://127.0.0.1:${port}/`, value => value.status === 200 && value.body.includes("Agent 新手村"), child);
  const readyMs = Date.now() - started;
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, value => value.status === 200, child);
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${debugPort}`);
  let page;
  for (let i = 0; i < 180; i += 1) {
    page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().includes(`127.0.0.1:${port}`));
    if (page) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!page) throw new Error("RENDERER_PAGE_MISSING");
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 30000 });
  const shellReadyMs = Date.now() - started;
  const idleRssKb = rssFor(child.pid);
  const pythonStarted = Date.now();
  await page.click('[data-nav="labs"]');
  await page.click('[data-lab="python"]');
  await page.waitForSelector('[data-action="run-python"]');
  await page.click('[data-action="run-python"]');
  await page.waitForFunction(() => {
    const value = document.querySelector('[data-testid="lab-output"]')?.textContent || "";
    return value.includes('"status"') && value.includes('"stdout"');
  }, null, { timeout: 60000 });
  const pythonFirstLoadMs = Date.now() - pythonStarted;
  const pythonRssKb = rssFor(child.pid);
  try { await page.evaluate(() => window.agentVillageDesktop?.app.quit()); } catch {}
  await waitForExit(child);
  await browser.close().catch(() => {});
  return { readyMs, shellReadyMs, pythonFirstLoadMs, idleRssKb, pythonRssKb, exitCode: child.exitCode };
}

if (process.platform !== "darwin") {
  console.log(JSON.stringify({ platform: process.platform, status: "NOT_RUN_NON_MACOS" }, null, 2));
  process.exit(0);
}
if (!fs.existsSync(APP)) throw new Error(`APP_MISSING:${APP}`);
const first = await launchOnce();
const second = await launchOnce();
const result = { app: APP, userData: USER_DATA, firstLaunch: first, secondLaunch: second, measuredAt: new Date().toISOString(), status: "PASS" };
console.log(JSON.stringify(result, null, 2));
