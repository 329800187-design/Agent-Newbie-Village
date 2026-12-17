import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, chmodSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { basename, dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const phaseLabel = process.env.PHASE_DELIVERY_LABEL || "Phase 3.4.1";
const phaseId = process.env.PHASE_DELIVERY_ID || "phase34.1";
const output = process.env.PHASE_DELIVERY_OUTPUT_DIR || process.env.PHASE34_OUTPUT_DIR || "/Users/mac/Desktop/Agent新手村-可体验版";
const macRuntime = process.env.PHASE_DELIVERY_MAC_RUNTIME || process.env.PHASE34_MAC_RUNTIME;
const winRuntime = process.env.PHASE_DELIVERY_WIN_RUNTIME || process.env.PHASE34_WIN_RUNTIME;
const nodeVersion = "v26.15.0";
const buildTimestamp = process.env.PHASE_DELIVERY_BUILD_TIMESTAMP || process.env.PHASE341_BUILD_TIMESTAMP || new Date().toISOString();
const runtimeSources = {
  mac: { url: "https://nodejs.org/dist/v26.15.0/node-v26.15.0-darwin-arm64.tar.gz", archiveSha256: "6de622de10ad1bd66a25d6d5d9cef09aafc9b9985a79e83dfa0d52f0c93be406" },
  windows: { url: "https://nodejs.org/dist/v26.15.0/win-x64/node.exe", archiveSha256: "833569f1bb586ea2e7547383f02b5f1fc3fb70fd9204399c40625603c3794588" },
};
const deliveryTools = ["start.command", "start.bat", "stop.command", "stop.bat", "start-local.mjs", "stop-local.mjs", "local-runtime.mjs", "path-boundary.mjs", "serve-dist.mjs", "check-environment.mjs"];
const pyodideFiles = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function requiredPath(path, label) {
  if (!existsSync(path)) throw new Error(`PACKAGE_INPUT_MISSING:${label}:${path}`);
}

function gitValue(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

const sourceBranch = gitValue(["rev-parse", "--abbrev-ref", "HEAD"]);
const sourceCommit = gitValue(["rev-parse", "HEAD"]);
const pyodidePackage = JSON.parse(readFileSync(join(root, "node_modules/pyodide/package.json"), "utf8"));
const phase4AssetManifestPath = join(root, "apps/learner/public/art/phase4-asset-manifest.json");
const MANIFEST_FILE_SHA256 = sha256(phase4AssetManifestPath);
function assetContentSetHash() {
  const manifest = JSON.parse(readFileSync(phase4AssetManifestPath, "utf8"));
  const entries = Object.values(manifest.records ?? {}).map(record => {
    const relativePath = String(record.path).replace(/^\//u, "");
    const file = join(root, "apps/learner/public", relativePath);
    requiredPath(file, `asset ${record.path}`);
    return { path: String(record.path), sha256: sha256(file) };
  }).sort((left, right) => left.path.localeCompare(right.path));
  return createHash("sha256").update(JSON.stringify(entries)).digest("hex");
}
const ASSET_CONTENT_SET_HASH = assetContentSetHash();

function crlf(content) {
  return content.replace(/\r?\n/gu, "\r\n");
}

function copyDeliveryTool(source, target) {
  if (source.endsWith(".bat")) writeFileSync(target, crlf(readFileSync(source, "utf8")), "utf8");
  else copyFileSync(source, target);
}

function writeLauncher(folder, platform) {
  if (platform === "mac") {
    const launcher = join(folder, "Agent新手村.command");
    writeFileSync(launcher, '#!/bin/sh\nset -eu\nROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)\nexec "$ROOT/tools/start.command" "$@"\n', "utf8");
    chmodSync(launcher, 0o755);
  } else {
    writeFileSync(join(folder, "Agent新手村.bat"), crlf('@echo off\nsetlocal\nchcp 65001 >nul 2>&1\npushd "%~dp0"\ntools\\start.bat %*\nset "EXIT_CODE=%ERRORLEVEL%"\npopd\nexit /b %EXIT_CODE%\n'), "utf8");
  }
}

function writeReadme(folder, platform) {
  const launcher = platform === "mac" ? "Agent新手村.command" : "Agent新手村.bat";
  const stop = platform === "mac" ? "tools/stop.command" : "tools\\stop.bat";
  writeFileSync(join(folder, "README-使用说明.md"), `# Agent 新手村 2.0 · ${phaseLabel}\n\n这是离线可体验版，不需要安装 Node、Python、npm 依赖或 API Key。启动器始终优先使用包内 Node ${nodeVersion}。\n\n## 启动\n\n双击 **${launcher}**。产品会使用包内运行时，自动选择本地端口并尝试打开浏览器。\n\n## 停止\n\n双击 **${stop}**；运行日志在 .runtime/learner.log，端口和状态在 .runtime/。只有确认进程退出且端口释放后，停止命令才报告 PASS。\n\n## Python 能力边界\n\nPython Lab 使用随包 Pyodide Worker 和本地 Python Standard Library。当前包不包含 pandas、numpy 或其他第三方 Wheel，不会访问 CDN、自动安装包或向外部网络发送请求；后续第三方包必须以本地 Wheel、版本和 Hash 单独批准。\n\n## 数据边界\n\n课程、三个项目和 MockProvider 使用本地 Fixture，不会删除真实文件、写入网络或发送外部请求。\n`, "utf8");
  writeFileSync(join(folder, "VERSION.txt"), `Agent Newbie Village 2.0\n${phaseLabel}\nOFFLINE_RUNTIME=Node 26.15.0\nSOURCE_BRANCH=${sourceBranch}\nSOURCE_COMMIT=${sourceCommit}\n`, "utf8");
}

function copyNotices(folder) {
  copyFileSync(join(root, "tools/package-assets/THIRD_PARTY_NOTICES.md"), join(folder, "THIRD_PARTY_NOTICES.md"));
  cpSync(join(root, "tools/package-assets/LICENSES"), join(folder, "LICENSES"), { recursive: true });
}

function pyodideRuntimeHashes() {
  return Object.fromEntries(pyodideFiles.map(file => [file, sha256(join(root, "dist/learner/pyodide", file))]));
}

function writeProvenance(folder, platform, runtimeSha256) {
  const evidence = (process.env.PHASE_DELIVERY_TEST_EVIDENCE || process.env.PHASE341_TEST_EVIDENCE || "NOT_PROVIDED_AT_PACKAGE_TIME").split(";").map(item => item.trim()).filter(Boolean);
  const provenance = {
    schemaVersion: `${phaseId}-build-provenance-v1`,
    sourceBranch,
    sourceCommit,
    buildTimestamp,
    nodeVersion,
    nodeBinarySha256: runtimeSha256,
    pyodideVersion: pyodidePackage.version,
    pyodideRuntimeHashes: pyodideRuntimeHashes(),
    // MANIFEST_FILE_SHA256 identifies the manifest bytes. It does not identify
    // the referenced image contents. Keep the old name only as a compatibility
    // alias; new consumers must use the two explicit fields below.
    assetManifestHash: MANIFEST_FILE_SHA256,
    MANIFEST_FILE_SHA256,
    ASSET_CONTENT_SET_HASH,
    buildToolchain: {
      builderNode: process.version,
      viteVersion: JSON.parse(readFileSync(join(root, "node_modules/vite/package.json"), "utf8")).version,
      zipBuilder: "tools/create_utf8_zip.py · Python stdlib zipfile · UTF-8 EFS",
    },
    testEvidence: evidence,
    platform,
  };
  writeFileSync(join(folder, "BUILD_PROVENANCE.json"), `${JSON.stringify(provenance, null, 2)}\n`, "utf8");
  return provenance;
}

function assemble(platform, runtimePath) {
  requiredPath(join(root, "dist/learner/index.html"), "dist/learner");
  requiredPath(runtimePath, `${platform} runtime`);
  for (const file of pyodideFiles) requiredPath(join(root, "dist/learner/pyodide", file), `Pyodide ${file}`);
  const name = platform === "mac" ? "Agent新手村-Mac-ARM64" : "Agent新手村-Windows-x64";
  const folder = join(staging, name);
  mkdirSync(folder, { recursive: true });
  cpSync(join(root, "dist/learner"), join(folder, "dist/learner"), { recursive: true });
  mkdirSync(join(folder, "tools"), { recursive: true });
  for (const tool of deliveryTools) copyDeliveryTool(join(root, "tools", tool), join(folder, "tools", tool));
  chmodSync(join(folder, "tools/start.command"), 0o755);
  chmodSync(join(folder, "tools/stop.command"), 0o755);
  mkdirSync(join(folder, "runtime"), { recursive: true });
  copyFileSync(runtimePath, join(folder, "runtime", platform === "mac" ? "node" : "node.exe"));
  if (platform === "mac") chmodSync(join(folder, "runtime/node"), 0o755);
  writeLauncher(folder, platform);
  writeReadme(folder, platform);
  copyNotices(folder);
  const runtimeFile = join(folder, "runtime", platform === "mac" ? "node" : "node.exe");
  const manifest = {
    schemaVersion: `${phaseId}-offline-delivery-v1`,
    platform,
    nodeVersion,
    bundledRuntime: "YES",
    systemNodeDependency: "NONE",
    source: runtimeSources[platform === "mac" ? "mac" : "windows"],
    packagedRuntimeSha256: sha256(runtimeFile),
    builtFrom: { sourceBranch, sourceCommit },
    noExternalCdn: true,
    noPaidApi: true,
  };
  writeFileSync(join(folder, "runtime-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  const provenance = writeProvenance(folder, platform, manifest.packagedRuntimeSha256);
  return { name, folder, runtimeSha256: manifest.packagedRuntimeSha256, provenance };
}

const staging = mkdtempSync(join(tmpdir(), `agent-village-${phaseId}-package-`));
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
    execFileSync("python3", [join(root, "tools/create_utf8_zip.py"), item.folder, zipPath], { cwd: root, stdio: "inherit" });
    const desktopZip = join(dirname(output), zipName);
    rmSync(desktopZip, { force: true });
    copyFileSync(zipPath, desktopZip);
    const packageHash = sha256(zipPath);
    writeFileSync(`${desktopZip}.sha256`, `${packageHash}  ${basename(desktopZip)}\n`, "utf8");
    rmSync(join(output, item.name), { recursive: true, force: true });
    cpSync(item.folder, join(output, item.name), { recursive: true });
    packages.push({ file: zipPath, desktopFile: desktopZip, sha256: packageHash, bytes: readFileSync(zipPath).byteLength, runtimeSha256: item.runtimeSha256, platform: item.provenance.platform });
  }
  const delivery = { schemaVersion: `${phaseId}-delivery-manifest-v1`, phaseLabel, generatedAt: buildTimestamp, sourceBranch, sourceCommit, root: output, packages, runtimeSources };
  const manifestPath = join(output, "DELIVERY_MANIFEST.json");
  writeFileSync(manifestPath, `${JSON.stringify(delivery, null, 2)}\n`, "utf8");
  writeFileSync(join(output, "DELIVERY_MANIFEST.sha256"), `${sha256(manifestPath)}  DELIVERY_MANIFEST.json\n`, "utf8");
  console.log(JSON.stringify(delivery, null, 2));
} finally {
  rmSync(staging, { recursive: true, force: true });
}
