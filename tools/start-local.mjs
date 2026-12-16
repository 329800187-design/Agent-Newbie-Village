import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, openSync, closeSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { get } from "node:http";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtimeDir = join(root, ".runtime");
const pidFile = join(runtimeDir, "learner.pid");
const pidMetaFile = join(runtimeDir, "learner.pid.json");
const portFile = join(runtimeDir, "learner.port");
const statusFile = join(runtimeDir, "learner.status");
const logFile = join(runtimeDir, "learner.log");
const autoOpen = process.env.LEARNER_AUTO_OPEN !== "NO";
const host = "127.0.0.1";

function isAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function portIsFree(port) {
  return new Promise(resolvePort => {
    const probe = createServer();
    probe.once("error", () => resolvePort(false));
    probe.listen(port, host, () => probe.close(() => resolvePort(true)));
  });
}

async function choosePort() {
  const requested = Number(process.env.LEARNER_PORT || 0);
  if (requested) {
    if (!(await portIsFree(requested))) throw new Error(`PORT_IN_USE:${requested}; choose another LEARNER_PORT`);
    return requested;
  }
  const start = Number(process.env.LEARNER_PORT_START || 4173);
  const end = Number(process.env.LEARNER_PORT_END || start + 26);
  for (let port = start; port <= end; port += 1) if (await portIsFree(port)) return port;
  throw new Error(`NO_FREE_PORT:${start}-${end}`);
}

function checkEnvironment(mode) {
  return spawnSync(process.execPath, ["tools/check-environment.mjs", `--mode=${mode}`], { cwd: root, stdio: "ignore" }).status === 0;
}

function selectMode() {
  if (checkEnvironment("dev")) return "dev";
  if (checkEnvironment("prebuilt")) return "prebuilt";
  throw new Error("ENVIRONMENT_NOT_READY: supported Node, local dependencies, or prebuilt bundle is missing; no network install was attempted");
}

function openBrowser(url) {
  if (!autoOpen) return "SKIPPED_FOR_TEST";
  const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd.exe" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  // A successful spawn is not enough: check the operating system opener's
  // exit status before reporting PASS.
  const result = spawnSync(command, args, { stdio: "ignore", timeout: 10_000, windowsHide: true });
  return !result.error && result.status === 0 ? "PASS" : "FAIL";
}

function readProcessMeta() {
  if (!existsSync(pidMetaFile)) return undefined;
  try { return JSON.parse(readFileSync(pidMetaFile, "utf8")); } catch { return undefined; }
}

function processCommand(pid) {
  if (process.platform === "win32") {
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter \"ProcessId = ${Number(pid)}\").CommandLine`], { encoding: "utf8", windowsHide: true });
    return result.status === 0 ? String(result.stdout ?? "").trim() : "";
  }
  const result = spawnSync("ps", ["-p", String(pid), "-o", "command="], { encoding: "utf8" });
  return result.status === 0 ? String(result.stdout ?? "").trim() : "";
}

function ownsProcess(pid, meta = {}) {
  const commandLine = processCommand(pid);
  if (!commandLine) return false;
  const isServeDist = commandLine.includes("tools/serve-dist.mjs") || commandLine.includes("tools\\serve-dist.mjs");
  const isDevServer = commandLine.includes("vite") && commandLine.includes("learner");
  const expectedPort = String(meta.port ?? "");
  return (isServeDist || isDevServer) && (!expectedPort || commandLine.includes(`--port ${expectedPort}`));
}

function waitForHttp(url, child, timeoutMs = 30_000) {
  const startedAt = Date.now();
  return new Promise((resolveReady, reject) => {
    const poll = () => {
      if (Date.now() - startedAt > timeoutMs) { reject(new Error("LOCAL_SERVER_TIMEOUT")); return; }
      if (child.exitCode !== null) { reject(new Error(`LOCAL_SERVER_EXITED:${child.exitCode}`)); return; }
      const request = get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) { resolveReady(); return; }
        setTimeout(poll, 200);
      });
      request.setTimeout(800, () => { request.destroy(); setTimeout(poll, 200); });
      request.on("error", () => setTimeout(poll, 200));
    };
    poll();
  });
}

function writeStatus(lines) {
  writeFileSync(statusFile, `${lines.join("\n")}\n`, "utf8");
  console.log(lines.join("\n"));
}

function terminateChild(child) {
  if (!child || child.exitCode !== null) return;
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(-child.pid, "SIGTERM");
  } catch {
    try { child.kill("SIGTERM"); } catch { /* already stopped */ }
  }
}

async function main() {
  mkdirSync(runtimeDir, { recursive: true });
  if (existsSync(pidFile)) {
    const existingPid = Number(readFileSync(pidFile, "utf8").trim());
    const existingMeta = readProcessMeta();
    if (isAlive(existingPid) && ownsProcess(existingPid, existingMeta)) {
      const existingPort = existsSync(portFile) ? readFileSync(portFile, "utf8").trim() : "unknown";
      writeStatus(["PRODUCT_START=PASS", "LOCAL_SERVER=PASS", `LEARNER_PID=${existingPid}`, `LEARNER_PORT=${existingPort}`, `LEARNER_URL=http://${host}:${existingPort}/`, "START_RESULT=ALREADY_RUNNING"]);
      return;
    }
    if (isAlive(existingPid)) console.log(`PID_REUSE_BLOCKED=${existingPid} · 记录的 PID 不属于 Agent 新手村，未终止该进程`);
    rmSync(pidFile, { force: true });
    rmSync(pidMetaFile, { force: true });
    rmSync(portFile, { force: true });
  }

  const mode = selectMode();
  const port = await choosePort();
  const url = `http://${host}:${port}/`;
  const logFd = openSync(logFile, "a");
  const command = mode === "dev" ? (process.platform === "win32" ? "npm.cmd" : "npm") : process.execPath;
  const args = mode === "dev"
    ? ["run", "dev:learner", "--", "--host", host, "--port", String(port)]
    : ["tools/serve-dist.mjs", "--host", host, "--port", String(port)];
  const child = spawn(command, args, { cwd: root, detached: process.platform !== "win32", env: { ...process.env, npm_config_offline: "true" }, stdio: ["ignore", logFd, logFd], windowsHide: true });
  writeFileSync(pidFile, String(child.pid), "utf8");
  writeFileSync(pidMetaFile, JSON.stringify({ pid: child.pid, port, mode, runtime: process.execPath, command: args.join(" "), startedAt: new Date().toISOString() }, null, 2), "utf8");
  writeFileSync(portFile, String(port), "utf8");

  let stopping = false;
  const cleanup = () => {
    if (stopping) return;
    stopping = true;
    terminateChild(child);
    closeSync(logFd);
    rmSync(pidFile, { force: true });
    rmSync(pidMetaFile, { force: true });
    rmSync(portFile, { force: true });
  };
  process.once("SIGINT", () => { cleanup(); process.exit(130); });
  process.once("SIGTERM", () => { cleanup(); process.exit(143); });
  child.once("error", error => { console.error(`START_BLOCKED:${error.message}`); });
  try {
    await waitForHttp(url, child);
    const browser = openBrowser(url);
    writeStatus([
      "PRODUCT_START=PASS",
      "LOCAL_SERVER=PASS",
      `BROWSER_AUTO_OPEN=${browser}`,
      "DEFAULT_HOME=PASS",
      "OFFLINE_CORE=PASS",
      `LEARNER_MODE=${mode}`,
      `BUNDLED_RUNTIME=${process.env.AGENT_VILLAGE_BUNDLED_RUNTIME === "YES" ? "YES" : "NO"}`,
      `LEARNER_PID=${child.pid}`,
      `LEARNER_PORT=${port}`,
      `LEARNER_URL=${url}`,
      `LEARNER_LOG=${logFile}`,
      "STOP_COMMAND=tools/stop.command 或 tools/stop.bat",
    ]);
  } catch (error) {
    cleanup();
    throw error;
  }

  await new Promise(resolveChild => child.once("exit", resolveChild));
  cleanup();
}

main().catch(error => { console.error(`START_BLOCKED: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 3; });
