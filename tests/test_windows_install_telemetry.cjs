// Windows x64 runner telemetry for the installed, packaged application.
// It measures the actual NSIS install directory, isolated first-launch data,
// and the disk/working-set delta observed after a real offline Pyodide run.
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

if (process.platform !== "win32") {
  console.log("WINDOWS_INSTALL_TELEMETRY=NOT_RUN_NON_WINDOWS");
  process.exit(0);
}

const ROOT = path.resolve(__dirname, "..");
const APP = path.resolve(process.env.AGENT_VILLAGE_WINDOWS_APP_PATH || path.join(ROOT, "release/phase324-desktop/win-unpacked/Agent新手村.exe"));
const INSTALL_DIR = path.resolve(process.env.AGENT_VILLAGE_INSTALL_DIR || path.dirname(APP));
const REPORT_ROOT = path.resolve(process.env.WINDOWS_INSTALL_TELEMETRY_REPORT_ROOT || path.join(ROOT, "reports/phase3.2.4.2/windows-runner"));
fs.mkdirSync(REPORT_ROOT, { recursive: true });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    server.close(() => resolve(port));
  });
});
const get = url => new Promise((resolve, reject) => {
  const request = http.get(url, response => {
    let body = "";
    response.setEncoding("utf8");
    response.on("data", chunk => { body += chunk; });
    response.on("end", () => resolve({ status: response.statusCode, body }));
  });
  request.setTimeout(2_000, () => request.destroy(new Error("HTTP_TIMEOUT")));
  request.on("error", reject);
});
async function waitFor(url, predicate, child, timeoutMs = 45_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error("APP_EXITED:" + child.exitCode);
    try {
      const value = await get(url);
      if (predicate(value)) return value;
    } catch {}
    await sleep(100);
  }
  throw new Error("TIMEOUT:" + url);
}
function measureTree(root) {
  const files = [];
  const pending = [root];
  while (pending.length) {
    const current = pending.pop();
    let stat;
    try { stat = fs.lstatSync(current); } catch { continue; }
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) {
      let entries = [];
      try { entries = fs.readdirSync(current); } catch { continue; }
      for (const entry of entries) pending.push(path.join(current, entry));
    } else if (stat.isFile()) {
      files.push({ path: path.relative(root, current), bytes: stat.size });
    }
  }
  files.sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));
  return { path: root, files: files.length, bytes: files.reduce((sum, file) => sum + file.bytes, 0), topFiles: files.slice(0, 10) };
}
function workingSetBytes(pid) {
  const script = [
    "$root = " + Number(pid) + ";",
    "$ids = [System.Collections.Generic.HashSet[int]]::new();",
    "$ids.Add($root) | Out-Null;",
    "$changed = $true;",
    "while ($changed) {",
    "  $changed = $false;",
    "  foreach ($process in Get-CimInstance Win32_Process) {",
    "    $childId = [int]$process.ProcessId;",
    "    $parentId = [int]$process.ParentProcessId;",
    "    if ($ids.Contains($parentId) -and -not $ids.Contains($childId)) { $ids.Add($childId) | Out-Null; $changed = $true }",
    "  }",
    "}",
    "$sum = 0;",
    "foreach ($id in $ids) { try { $sum += (Get-Process -Id $id -ErrorAction Stop).WorkingSet64 } catch {} }",
    "[Console]::WriteLine($sum);",
  ].join(" ");
  try {
    const output = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { encoding: "utf8" }).trim();
    const value = Number(output.split(/\r?\n/u).at(-1));
    return Number.isFinite(value) ? value : 0;
  } catch { return 0; }
}
async function waitForExit(child) {
  const started = Date.now();
  while (Date.now() - started < 15_000) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  await sleep(500);
}
async function launch(userData) {
  const port = await freePort();
  const debugPort = await freePort();
  const child = spawn(APP, ["--no-sandbox", "--disable-gpu", "--user-data-dir=" + userData, "--remote-debugging-port=" + debugPort], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    windowsHide: true,
    stdio: "ignore",
  });
  await waitFor("http://127.0.0.1:" + port + "/", value => value.status === 200 && value.body.includes("Agent 新手村"), child);
  await waitFor("http://127.0.0.1:" + debugPort + "/json/version", value => value.status === 200, child);
  const browser = await chromium.connectOverCDP("http://127.0.0.1:" + debugPort);
  for (let i = 0; i < 300; i += 1) {
    const page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().includes("127.0.0.1:" + port));
    if (page) {
      page.setDefaultTimeout(90_000);
      return { browser, page, child };
    }
    await sleep(100);
  }
  throw new Error("RENDERER_PAGE_MISSING");
}
async function closeSession(session) {
  try { await session.page.evaluate(() => window.agentVillageDesktop?.app?.quit?.()); } catch {}
  await waitForExit(session.child);
  await session.browser.close().catch(() => {});
}

(async () => {
  if (!fs.existsSync(APP)) throw new Error("WINDOWS_APP_MISSING:" + APP);
  const installedAppRoot = path.join(INSTALL_DIR, "resources", "app");
  const pyodideRoot = path.join(installedAppRoot, "dist", "learner", "pyodide");
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), "agent-village-3.2.4.2-telemetry-"));
  const install = measureTree(INSTALL_DIR);
  const pyodideBundle = measureTree(pyodideRoot);
  const firstUserData = measureTree(userData);
  const session = await launch(userData);
  let firstLaunchUserData;
  let beforePyodideWorkingSetBytes = 0;
  let afterPyodideWorkingSetBytes = 0;
  let appInfo;
  try {
    await session.page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    appInfo = await session.page.evaluate(() => window.agentVillageDesktop?.app?.info?.());
    firstLaunchUserData = measureTree(userData);
    beforePyodideWorkingSetBytes = workingSetBytes(session.child.pid);
    await session.page.click('[data-nav="labs"]');
    await session.page.click('[data-lab="python"]');
    await session.page.locator('[data-field="python-code"]').fill('print("windows-telemetry-pyodide")');
    await session.page.locator('[data-field="python-input"]').fill("{}");
    await session.page.locator('[data-field="python-files"]').fill("{}");
    await session.page.locator('[data-action="run-python"]').click();
    await session.page.waitForFunction(() => {
      const output = document.querySelector('[data-testid="lab-output"]')?.textContent || "";
      return output.includes('"status": "ok"') && output.includes("windows-telemetry-pyodide");
    });
    await sleep(500);
    afterPyodideWorkingSetBytes = workingSetBytes(session.child.pid);
  } finally {
    await closeSession(session);
  }
  const afterPyodideUserData = measureTree(userData);
  const report = {
    task: "AGENT_NEWBIE_VILLAGE_3_2_4_2",
    platform: "Windows-x64-GitHub-Runner",
    app: APP,
    installDirectory: INSTALL_DIR,
    userData,
    appInfo,
    installFootprintBytes: install.bytes,
    installFootprintFiles: install.files,
    installTopFiles: install.topFiles,
    firstLaunchUserDataBytes: firstLaunchUserData.bytes,
    firstLaunchUserDataFiles: firstLaunchUserData.files,
    firstLaunchUserDataDeltaBytes: firstLaunchUserData.bytes - firstUserData.bytes,
    pyodideBundleBytes: pyodideBundle.bytes,
    pyodideBundleFiles: pyodideBundle.files,
    pyodideRuntimeDiskDeltaBytes: afterPyodideUserData.bytes - firstLaunchUserData.bytes,
    pyodideRuntimeWorkingSetDeltaBytes: afterPyodideWorkingSetBytes - beforePyodideWorkingSetBytes,
    afterPyodideUserDataBytes: afterPyodideUserData.bytes,
    measuredAt: new Date().toISOString(),
    status: install.bytes > 0 && pyodideBundle.bytes > 0 && appInfo?.version === "3.2.4" && appInfo?.productVersion === "3.2.4.2" ? "PASS" : "FAIL",
  };
  fs.writeFileSync(path.join(REPORT_ROOT, "windows-install-telemetry.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("WINDOWS_INSTALL_FOOTPRINT_BYTES=" + report.installFootprintBytes);
  console.log("WINDOWS_FIRST_LAUNCH_USER_DATA_BYTES=" + report.firstLaunchUserDataBytes);
  console.log("WINDOWS_PYODIDE_BUNDLE_BYTES=" + report.pyodideBundleBytes);
  console.log("WINDOWS_PYODIDE_RUNTIME_DISK_DELTA_BYTES=" + report.pyodideRuntimeDiskDeltaBytes);
  console.log("WINDOWS_PYODIDE_RUNTIME_WORKING_SET_DELTA_BYTES=" + report.pyodideRuntimeWorkingSetDeltaBytes);
  console.log("WINDOWS_INSTALL_TELEMETRY=" + report.status);
  if (report.status !== "PASS") process.exitCode = 1;
})().catch(error => {
  console.error("[FAIL] " + (error instanceof Error ? error.stack : String(error)));
  process.exitCode = 1;
});
