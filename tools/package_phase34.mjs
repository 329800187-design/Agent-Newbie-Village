import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, chmodSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { basename, dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const output = process.env.PHASE34_OUTPUT_DIR || "/Users/mac/Desktop/Agent新手村-可体验版";
const macRuntime = process.env.PHASE34_MAC_RUNTIME;
const winRuntime = process.env.PHASE34_WIN_RUNTIME;
const nodeVersion = "v26.15.0";
const runtimeSources = {
  mac: { url: "https://nodejs.org/dist/v26.15.0/node-v26.15.0-darwin-arm64.tar.gz", archiveSha256: "6de622de10ad1bd66a25d6d5d9cef09aafc9b9985a79e83dfa0d52f0c93be406" },
  windows: { url: "https://nodejs.org/dist/v26.15.0/win-x64/node.exe", archiveSha256: "833569f1bb586ea2e7547383f02b5f1fc3fb70fd9204399c40625603c3794588" },
};

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function requiredPath(path, label) {
  if (!existsSync(path)) throw new Error(`PACKAGE_INPUT_MISSING:${label}:${path}`);
}

function writeLauncher(folder, platform) {
  if (platform === "mac") {
    const launcher = join(folder, "Agent新手村.command");
    writeFileSync(launcher, '#!/bin/sh\nset -eu\nROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)\nexec "$ROOT/tools/start.command" "$@"\n', "utf8");
    chmodSync(launcher, 0o755);
  } else {
    writeFileSync(join(folder, "Agent新手村.bat"), '@echo off\nsetlocal\npushd "%~dp0"\ntools\\start.bat %*\nset "EXIT_CODE=%ERRORLEVEL%"\npopd\nexit /b %EXIT_CODE%\n', "utf8");
  }
}

function writeReadme(folder, platform) {
  const launcher = platform === "mac" ? "Agent新手村.command" : "Agent新手村.bat";
  const stop = platform === "mac" ? "tools/stop.command" : "tools\\stop.bat";
  writeFileSync(join(folder, "README-使用说明.md"), `# Agent 新手村 2.0 · Phase 3.4\n\n这是离线可体验版，不需要安装 Node、Python、npm 依赖或 API Key。\n\n## 启动\n\n双击 **${launcher}**。产品会使用包内 Node ${nodeVersion}，自动选择本地端口并尝试打开浏览器。\n\n## 停止\n\n双击 **${stop}**；运行日志在 .runtime/learner.log，端口和状态在 .runtime/。\n\n## 注意\n\n浏览器中的 Python 使用随包 Pyodide；课程和三个项目使用本地 Fixture / MockProvider，不会删除真实文件、写入网络或发送外部请求。\n`, "utf8");
  writeFileSync(join(folder, "VERSION.txt"), "Agent Newbie Village 2.0\nPhase 3.4\nOFFLINE_RUNTIME=Node 26.15.0\n", "utf8");
}

function assemble(platform, runtimePath) {
  requiredPath(join(root, "dist/learner/index.html"), "dist/learner");
  requiredPath(runtimePath, `${platform} runtime`);
  const name = platform === "mac" ? "Agent新手村-Mac-ARM64" : "Agent新手村-Windows-x64";
  const folder = join(staging, name);
  mkdirSync(folder, { recursive: true });
  cpSync(join(root, "dist/learner"), join(folder, "dist/learner"), { recursive: true });
  const deliveryTools = ["start.command", "start.bat", "stop.command", "stop.bat", "start-local.mjs", "stop-local.mjs", "serve-dist.mjs", "check-environment.mjs"];
  mkdirSync(join(folder, "tools"), { recursive: true });
  for (const tool of deliveryTools) copyFileSync(join(root, "tools", tool), join(folder, "tools", tool));
  chmodSync(join(folder, "tools/start.command"), 0o755);
  chmodSync(join(folder, "tools/stop.command"), 0o755);
  mkdirSync(join(folder, "runtime"), { recursive: true });
  copyFileSync(runtimePath, join(folder, "runtime", platform === "mac" ? "node" : "node.exe"));
  if (platform === "mac") chmodSync(join(folder, "runtime/node"), 0o755);
  writeLauncher(folder, platform);
  writeReadme(folder, platform);
  const runtimeFile = join(folder, "runtime", platform === "mac" ? "node" : "node.exe");
  const manifest = {
    schemaVersion: "phase34-offline-delivery-v1",
    platform,
    nodeVersion,
    bundledRuntime: "YES",
    systemNodeDependency: "NONE",
    source: runtimeSources[platform === "mac" ? "mac" : "windows"],
    packagedRuntimeSha256: sha256(runtimeFile),
    builtFrom: "Phase 3.4 source branch",
    noExternalCdn: true,
    noPaidApi: true,
  };
  writeFileSync(join(folder, "runtime-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return { name, folder, runtimeSha256: manifest.packagedRuntimeSha256 };
}

const staging = mkdtempSync(join(tmpdir(), "agent-village-phase34-package-"));
mkdirSync(output, { recursive: true });
try {
  if (!macRuntime || !winRuntime) throw new Error("PACKAGE_RUNTIME_INPUTS_REQUIRED: set PHASE34_MAC_RUNTIME and PHASE34_WIN_RUNTIME");
  const mac = assemble("mac", resolve(macRuntime));
  const windows = assemble("windows", resolve(winRuntime));
  const packages = [];
  for (const item of [mac, windows]) {
    const zipName = `${item.name}.zip`;
    const zipPath = join(output, zipName);
    rmSync(zipPath, { force: true });
    execFileSync("zip", ["-qr", zipPath, item.name], { cwd: staging, stdio: "inherit" });
    const desktopZip = join(dirname(output), zipName);
    rmSync(desktopZip, { force: true });
    copyFileSync(zipPath, desktopZip);
    packages.push({ file: zipPath, desktopFile: desktopZip, sha256: sha256(zipPath), bytes: readFileSync(zipPath).byteLength, runtimeSha256: item.runtimeSha256 });
    cpSync(item.folder, join(output, item.name), { recursive: true, force: true });
  }
  const delivery = { schemaVersion: "phase34-delivery-manifest-v1", generatedAt: new Date().toISOString(), root: output, packages, runtimeSources };
  writeFileSync(join(output, "DELIVERY_MANIFEST.json"), `${JSON.stringify(delivery, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(delivery, null, 2));
} finally {
  rmSync(staging, { recursive: true, force: true });
}
