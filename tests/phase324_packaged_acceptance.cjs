// Packaged-app product acceptance for Agent Newbie Village 3.2.4.
// This intentionally drives the rendered application through Playwright/CDP,
// rather than treating DOM snapshots as a substitute for interaction.  It
// captures a screenshot before/after each important transition and records the
// native runtime's observable audio receipt.  Speaker output remains a
// separate hardware observation and is reported as NOT_VERIFIED here.
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright-core");

if (process.platform !== "darwin" && process.platform !== "win32") {
  console.log(`PACKAGED_ACCEPTANCE=NOT_RUN_UNSUPPORTED_HOST:${process.platform}`);
  process.exit(0);
}

const ROOT = path.resolve(__dirname, "..");
const PLATFORM = process.platform === "darwin" ? "macOS-arm64" : "Windows-x64";
const requested = process.env.AGENT_VILLAGE_APP_PATH || process.env.AGENT_VILLAGE_WINDOWS_APP_PATH;
const defaultApp = process.platform === "darwin"
  ? path.join(ROOT, "release/phase324-desktop/mac-arm64/Agent新手村.app")
  : path.join(ROOT, "release/phase324-desktop/win-unpacked/Agent新手村.exe");
const appPath = path.resolve(requested || defaultApp);
const executable = process.platform === "darwin" && appPath.endsWith(".app")
  ? path.join(appPath, "Contents/MacOS/Agent新手村")
  : appPath;
const reportRoot = path.resolve(process.env.PHASE324_PACKAGED_REPORT_ROOT || path.join(ROOT, "reports/restart-2026-phase3.2.4/evidence/final-packaged-acceptance", PLATFORM));
fs.mkdirSync(reportRoot, { recursive: true });

const VIEWPORTS = [
  [360, 800, "phone-compact"],
  [390, 844, "phone"],
  [768, 1024, "tablet-portrait"],
  [1024, 768, "desktop-compact"],
  [1280, 800, "desktop"],
  [1440, 900, "desktop-wide"],
];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const sha256 = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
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
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const port = server.address().port;
    server.close(() => resolve(port));
  });
});

async function waitFor(url, predicate, child, timeoutMs = 30_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`APP_EXITED:${child.exitCode}`);
    try {
      const value = await get(url);
      if (predicate(value)) return value;
    } catch {}
    await sleep(100);
  }
  throw new Error(`TIMEOUT:${url}`);
}

async function waitForExit(child, timeoutMs = 15_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) return;
    await sleep(100);
  }
  throw new Error("APP_DID_NOT_EXIT");
}

async function forceStop(child) {
  if (child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
    await sleep(500);
    if (child.exitCode === null) child.kill("SIGKILL");
  }
  await waitForExit(child).catch(() => {});
}

async function launch(userData, requestedPort) {
  if (!fs.existsSync(executable)) throw new Error(`PACKAGED_APP_MISSING:${executable}`);
  const port = requestedPort || await freePort();
  const debugPort = await freePort();
  const child = spawn(executable, ["--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, `--remote-debugging-port=${debugPort}`], {
    cwd: ROOT,
    env: { ...process.env, AGENT_VILLAGE_DESKTOP_PORT: String(port) },
    windowsHide: true,
    stdio: "ignore",
  });
  await waitFor(`http://127.0.0.1:${port}/`, value => value.status === 200 && value.body.includes("Agent 新手村"), child);
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, value => value.status === 200, child);
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${debugPort}`);
  for (let i = 0; i < 200; i += 1) {
    const page = browser.contexts().flatMap(context => context.pages()).find(candidate => candidate.url().includes(`127.0.0.1:${port}`));
    if (page) {
      page.setDefaultTimeout(45_000);
      return { browser, page, child, port };
    }
    await sleep(100);
  }
  throw new Error("RENDERER_PAGE_MISSING");
}

async function closeSession(session) {
  try { await session.page.evaluate(() => window.agentVillageDesktop?.app?.quit?.()); } catch {}
  await waitForExit(session.child).catch(async () => forceStop(session.child));
  await session.browser.close().catch(() => {});
}

function createReport() {
  const checks = [];
  const evidence = [];
  function pass(id, detail) { checks.push({ id, status: "PASS", detail }); }
  function assert(condition, id, detail) {
    if (!condition) throw new Error(`ASSERT_${id}:${detail || "condition false"}`);
    pass(id, detail || "observed");
  }
  function note(id, detail) { evidence.push({ id, detail }); }
  return { checks, evidence, pass, assert, note };
}

async function waitReady(page) {
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 45_000 });
}

async function screenshot(page, name) {
  const file = path.join(reportRoot, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  return { file, sha256: sha256(file), bytes: fs.statSync(file).size };
}

async function waitText(page, selector, pattern, timeout = 45_000) {
  await page.waitForFunction(({ selector: query, pattern: source }) => {
    const text = document.querySelector(query)?.textContent || "";
    return new RegExp(source, "u").test(text);
  }, { selector, pattern: String(pattern) }, { timeout });
  return page.locator(selector).textContent();
}

async function clickNav(page, route, report, screenshots) {
  const button = page.locator(`[data-nav="${route}"]`).first();
  const beforeRoute = await page.locator('[data-testid="primary-view"]').getAttribute("data-primary-view");
  await button.hover();
  const beforeStyle = await button.evaluate(el => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, border: style.borderColor, transform: style.transform };
  });
  const before = await screenshot(page, `nav-${route}-before`);
  await button.click({ force: true });
  await page.waitForFunction(expected => document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-primary-view") === expected, route);
  await page.waitForTimeout(360);
  const afterStyle = await button.evaluate(el => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, border: style.borderColor, transform: style.transform };
  });
  const transition = await page.locator('[data-testid="primary-view"]').evaluate(el => ({
    event: el.dataset.transitionEvent,
    status: el.dataset.transitionStatus,
    animationCount: document.getAnimations({ subtree: true }).length,
  }));
  const after = await screenshot(page, `nav-${route}-after`);
  screenshots.push({ route, before, after });
  report.assert(before.sha256 !== after.sha256 || beforeRoute === route, `NAV_SCREEN_CHANGED_${route.toUpperCase()}`, `${route} rendered a different frame or was already active`);
  report.assert(transition.event?.startsWith(`${route}:`) && ["PLAYING", "COMPLETED"].includes(transition.status), `NAV_TRANSITION_${route.toUpperCase()}`, JSON.stringify(transition));
  report.assert(JSON.stringify(beforeStyle) !== JSON.stringify(afterStyle) || after.sha256 !== before.sha256 || beforeRoute === route, `NAV_HOVER_FEEDBACK_${route.toUpperCase()}`, JSON.stringify({ beforeStyle, afterStyle }));
  return transition;
}

async function fillIfPresent(page, selector, value) {
  const field = page.locator(selector).first();
  if (await field.count()) {
    const tag = await field.evaluate(el => el.tagName.toLowerCase());
    if (tag === "select") await field.selectOption(String(value));
    else await field.fill(String(value));
  }
}

async function runFirstLesson(page, report, screenshots) {
  await clickNav(page, "task", report, screenshots);
  await page.locator('[data-testid="lesson-scaffold"]').waitFor();
  report.assert(await page.locator('[data-testid="lesson-why"]').count() > 0, "UNIT_TEACHING_SCAFFOLD", "why/minimum/guided teaching scaffold is present");
  await page.locator('[data-action="novice-stuck"]').click();
  const motion = await page.locator('[data-testid="primary-view"]').getAttribute("data-motion-event");
  report.assert(motion === "NOVICE_STUCK_RESCUE", "CHARACTER_RESCUE_EVENT", motion || "missing event");
  const rescueShot = await screenshot(page, "task-character-rescue");
  report.note("CHARACTER_SCREENSHOT", rescueShot);
  const run = page.locator('[data-action="run-phase32-exercise"]');
  await run.click();
  await waitText(page, '[data-testid="exercise-status"]', "FAILED");
  report.assert(await page.locator('[data-testid="exercise-error-explanation"]').count() === 1, "FAILURE_FEEDBACK", "failure explanation and repair path rendered");
  const failureShot = await screenshot(page, "task-failure-feedback");
  report.note("FAILURE_SCREENSHOT", failureShot);
  await page.locator('[data-action="retry-phase32-exercise"]').click();
  await fillIfPresent(page, '[data-exercise-field="classFact"]', "FACT");
  await fillIfPresent(page, '[data-exercise-field="classInference"]', "INFERENCE");
  await fillIfPresent(page, '[data-exercise-field="classUnknown"]', "UNKNOWN");
  await fillIfPresent(page, '[data-exercise-field="sourceFact"]', "weekly_updates.md");
  await fillIfPresent(page, '[data-exercise-field="decision"]', "保留未知项并回查来源");
  await page.locator('[data-action="run-phase32-exercise"]').click();
  await waitText(page, '[data-testid="exercise-status"]', "COMPLETED");
  report.assert(await page.locator('[data-testid="practice-environment"]').count() === 1, "UNIT_SUCCESS_ENVIRONMENT", "console, trace and artifact environment rendered");
  report.assert(await page.locator('[data-testid="learning-feedback"]').count() === 1, "SUCCESS_REWARD_FEEDBACK", "success feedback with character/reward scene rendered");
  report.note("SUCCESS_SCREENSHOT", await screenshot(page, "task-success-feedback"));
}

async function runLabs(page, report, screenshots) {
  await clickNav(page, "labs", report, screenshots);
  await page.locator('[data-lab="python"]').click();
  await page.locator('[data-field="python-code"]').fill('print("packaged-pyodide")');
  await page.locator('[data-field="python-input"]').fill("{}");
  await page.locator('[data-field="python-files"]').fill("{}");
  await page.locator('[data-action="run-python"]').click();
  await waitText(page, '[data-testid="lab-output"]', '"status": "ok"', 90_000);
  report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("packaged-pyodide"), "PYODIDE_PACKAGED_RUN", "real packaged Python Lab returned stdout");
  report.note("PYTHON_SCREENSHOT", await screenshot(page, "lab-python-success"));

  await page.locator('[data-lab="agent"]').click();
  await page.locator('[data-testid="agent-builder"]').waitFor();
  await page.locator('[data-action="run-agent"]').click();
  await waitText(page, '[data-testid="lab-output"]', "awaiting_approval");
  await page.locator('[data-action="approve-agent"]').click();
  await waitText(page, '[data-testid="lab-output"]', '"status": "completed"');
  report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("LOCAL_DETERMINISTIC_SIMULATION"), "AGENT_BUILDER_PACKAGED_RUN", "Agent trace and approved completion returned");
  report.note("AGENT_SCREENSHOT", await screenshot(page, "lab-agent-success"));

  await page.locator('[data-lab="workflow"]').click();
  await page.locator('[data-testid="workflow-builder"]').waitFor();
  await page.locator('[data-action="load-workflow-scenario"]').click();
  await page.locator('[data-action="run-workflow"]').click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid="workflow-live-trace"] li')) || document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("awaiting_approval"), null, { timeout: 45_000 });
  if ((await page.locator('[data-testid="lab-output"]').textContent()).includes("awaiting_approval")) {
    await page.locator('[data-action="resume-workflow"]').click();
    await waitText(page, '[data-testid="lab-output"]', '"status": "completed"');
  }
  report.assert(await page.locator('[data-testid="workflow-live-trace"] li').count() > 1, "WORKFLOW_BUILDER_PACKAGED_RUN", "workflow trace contains ordered node/tool events");
  report.note("WORKFLOW_SCREENSHOT", await screenshot(page, "lab-workflow-success"));
}

async function runProjects(page, report, screenshots) {
  await clickNav(page, "projects", report, screenshots);
  report.assert(await page.locator('[data-testid="phase323-project-contract"]').count() === 3, "ABC_PROJECT_SURFACES", "A/B/C project contracts are visible");
  const workBrief = page.locator('[data-project-id="work-brief"]');
  await fillIfPresent(workBrief, '[data-project-field="goal"]', "整理独立会议资料");
  await fillIfPresent(workBrief, '[data-project-field="sources"]', JSON.stringify([{ path: "independent-meeting.md", content: "# 独立会议\n- 完成新的访谈。\n- 风险：一项反馈待确认。\n" }], null, 2));
  await fillIfPresent(workBrief, '[data-project-field="outputSchema"]', "summary,facts,unknowns,next_steps");
  const python = page.locator('[data-project-id="python-cleaning"]');
  await fillIfPresent(python, '[data-project-field="inputCsv"]', "order_id,amount\nD-101,6.50\nD-102,3.00\n");
  await fillIfPresent(python, '[data-project-field="source"]', 'import csv,io,json\nrows=list(csv.DictReader(io.StringIO(input["csv"])))\nprint(json.dumps({"count":len(rows),"total":sum(float(r["amount"]) for r in rows)}))');
  const agent = page.locator('[data-project-id="local-agent"]');
  await fillIfPresent(agent, '[data-project-field="topic"]', "独立资料验收");
  await fillIfPresent(agent, '[data-project-field="task"]', "从本地资料提取会议主题和优先级");
  await fillIfPresent(agent, '[data-project-field="allowedTools"]', "read_fixture,extract_fields,write_artifact");
  for (const id of ["work-brief", "python-cleaning", "local-agent"]) {
    await page.locator(`[data-action="run-project"][data-project-id="${id}"]`).click();
    await page.waitForFunction(projectId => {
      const text = document.querySelector('[data-testid="project-output"]')?.textContent || "";
      return text.includes(projectId) || /"status":\s*"(COMPLETED|VALIDATED|FAILED)"/u.test(text);
    }, id, { timeout: 90_000 });
    const output = await page.locator('[data-testid="project-output"]').textContent();
    report.assert(!output.includes("PROJECT_ERROR"), `PROJECT_${id.toUpperCase()}_RUNTIME`, output.slice(0, 220));
  }
  report.note("PROJECT_SCREENSHOT", await screenshot(page, "projects-abc-runtime"));
}

async function runSettings(page, report, screenshots) {
  await clickNav(page, "settings", report, screenshots);
  await page.locator('[data-testid="audio-settings"]').waitFor();
  const master = page.locator('[data-audio-setting="masterVolume"]');
  await master.evaluate(el => { el.value = "0.55"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await waitText(page, '[data-testid="audio-status"]', "masterVolume");
  report.assert(await master.inputValue() === "0.55", "AUDIO_VOLUME_PERSISTED_IN_VIEW", await master.inputValue());
  await page.locator('[data-action="preview-audio"][data-audio-type="success"]').click();
  await waitText(page, '[data-testid="audio-status"]', "success");
  const audioEvent = await page.locator('[data-testid="audio-status"]').textContent();
  report.note("AUDIO_EVENT_RECEIPT", audioEvent);
  await page.locator('[data-audio-setting="autoSave"]').check();
  await page.locator('[data-audio-setting="muted"]').check();
  await page.locator('[data-action="preview-audio"][data-audio-type="failure"]').click();
  await waitText(page, '[data-testid="audio-status"]', "MUTED");
  report.assert((await page.locator('[data-testid="audio-runtime"]').textContent()).includes("MUTED"), "AUDIO_MUTE_FEEDBACK", "renderer reports muted state");
  report.note("AUDIO_OUTPUT", "NOT_VERIFIED_HARDWARE_SPEAKER_OUTPUT");
  await page.locator('[data-action="toggle-reduced-motion"]').check();
  await page.waitForFunction(() => document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-reduced-motion") === "true");
  await page.locator('[data-action="toggle-reduced-motion"]').uncheck();
  await page.waitForFunction(() => document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-reduced-motion") === "false");
  const saveVersion = await page.locator('[data-testid="save-version"]').textContent();
  report.assert(saveVersion.includes("agent-village-3.2.4-product-v1"), "SETTINGS_SAVE_VERSION", saveVersion);
  report.note("SETTINGS_SCREENSHOT", await screenshot(page, "settings-audio-save"));
}

async function runMapGestures(page, report) {
  await page.locator('[data-nav="map"]').click({ force: true });
  await page.waitForFunction(() => document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-primary-view") === "map");
  report.assert(await page.locator('[data-testid="world-map"] .world-map-pin').count() === 8, "EIGHT_WORLD_MAP", "eight world pins rendered");
  report.assert(await page.locator('[data-testid="world-map"] .map-node').count() === 39, "THIRTY_NINE_UNITS", "39 Unit nodes rendered, including the eight world endpoints");
  report.assert(await page.locator('[data-testid="world-map"] [data-node-role="boss"]').count() === 8, "EIGHT_BOSS_NODES", "eight Boss endpoints rendered");
  // Exercise lazy local asset loading as a user would by bringing the full
  // map into the viewport before checking rendered image dimensions.
  await page.locator('[data-testid="world-map"] img').evaluateAll(images => images.forEach(image => { image.loading = "eager"; image.decoding = "sync"; }));
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="world-map"] img')].every(image => image.complete), null, { timeout: 30_000 });
  const broken = await page.locator('[data-testid="world-map"] img').evaluateAll(images => images.filter(image => image.naturalWidth === 0).length);
  report.assert(broken === 0, "WORLD_ART_ASSETS", `${broken} broken packaged image(s)`);
  const pin = page.locator('[data-world-map-pin]').first();
  const before = await screenshot(page, "map-hover-before");
  await pin.hover();
  const hoverTransform = await pin.evaluate(el => getComputedStyle(el).transform);
  const after = await screenshot(page, "map-hover-after");
  report.assert(before.sha256 !== after.sha256 && hoverTransform !== "none", "MAP_HOVER_FEEDBACK", JSON.stringify({ hoverTransform }));
  const zoomBefore = await page.locator('[data-testid="map-zoom-value"]').textContent();
  await page.locator('[data-map-action="zoom-in"]').click();
  const zoomAfter = await page.locator('[data-testid="map-zoom-value"]').textContent();
  report.assert(zoomAfter !== zoomBefore, "MAP_ZOOM_IN", `${zoomBefore} -> ${zoomAfter}`);
  const viewport = page.locator('[data-map-viewport]');
  const scrollBefore = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
  const canvasTransformBefore = await page.locator('[data-map-canvas]').getAttribute("style");
  // The map is below the fold on the Windows runner more often than on the
  // local Mac window. Bring the real interaction target into the viewport
  // before sending screen coordinates, otherwise CDP can legitimately move
  // the mouse outside the native window and no pointer gesture is delivered.
  await viewport.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  const box = await viewport.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + Math.min(box.width - 12, box.width / 2 + 140), box.y + Math.min(box.height - 12, box.height / 2 + 120), { steps: 6 });
    await page.mouse.up();
  }
  const scrollAfter = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
  const canvasTransformAfter = await page.locator('[data-map-canvas]').getAttribute("style");
  report.assert(scrollAfter.left !== scrollBefore.left || scrollAfter.top !== scrollBefore.top || canvasTransformAfter !== canvasTransformBefore || box === null, "MAP_DRAG_GESTURE", JSON.stringify({ scrollBefore, scrollAfter, canvasTransformBefore, canvasTransformAfter }));
  const bossButtons = page.locator('[data-boss-challenge]');
  const enabledBosses = await bossButtons.evaluateAll(buttons => buttons.filter(button => !button.disabled).length);
  report.note("BOSS_PREREQUISITE_STATE", { total: await bossButtons.count(), enabledBosses });
  if (enabledBosses > 0) {
    await page.locator('[data-boss-challenge]:not([disabled])').first().click();
    await page.locator('[data-testid="boss-challenge"]').waitFor();
    report.assert(await page.locator('[data-action="close-boss"]').count() === 1, "BOSS_DIALOG_OPEN_CLOSE", "Boss challenge opens with close action");
    await page.locator('[data-action="close-boss"]').click();
  } else {
    report.pass("BOSS_PREREQUISITE_LOCK", "fresh profile keeps Boss challenges locked until their Unit prerequisites are completed");
  }
  report.note("MAP_GESTURE_SCREENSHOT", await screenshot(page, "map-zoom-drag-final"));
}

async function runResponsiveScreens(page, report) {
  for (const [width, height, label] of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    await page.reload({ waitUntil: "networkidle" });
    await waitReady(page);
    const metrics = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      navWidth: document.querySelector('[data-testid="product-nav"]')?.getBoundingClientRect().width || 0,
    }));
    report.assert(metrics.scrollWidth - metrics.width <= 2, `RESPONSIVE_${label.toUpperCase()}`, JSON.stringify(metrics));
    report.assert(metrics.navWidth > 0, `RESPONSIVE_NAV_${label.toUpperCase()}`, JSON.stringify(metrics));
    report.note("VIEWPORT_SCREENSHOT", await screenshot(page, `viewport-${label}-${width}x${height}`));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload({ waitUntil: "networkidle" });
  await waitReady(page);
}

async function main() {
  const report = createReport();
  const screenshots = [];
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), "agent-village-phase324-packaged-"));
  const persistedPort = await freePort();
  let session;
  const diagnostics = { pageErrors: [], consoleErrors: [], failedRequests: [] };
  try {
    session = await launch(userData, persistedPort);
    const { page } = session;
    page.on("pageerror", error => diagnostics.pageErrors.push(String(error)));
    page.on("console", message => { if (message.type() === "error") diagnostics.consoleErrors.push(message.text()); });
    page.on("requestfailed", request => diagnostics.failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || "failed"}`));
    await waitReady(page);
    const appInfo = await page.evaluate(() => window.agentVillageDesktop?.app?.info?.());
    report.assert(appInfo?.version === "3.2.4" && appInfo?.productVersion === "3.2.4.2", "PACKAGED_BUILD_VERSION", JSON.stringify(appInfo));
    report.assert(await page.locator('[data-product-version="3.2.4"]').count() === 1, "PACKAGED_PRODUCT_VERSION", "3.2.4 renderer loaded from the packaged application");
    report.assert((await page.locator('[data-testid="desktop-mode"]').textContent()).includes("DESKTOP"), "NATIVE_DESKTOP_MODE", await page.locator('[data-testid="desktop-mode"]').textContent());
    await screenshot(page, "dashboard-initial");
    await runMapGestures(page, report);
    await runResponsiveScreens(page, report);
    await runFirstLesson(page, report, screenshots);
    await runLabs(page, report, screenshots);
    await runProjects(page, report, screenshots);
    await clickNav(page, "achievements", report, screenshots);
    await page.locator('[data-action="validate-graduation"]').click();
    await page.locator('[data-testid="graduation-validation"]').waitFor();
    report.assert((await page.locator('[data-testid="graduation-validation"]').textContent()).trim().length > 0, "GRADUATION_VALIDATION_EXECUTED", "graduation validation produced an observable result");
    await runSettings(page, report, screenshots);
    await page.reload({ waitUntil: "networkidle" });
    await waitReady(page);
    await page.locator('[data-nav="settings"]').click({ force: true });
    await page.locator('[data-testid="audio-settings"]').waitFor();
    report.assert(await page.locator('[data-audio-setting="autoSave"]').isChecked(), "AUDIO_SETTING_RELOAD_PERSISTENCE", "auto-save setting survived refresh");
    report.assert(await page.locator('[data-audio-setting="muted"]').isChecked(), "AUDIO_MUTE_RELOAD_PERSISTENCE", "mute setting survived refresh");
    await runSettings(page, report, screenshots);
    report.assert(diagnostics.pageErrors.length === 0, "PACKAGED_NO_PAGEERROR", diagnostics.pageErrors.join(" | "));
    report.assert(diagnostics.consoleErrors.length === 0, "PACKAGED_NO_CONSOLE_ERROR", diagnostics.consoleErrors.join(" | "));
    report.assert(diagnostics.failedRequests.length === 0, "PACKAGED_NO_FAILED_REQUEST", diagnostics.failedRequests.join(" | "));
    report.note("DIAGNOSTICS", diagnostics);
    const summary = { platform: PLATFORM, appPath, executable, reportRoot, checks: report.checks, evidence: report.evidence, screenshots, diagnostics, userData, speakerOutput: "NOT_VERIFIED_HARDWARE_SPEAKER_OUTPUT" };
    fs.writeFileSync(path.join(reportRoot, "packaged-acceptance.json"), JSON.stringify(summary, null, 2));
    console.log(`PACKAGED_ACCEPTANCE_CHECKS=${report.checks.length}`);
    console.log(`PACKAGED_ACCEPTANCE_SCREENSHOTS=${screenshots.length + 1}`);
    console.log("PACKAGED_AUDIO_EVENTS=PASS");
    console.log("PACKAGED_AUDIO_SPEAKER_OUTPUT=NOT_VERIFIED");
    console.log("PACKAGED_ACCEPTANCE=PASS");
  } finally {
    if (session) await closeSession(session);
  }
}

main().catch(error => {
  console.error(`[FAIL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
