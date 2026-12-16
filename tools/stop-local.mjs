import { existsSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtimeDir = join(root, ".runtime");
const pidFile = join(runtimeDir, "learner.pid");
const pidMetaFile = join(runtimeDir, "learner.pid.json");
const portFile = join(runtimeDir, "learner.port");
const statusFile = join(runtimeDir, "learner.status");

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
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
  const expectedPort = String(meta.port ?? "");
  const serviceProcess = commandLine.includes("tools/serve-dist.mjs") || commandLine.includes("tools\\serve-dist.mjs") || (commandLine.includes("vite") && commandLine.includes("learner"));
  return serviceProcess && (!expectedPort || commandLine.includes(`--port ${expectedPort}`));
}

function readMeta() {
  if (!existsSync(pidMetaFile)) return {};
  try { return JSON.parse(readFileSync(pidMetaFile, "utf8")); } catch { return {}; }
}

const pid = existsSync(pidFile) ? Number(readFileSync(pidFile, "utf8").trim()) : 0;
const port = existsSync(portFile) ? readFileSync(portFile, "utf8").trim() : "";
const meta = readMeta();
if (pid && alive(pid)) {
  if (!ownsProcess(pid, meta)) {
    console.log(`PID_REUSE_BLOCKED=${pid} · 记录的 PID 不属于 Agent 新手村，未终止该进程`);
  } else if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    console.log("PRODUCT_STOP=PASS");
  } else {
    try { process.kill(-pid, "SIGTERM"); console.log("PRODUCT_STOP=PASS"); }
    catch { try { process.kill(pid, "SIGTERM"); console.log("PRODUCT_STOP=PASS"); } catch { console.log("PRODUCT_STOP=NOOP"); } }
  }
} else {
  console.log("PRODUCT_STOP=NOOP");
}
if (port) console.log(`LEARNER_PORT=${port}`);
rmSync(pidFile, { force: true });
rmSync(pidMetaFile, { force: true });
rmSync(portFile, { force: true });
rmSync(statusFile, { force: true });
