import { existsSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { isProcessAlive, portIsFree, productCommandMatches, waitForPortRelease, waitForProcessExit } from "./local-runtime.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtimeDir = join(root, ".runtime");
const pidFile = join(runtimeDir, "learner.pid");
const pidMetaFile = join(runtimeDir, "learner.pid.json");
const portFile = join(runtimeDir, "learner.port");
const statusFile = join(runtimeDir, "learner.status");
const host = "127.0.0.1";

function processCommand(pid) {
  if (process.platform === "win32") {
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter \"ProcessId = ${Number(pid)}\").CommandLine`], { encoding: "utf8", windowsHide: true });
    return result.status === 0 ? String(result.stdout ?? "").trim() : "";
  }
  const result = spawnSync("ps", ["-p", String(pid), "-o", "command="], { encoding: "utf8" });
  return result.status === 0 ? String(result.stdout ?? "").trim() : "";
}

function readMeta() {
  if (!existsSync(pidMetaFile)) return {};
  try { return JSON.parse(readFileSync(pidMetaFile, "utf8")); } catch { return {}; }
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

const pid = existsSync(pidFile) ? Number(readFileSync(pidFile, "utf8").trim()) : 0;
const port = existsSync(portFile) ? Number(readFileSync(portFile, "utf8").trim()) : 0;
const meta = readMeta();
let exitCode = 0;

if (pid && isProcessAlive(pid)) {
  const commandLine = processCommand(pid);
  if (!productCommandMatches(commandLine, meta)) {
    console.log(`PID_REUSE_BLOCKED=${pid} · 记录的 PID 不属于 Agent 新手村，未终止该进程`);
    console.log("PRODUCT_STOP=BLOCKED");
    exitCode = 4;
  } else {
    terminatePid(pid);
    const stopped = await waitForProcessExit(pid, 10_000);
    const released = !port || await waitForPortRelease(port, host, 10_000);
    if (stopped && released) {
      console.log("PRODUCT_STOP=PASS");
      if (port) console.log(`LEARNER_PORT=${port}`);
      rmSync(pidFile, { force: true });
      rmSync(pidMetaFile, { force: true });
      rmSync(portFile, { force: true });
      rmSync(statusFile, { force: true });
    } else {
      console.log(`PRODUCT_STOP=FAILED · processExited=${stopped} portReleased=${released}`);
      exitCode = 3;
    }
  }
} else {
  console.log("PRODUCT_STOP=NOOP");
  if (!port || await portIsFree(port, host)) {
    rmSync(pidFile, { force: true });
    rmSync(pidMetaFile, { force: true });
    rmSync(portFile, { force: true });
    rmSync(statusFile, { force: true });
  }
}

process.exitCode = exitCode;
