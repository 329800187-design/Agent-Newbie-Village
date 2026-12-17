import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, openSync, closeSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  PRODUCT_SERVER_IDENTITY,
  isProcessAlive,
  portIsFree,
  productCommandMatches,
  requestProduct,
  sleep,
  waitForPortRelease,
  waitForProcessExit,
} from "./local-runtime.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtimeDir = join(root, ".runtime");
const pidFile = join(runtimeDir, "learner.pid");
const pidMetaFile = join(runtimeDir, "learner.pid.json");
const portFile = join(runtimeDir, "learner.port");
const statusFile = join(runtimeDir, "learner.status");
const logFile = join(runtimeDir, "learner.log");
const autoOpen = process.env.LEARNER_AUTO_OPEN !== "NO";
const host = "127.0.0.1";

async function choosePort() {
  const requested = Number(process.env.LEARNER_PORT || 0);
  if (requested) {
    if (!(await portIsFree(requested, host))) throw new Error(`PORT_IN_USE:${requested}; choose another LEARNER_PORT`);
    return requested;
  }
  // The default origin is part of the local profile boundary. Silently
  // moving to another port creates a new IndexedDB origin and looks like a
  // blank product, so require an explicit LEARNER_PORT when 4173 is occupied.
  const stablePort = Number(process.env.LEARNER_PORT_DEFAULT || 4173);
  if (!(await portIsFree(stablePort, host))) throw new Error(`PORT_IN_USE:${stablePort}; stable save origin is occupied; stop the existing owner or set LEARNER_PORT explicitly`);
  return stablePort;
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
  return Boolean(commandLine) && productCommandMatches(commandLine, meta);
}

function terminatePid(pid) {
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    } else {
      try { process.kill(-pid, "SIGTERM"); } catch { process.kill(pid, "SIGTERM"); }
    }
    return true;
  } catch {
    return false;
  }
}

async function terminateOwnedProcess(pid, port) {
  if (isProcessAlive(pid)) terminatePid(pid);
  const stopped = await waitForProcessExit(pid, 10_000);
  const released = !port || await waitForPortRelease(Number(port), host, 10_000);
  return { stopped, released };
}

async function waitForExistingProduct(url, pid, meta, timeoutMs = 4_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt <= timeoutMs) {
    if (!isProcessAlive(pid) || !ownsProcess(pid, meta)) return false;
    const response = await requestProduct(url);
    if (response.valid && ownsProcess(pid, meta)) return true;
    await sleep(200);
  }
  return false;
}

export async function waitForHttp(url, child, meta, timeoutMs = 30_000) {
  const startedAt = Date.now();
  let lastReason = "LOCAL_SERVER_NOT_PRODUCT";
  while (Date.now() - startedAt <= timeoutMs) {
    if (child.exitCode !== null) throw new Error(`LOCAL_SERVER_EXITED:${child.exitCode}`);
    if (!isProcessAlive(child.pid) || !ownsProcess(child.pid, meta)) {
      lastReason = "SERVER_IDENTITY_NOT_VERIFIED";
      await sleep(200);
      continue;
    }
    const response = await requestProduct(url);
    if (response.valid && ownsProcess(child.pid, meta)) return response;
    lastReason = response.statusCode === 200 ? "LOCAL_SERVER_HOME_INVALID" : `LOCAL_SERVER_HTTP_${response.statusCode ?? "UNAVAILABLE"}`;
    await sleep(200);
  }
  throw new Error(`LOCAL_SERVER_TIMEOUT:${lastReason}`);
}

function writeStatus(lines) {
  writeFileSync(statusFile, `${lines.join("\n")}\n`, "utf8");
  console.log(lines.join("\n"));
}

async function main() {
  mkdirSync(runtimeDir, { recursive: true });
  if (existsSync(pidFile)) {
    const existingPid = Number(readFileSync(pidFile, "utf8").trim());
    const existingMeta = readProcessMeta();
    const existingPort = existsSync(portFile) ? readFileSync(portFile, "utf8").trim() : "";
    if (isProcessAlive(existingPid) && ownsProcess(existingPid, existingMeta)) {
      const valid = existingPort && await waitForExistingProduct(`http://${host}:${existingPort}/`, existingPid, existingMeta);
      if (valid) {
        writeStatus(["PRODUCT_START=PASS", "LOCAL_SERVER=PASS", "BROWSER_AUTO_OPEN=SKIPPED_ALREADY_RUNNING", "DEFAULT_HOME=PASS", "SERVER_IDENTITY=PASS", `LEARNER_PID=${existingPid}`, `LEARNER_PORT=${existingPort}`, `LEARNER_URL=http://${host}:${existingPort}/`, "START_RESULT=ALREADY_RUNNING"]);
        return;
      }
      const cleaned = await terminateOwnedProcess(existingPid, existingPort);
      if (!cleaned.stopped || !cleaned.released) throw new Error("STALE_PRODUCT_PROCESS_CLEANUP_FAILED");
    } else if (isProcessAlive(existingPid)) {
      console.log(`PID_REUSE_BLOCKED=${existingPid} · 记录的 PID 不属于 Agent 新手村，未终止该进程`);
    }
    rmSync(pidFile, { force: true });
    rmSync(pidMetaFile, { force: true });
    rmSync(portFile, { force: true });
  }

  let mode;
  let port;
  try {
    mode = selectMode();
    port = await choosePort();
  } catch (error) {
    writeStatus([
      "PRODUCT_START=FAILED",
      "DEFAULT_HOME=FAILED",
      "SERVER_IDENTITY=FAILED",
      `START_ERROR=${error instanceof Error ? error.message : String(error)}`,
    ]);
    throw error;
  }
  const url = `http://${host}:${port}/`;
  const logFd = openSync(logFile, "a");
  const command = mode === "dev" ? (process.platform === "win32" ? "npm.cmd" : "npm") : process.execPath;
  const args = mode === "dev"
    ? ["run", "dev:learner", "--", "--host", host, "--port", String(port)]
    : ["tools/serve-dist.mjs", "--host", host, "--port", String(port)];
  const child = spawn(command, args, { cwd: root, detached: process.platform !== "win32", env: { ...process.env, npm_config_offline: "true" }, stdio: ["ignore", logFd, logFd], windowsHide: true });
  const meta = { pid: child.pid, port, mode, runtime: process.execPath, command: args.join(" "), serverIdentity: PRODUCT_SERVER_IDENTITY, startedAt: new Date().toISOString() };
  writeFileSync(pidFile, String(child.pid), "utf8");
  writeFileSync(pidMetaFile, JSON.stringify(meta, null, 2), "utf8");
  writeFileSync(portFile, String(port), "utf8");

  let cleaning = false;
  let logClosed = false;
  const cleanup = async () => {
    if (cleaning) return { stopped: true, released: true };
    cleaning = true;
    const result = await terminateOwnedProcess(child.pid, port);
    if (!logClosed) { closeSync(logFd); logClosed = true; }
    if (result.stopped && result.released) {
      rmSync(pidFile, { force: true });
      rmSync(pidMetaFile, { force: true });
      rmSync(portFile, { force: true });
    }
    return result;
  };
  const shutdown = async code => { await cleanup(); process.exit(code); };
  process.once("SIGINT", () => { void shutdown(130); });
  process.once("SIGTERM", () => { void shutdown(143); });
  child.once("error", error => { console.error(`START_BLOCKED:${error.message}`); });
  try {
    await waitForHttp(url, child, meta);
    const browser = openBrowser(url);
    writeStatus([
      "PRODUCT_START=PASS",
      "LOCAL_SERVER=PASS",
      `BROWSER_AUTO_OPEN=${browser}`,
      "DEFAULT_HOME=PASS",
      "SERVER_IDENTITY=PASS",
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
    writeStatus(["PRODUCT_START=FAILED", "DEFAULT_HOME=FAILED", "SERVER_IDENTITY=FAILED", `START_ERROR=${error instanceof Error ? error.message : String(error)}`]);
    const cleaned = await cleanup();
    if (!cleaned.stopped || !cleaned.released) throw new Error(`START_CLEANUP_FAILED:${error instanceof Error ? error.message : String(error)}`);
    throw error;
  }

  await new Promise(resolveChild => child.once("exit", resolveChild));
  await cleanup();
}

main().catch(error => { console.error(`START_BLOCKED: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 3; });
