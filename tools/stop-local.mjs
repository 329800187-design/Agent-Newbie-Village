import { existsSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtimeDir = join(root, ".runtime");
const pidFile = join(runtimeDir, "learner.pid");
const portFile = join(runtimeDir, "learner.port");
const statusFile = join(runtimeDir, "learner.status");

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

const pid = existsSync(pidFile) ? Number(readFileSync(pidFile, "utf8").trim()) : 0;
const port = existsSync(portFile) ? readFileSync(portFile, "utf8").trim() : "";
if (pid && alive(pid)) {
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  else {
    try { process.kill(-pid, "SIGTERM"); } catch { try { process.kill(pid, "SIGTERM"); } catch { /* already stopped */ } }
  }
  console.log("PRODUCT_STOP=PASS");
} else {
  console.log("PRODUCT_STOP=NOOP");
}
if (port) console.log(`LEARNER_PORT=${port}`);
rmSync(pidFile, { force: true });
rmSync(portFile, { force: true });
rmSync(statusFile, { force: true });
