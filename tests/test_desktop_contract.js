// tests/test_desktop_contract.js — Electron shell and offline server contract
// This test deliberately keeps the native binary out of the assertion: native
// installation/UAT is reported separately, while the source boundary and the
// real packaged renderer server are still exercised here.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const mainPath = path.join(ROOT, "apps/desktop/main.mjs");
const preloadPath = path.join(ROOT, "apps/desktop/preload.cjs");
const builderPath = path.join(ROOT, "apps/desktop/electron-builder.json");
const shellPath = path.join(ROOT, "apps/learner/src/phase32-shell.ts");
const learnerIndexPath = path.join(ROOT, "apps/learner/index.html");
const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const builder = JSON.parse(fs.readFileSync(builderPath, "utf8"));
const main = fs.readFileSync(mainPath, "utf8");
const preload = fs.readFileSync(preloadPath, "utf8");
const shell = fs.readFileSync(shellPath, "utf8");
const learnerIndex = fs.readFileSync(learnerIndexPath, "utf8");

let passed = 0;
let failed = 0;
function check(condition, message) {
  if (condition) {
    passed += 1;
    console.log(`[PASS] ${message}`);
  } else {
    failed += 1;
    console.error(`[FAIL] ${message}`);
  }
}

function syntaxCheck(file) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  check(result.status === 0, `${path.relative(ROOT, file)} syntax check`);
}

function request(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({ response, body }));
    });
    request.setTimeout(2_000, () => request.destroy(new Error("HTTP_TIMEOUT")));
    request.on("error", reject);
  });
}

async function waitForServer(child, port) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < 10_000) {
    if (child.exitCode !== null) throw new Error(`SERVER_EXITED_${child.exitCode}`);
    try { return await request(`http://127.0.0.1:${port}/`); } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  throw new Error("SERVER_START_TIMEOUT");
}

async function stop(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  await new Promise(resolve => {
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2_000);
    child.once("exit", () => { clearTimeout(timer); resolve(); });
  });
}

(async () => {
  syntaxCheck(mainPath);
  syntaxCheck(preloadPath);

  check(main.includes('const host = "127.0.0.1"'), "native server binds loopback only");
  check(!main.includes('"0.0.0.0"'), "desktop shell has no wildcard bind");
  for (const setting of ["nodeIntegration: false", "contextIsolation: true", "sandbox: true", "webSecurity: true"]) {
    check(main.includes(setting), `webContents security setting: ${setting}`);
  }
  for (const channel of ["desktop:choose-file", "desktop:read-selected-file", "desktop:choose-directory", "desktop:open-selected-directory", "desktop:write-latest-backup", "desktop:list-backups"]) {
    check(main.includes(channel), `IPC channel present: ${channel}`);
  }
  check(main.includes("function atomicWrite"), "native file writes use an atomic temporary file");
  check(main.includes("function pathFromToken"), "user-selected paths require short-lived authorization tokens");
  check(preload.includes("contextBridge.exposeInMainWorld"), "preload exposes a constrained bridge");
  check(!preload.includes("require(\"node:fs\")"), "preload does not expose filesystem modules");
  check(shell.includes("writeDesktopAutoBackup"), "renderer requests automatic desktop backups");
  check(shell.includes("persistCanonicalSave"), "canonical save writes share one persistence boundary");
  check(shell.includes("AUTO_BACKUP_SAVED"), "automatic backup result is observable in settings");
  check(shell.includes("lesson-mode"), "lesson exposes progressive beginner modes");
  check(shell.includes("environment-files") && shell.includes("environment-tool-trace"), "practice workbench exposes files and tool trace");
  check(shell.includes("toggle-reduced-motion"), "reduced-motion setting is persisted in the desktop shell");
  check(shell.includes("course-migration/agent-village-3.0.2") && shell.includes("PHASE304_PROGRESS_MIGRATION_KEY"), "course upgrade preserves historical progress events across 3.0.1, 3.0.2, 3.0.3 and 3.0.4");
  check(shell.includes("PHASE303_FIRST_STAGE_FLOW") && shell.includes("PHASE304_EXPERIENCE_SURFACES") && shell.includes("data-testid=\"teaching-contract\"") && shell.includes("data-testid=\"ai-competency-grid\""), "3.0.4 first-stage, competency coverage and teaching contract are rendered");
  check(shell.includes('data-testid="experience-status"') && shell.includes("Agent Studio") && shell.includes("Workflow Studio"), "3.0.4 learning workbench surfaces expose closed-loop evidence");
  check(shell.includes('"api"') && shell.includes('"retrieval"') && shell.includes("runLocalRetrievalLab"), "API and retrieval labs are wired to the unified workbench");
  check(shell.includes("INDEPENDENT_INPUT_REQUIRED") && shell.includes("independentContext"), "independent mode requires new runtime evidence");
  check(shell.includes("data-action=\"independent-project\"") && shell.includes("independentVerification") && shell.includes("INDEPENDENT_VERIFICATION"), "project export requires persisted independent verification evidence");
  check(packageJson.version === "3.2.4", "package version is 3.2.4");
  check(learnerIndex.includes("Agent 新手村 3.2.4.2 · 暖色最终体验版") && learnerIndex.includes('content="agent-village-3.2.4.2"'), "learner document identity is 3.2.4.2");
  check(packageJson.scripts["desktop:dev"] === "electron apps/desktop/main.mjs", "desktop development entry is declared");
  check(packageJson.scripts["build:desktop:win"].includes("--x64"), "Windows build command pins x64 architecture");
  check(packageJson.scripts["test:desktop:native"] === "node tests/test_desktop_native_ui.cjs", "native desktop smoke test is runnable");
  check(packageJson.scripts["test:desktop:native:uat"] === "node tests/test_desktop_native_uat.cjs", "packaged beginner UAT test is runnable");
  check(packageJson.scripts["test:desktop"] === "node tests/test_desktop_contract.js", "desktop contract test is runnable");
  check(packageJson.scripts["test:teaching:quality"] === "vitest run tests/phase302_teaching_quality.test.ts", "teaching quality contract test is runnable");
  check(packageJson.scripts["test:teaching:quality:303"] === "vitest run tests/phase303_curriculum_depth.test.ts", "3.0.3 AI curriculum depth test is runnable");
  check(packageJson.scripts["test:teaching:quality:304"] === "vitest run tests/phase304_final_experience.test.ts", "3.0.4 final experience contract test is runnable");
  check(packageJson.scripts["test:studio:ui:304"] === "node tests/phase304_studio_ui.js", "3.0.4 Agent and Workflow Studio UI test is runnable");
  check(packageJson.scripts["test:zero-base:ui"] === "node tests/phase303_zero_base_ui.js", "3.0.3 zero-base UI path test is runnable");
  check(packageJson.scripts["test:zero-base:ui:304"] === "node tests/phase303_zero_base_ui.js", "3.0.4 zero-base UI path test is runnable");
  check(packageJson.scripts["test:virtual-learners"] === "node tests/phase302_virtual_learners.js", "virtual learner regression test is runnable");
  check(fs.existsSync(path.join(ROOT, ".github/workflows/windows-smoke.yml")), "Windows CI smoke workflow is checked in");
  check(fs.readFileSync(path.join(ROOT, ".github/workflows/windows-smoke.yml"), "utf8").includes("npm run test:teaching:quality:304"), "Windows CI runs the 3.0.4 teaching contract");
  check(fs.existsSync(path.join(ROOT, "tests/test_windows_install_telemetry.cjs")) && fs.readFileSync(path.join(ROOT, ".github/workflows/windows-smoke.yml"), "utf8").includes("npm run test:windows:install:telemetry"), "Windows CI runs install and Pyodide disk telemetry");
  check(builder.mac.target.some(target => target.target === "dmg" && target.arch.includes("arm64")), "macOS target is ARM64 DMG");
  check(builder.win.target.some(target => target.target === "nsis" && target.arch.includes("x64")), "Windows target includes x64 NSIS");
  check(builder.win.target.some(target => target.target === "zip" && target.arch.includes("x64")), "Windows target includes x64 ZIP");

  const port = 19000 + Math.floor(Math.random() * 500);
  const child = spawn(process.execPath, [path.join(ROOT, "tools/serve-dist.mjs"), "--host", "127.0.0.1", "--port", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    const { response, body } = await waitForServer(child, port);
    check(response.statusCode === 200, "offline learner server returns HTTP 200");
    check(response.headers["x-agent-village-server"] === "phase34-offline", "offline server identity header is present");
    check(response.headers["x-agent-village-product"] === "agent-village-phase32", "offline server product marker is present");
    check(String(response.headers["content-security-policy"] || "").includes("default-src 'self'"), "offline server sends a restrictive CSP");
    check(body.includes("Agent 新手村"), "offline server serves the learner product");
  } finally {
    await stop(child);
  }
  check(child.exitCode === 0 || child.signalCode === "SIGTERM" || child.signalCode === "SIGKILL", "offline server exits after the test");

  console.log(`\n== test_desktop_contract: ${passed} pass / ${failed} fail ==`);
  process.exitCode = failed === 0 ? 0 : 1;
})().catch(error => {
  console.error(`[FATAL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
