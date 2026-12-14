import { existsSync } from "node:fs";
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
  return major === 20 && minor >= 19;
}

const checks = [
  check("node", nodeIsSupported(process.version), `detected ${process.version}; expected >=20.19.0 <21`),
  check("root_package", existsSync(join(root, "package.json")), "package.json is present"),
  check("lockfile", existsSync(join(root, "package-lock.json")), "package-lock.json is present"),
  check("learner_config", existsSync(join(root, "apps/learner/vite.config.ts")), "learner Vite config is present"),
  check(
    "local_vite",
    existsSync(join(root, "node_modules/.bin/vite")) || existsSync(join(root, "apps/learner/node_modules/.bin/vite")),
    "local Vite executable is available",
  ),
  check(
    "prebuilt_learner",
    existsSync(join(root, "dist/learner/index.html")),
    "prebuilt learner bundle is available for dependency-free offline serving",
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
  ...projectIds.map((projectId) => check(
    `project_${projectId}`,
    existsSync(join(root, "apps/learner/public/projects", projectId, "manifest.json")),
    `${projectId}/manifest.json is present`,
  )),
  check("offline_policy", true, "no network probe, install, or remote dependency check was attempted"),
];

const ready = checks.every((item) => item.status === "PASS");
const report = {
  schemaVersion: "phase3-environment-check-v1",
  status: ready ? "READY_OFFLINE" : "NOT_READY",
  checkedAt: new Date().toISOString(),
  networkAccess: "NOT_USED",
  checks,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`ENVIRONMENT_STATUS=${report.status}`);
  console.log(`NETWORK_ACCESS=${report.networkAccess}`);
  for (const item of checks) console.log(`${item.id}=${item.status} ${item.detail}`);
}

process.exitCode = ready ? 0 : 1;
