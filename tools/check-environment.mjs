import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const projectIds = ["work-brief", "python-cleaning", "local-agent"];

function check(id, ok, detail) {
  return { id, status: ok ? "PASS" : "NOT_READY", detail };
}

function nodeIsSupported(version) {
  const match = /^v(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return (major === 22 && minor >= 12) || major === 24 || major === 26;
}

const modeArg = process.argv.find(value => value.startsWith("--mode="));
const mode = modeArg?.slice("--mode=".length) || "dev";
const detectedNodeVersion = process.env.AGENT_VILLAGE_NODE_VERSION || process.version;
const bundledRuntimePaths = [join(root, "runtime", "node"), join(root, "runtime", "node.exe")];
const normalizedExecPath = process.execPath.replaceAll("\\", "/");
const bundledRuntimePresent = bundledRuntimePaths.some(candidate => existsSync(candidate));
const usingBundledRuntime = process.env.AGENT_VILLAGE_BUNDLED_RUNTIME === "YES"
  || bundledRuntimePaths.some(candidate => resolve(candidate) === resolve(process.execPath))
  || normalizedExecPath.includes("/runtime/node") || normalizedExecPath.endsWith("/runtime/node.exe");
if (!new Set(["dev", "prebuilt"]).has(mode)) {
  console.error(`ENVIRONMENT_MODE_INVALID=${mode}`);
  process.exitCode = 2;
  process.exit();
}

const commonChecks = [
  check("node", nodeIsSupported(detectedNodeVersion), `detected ${detectedNodeVersion}; supported ranges are Node 22.12.x, 24.x, or 26.x`),
  check("root_package", existsSync(join(root, "package.json")), "package.json is present"),
  check("lockfile", existsSync(join(root, "package-lock.json")), "package-lock.json is present"),
];

const devChecks = [
  check("learner_config", existsSync(join(root, "apps/learner/vite.config.ts")), "learner Vite config is present"),
  check(
    "local_vite",
    existsSync(join(root, "node_modules/.bin/vite")) || existsSync(join(root, "apps/learner/node_modules/.bin/vite")),
    "local Vite executable is available",
  ),
  check(
    "local_pyodide",
    existsSync(join(root, "node_modules/pyodide/pyodide.mjs")) && existsSync(join(root, "node_modules/pyodide/pyodide.asm.wasm")),
    "pinned Pyodide runtime files are available locally",
  ),
  check(
    "local_mcp_sdk",
    existsSync(join(root, "node_modules/@modelcontextprotocol/sdk")),
    "official MCP SDK is available locally",
  ),
  check(
    "formal_visuals",
    existsSync(join(root, "apps/learner/public/visual/agent-village.svg")),
    "Phase 3.3 authored local vector visual system is present",
  ),
  ...projectIds.map((projectId) => check(
    `project_${projectId}`,
    existsSync(join(root, "apps/learner/public/projects", projectId, "manifest.json")),
    `${projectId}/manifest.json is present`,
  )),
  check("offline_policy", true, "no network probe, install, or remote dependency check was attempted"),
];

function prebuiltChecks() {
  const dist = join(root, "dist/learner");
  const assets = join(dist, "assets");
  const indexPath = join(dist, "index.html");
  const index = existsSync(indexPath) ? readFileSync(indexPath, "utf8") : "";
  const assetNames = existsSync(assets) ? readdirSync(assets) : [];
  const required = [
    ["prebuilt_learner", existsSync(indexPath), "dist/learner/index.html is present"],
    ["prebuilt_entry_script", /<script[^>]+src=["'][^"']+\.js["']/u.test(index) && assetNames.some(name => name.endsWith(".js")), "entry JavaScript is present and referenced"],
    ["prebuilt_worker", assetNames.some(name => name.startsWith("pyodide-worker-") && name.endsWith(".js")), "Pyodide worker bundle is present"],
    ["prebuilt_pyodide_module", existsSync(join(dist, "pyodide/pyodide.mjs")), "Pyodide main module is present"],
    ["prebuilt_pyodide_asm", existsSync(join(dist, "pyodide/pyodide.asm.mjs")), "Pyodide ASM module is present"],
    ["prebuilt_pyodide_wasm", existsSync(join(dist, "pyodide/pyodide.asm.wasm")), "Pyodide WASM is present"],
    ["prebuilt_python_stdlib", existsSync(join(dist, "pyodide/python_stdlib.zip")), "Python standard library archive is present"],
    ["prebuilt_pyodide_lock", existsSync(join(dist, "pyodide/pyodide-lock.json")), "Pyodide lockfile is present"],
    ["prebuilt_visuals", existsSync(join(dist, "visual/agent-village.svg")), "formal local vector visual bundle is present"],
    ["prebuilt_fixtures", existsSync(join(dist, "fixtures/work-brief/weekly_updates.md")), "offline work-brief fixtures are present"],
    ["prebuilt_projects", projectIds.every(projectId => existsSync(join(dist, "projects", projectId, "manifest.json"))), "all guided project manifests are present"],
  ];
  return required.map(([id, ok, detail]) => check(id, ok, detail));
}

const checks = mode === "dev" ? [...commonChecks, ...devChecks] : [
  check("node", nodeIsSupported(detectedNodeVersion), `detected ${detectedNodeVersion}; supported ranges are Node 22.12.x, 24.x, or 26.x`),
  check("bundled_runtime", true, bundledRuntimePresent && usingBundledRuntime ? `bundled runtime ${process.execPath}` : "INSPECTOR_ONLY · the product launcher enforces runtime/node; this static checker may run with host Node"),
  check("system_node_dependency", true, "NONE_FOR_PRODUCT · start.command/start.bat select runtime/node; host Node is only an optional static-checker process"),
  ...prebuiltChecks(),
  check("prebuilt_mode", true, "development dependencies are intentionally not required"),
  check("offline_policy", true, "no network probe, install, or remote dependency check was attempted"),
];

const ready = checks.every((item) => item.status === "PASS");
const report = {
  schemaVersion: "phase3-environment-check-v1",
  status: ready ? "READY_OFFLINE" : "NOT_READY",
  mode,
  checkedAt: new Date().toISOString(),
  networkAccess: "NOT_USED",
  checks,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`ENVIRONMENT_STATUS=${report.status}`);
  console.log(`ENVIRONMENT_MODE=${report.mode}`);
  console.log(`NETWORK_ACCESS=${report.networkAccess}`);
  for (const item of checks) console.log(`${item.id}=${item.status} ${item.detail}`);
}

process.exitCode = ready ? 0 : 1;
