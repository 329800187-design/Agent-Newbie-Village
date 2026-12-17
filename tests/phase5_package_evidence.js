const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors } = require("./_pw.js");

const PACKAGE_ROOT = path.resolve(process.env.PHASE5_PACKAGE_ROOT || "/Users/mac/Desktop/Agent新手村-Phase5.0-候选版/Agent新手村-Mac-ARM64");
const RUNTIME = process.env.PHASE5_PACKAGE_RUNTIME || path.join(PACKAGE_ROOT, "runtime", "node");
const EVIDENCE_ROOT = path.resolve(process.env.PHASE5_EVIDENCE_ROOT || path.join(PACKAGE_ROOT, "EVIDENCE"));
const PORT = Number(process.env.PHASE5_EVIDENCE_PORT || 4187);
const ORIGIN = `http://127.0.0.1:${PORT}`;

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("PHASE5_EVIDENCE_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("PHASE5_EVIDENCE_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function waitReady(page) {
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 30_000 });
}

async function waitStep(page, step) {
  await page.waitForFunction(expected => document.querySelector('[data-testid="onboarding-panel"]')?.getAttribute("data-onboarding-step") === expected, step, { timeout: 30_000 });
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(EVIDENCE_ROOT, `${name}.png`), fullPage: true });
}

async function fresh(page) {
  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => new Promise(resolve => {
    const request = indexedDB.deleteDatabase("agent-village-phase3-prototype");
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  }));
  await page.reload({ waitUntil: "networkidle" });
  await waitReady(page);
}

async function selectUnit(page, unitId) {
  await page.click('[data-nav="map"]');
  const button = page.locator(`[data-unit-id="${unitId}"]`);
  await button.evaluate(element => {
    // Evidence capture may show a later lesson without pretending that the
    // learner completed its prerequisites. The application renderer and
    // validator remain the real ones; this only opens the existing route node.
    element.removeAttribute("disabled");
    element.click();
  });
  await page.waitForFunction(expected => document.querySelector(`[data-testid="exercise-renderer"][data-exercise-type]`) && document.querySelector('[data-testid="current-lesson"]')?.textContent, unitId, { timeout: 30_000 });
}

async function runFirstLaunch(page) {
  await shot(page, "01-desktop-first-launch");
  await page.click('[data-action="onboarding-next"]');
  await waitStep(page, "LEARNER_GOAL");
  await page.locator('[data-field="onboarding-goal"]').selectOption("work-brief");
  await page.click('[data-action="onboarding-goal"]');
  await waitStep(page, "LEARNING_PATH_INTRODUCTION");
  await page.click('[data-action="onboarding-next"]');
  await waitStep(page, "FIRST_LESSON");
  await page.click('[data-action="onboarding-open-task"]');
  await waitStep(page, "FIRST_EXERCISE");
  await shot(page, "02-w1-first-lesson");
  await page.click('[data-action="onboarding-open-exercise"]');
  await waitStep(page, "FIRST_EXECUTION");
  await shot(page, "03-w1-first-exercise");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("FAILED"), null, { timeout: 30_000 });
  await page.click('[data-action="phase32-hint"]');
  await shot(page, "04-w1-error-repair");
  await page.click('[data-action="retry-phase32-exercise"]');
  await page.locator('[data-exercise-field="classFact"]').selectOption("FACT");
  await page.locator('[data-exercise-field="classInference"]').selectOption("INFERENCE");
  await page.locator('[data-exercise-field="classUnknown"]').selectOption("UNKNOWN");
  await page.locator('[data-exercise-field="sourceFact"]').fill("weekly_updates.md");
  await page.locator('[data-exercise-field="decision"]').fill("保留未知项并回查来源");
  await page.click('[data-action="run-phase32-exercise"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("COMPLETED"), null, { timeout: 30_000 });
  await shot(page, "05-w1-completed-artifact");
  await page.click('[data-action="onboarding-next"]');
  await waitStep(page, "FIRST_SAVE");
  await shot(page, "06-first-save");
}

async function captureCodeAndDebug(page) {
  await selectUnit(page, "m3_python_basics");
  await page.locator('[data-exercise-field="code"]').fill("amount = 12\nlabel = 'order'");
  await page.locator('[data-exercise-field="variableTypes"]').fill("amount:number,label:string");
  await page.locator('[data-exercise-field="changedLine"]').fill("1");
  await shot(page, "07-w3-code-operation");

  await selectUnit(page, "m3_debug");
  await page.locator('[data-exercise-field="failureLine"]').fill("2");
  await page.locator('[data-exercise-field="failureCode"]').fill("NameError");
  await page.locator('[data-exercise-field="repairLine"]').fill("2");
  await page.locator('[data-exercise-field="repairCode"]').fill("total = 5");
  await page.locator('[data-exercise-field="rerunStatus"]').selectOption("completed");
  await page.locator('[data-exercise-field="minimalChange"]').check();
  await shot(page, "09-w4-debug-repair");
}

async function captureProjects(page) {
  await page.click('[data-nav="projects"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="project-list"]'));
  await shot(page, "10-projects-overview");

  const workBrief = page.locator('[data-project-id="work-brief"]');
  await workBrief.locator('[data-project-field="goal"]').fill("整理工作资料并生成结构化简报");
  await workBrief.locator('[data-project-field="outputSchema"]').fill("summary,facts,unknowns,next_steps");
  await workBrief.locator('[data-action="run-project"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="project-output"]')?.textContent?.includes('"status": "VALIDATED"'), null, { timeout: 45_000 });
  await shot(page, "11-project-a-work-brief");

  const pythonProject = page.locator('[data-project-id="python-cleaning"]');
  const python = 'import csv, io, json\nrows=list(csv.DictReader(io.StringIO(input["csv"])))\nseen=set()\ncleaned=[]\nwarnings=[]\nfor row_number,row in enumerate(rows,start=2):\n    order_id=row["order_id"].strip()\n    amount_text=row["amount"].strip()\n    if not order_id:\n        warnings.append({"row":row_number,"code":"ORDER_ID_MISSING"})\n        continue\n    if order_id in seen:\n        warnings.append({"row":row_number,"code":"DUPLICATE_ORDER_ID","order_id":order_id})\n        continue\n    try:\n        amount=float(amount_text)\n    except ValueError:\n        warnings.append({"row":row_number,"code":"AMOUNT_INVALID","value":amount_text})\n        continue\n    seen.add(order_id)\n    cleaned.append({"order_id":order_id,"amount":amount})\nsummary={"count":len(cleaned),"total":round(sum(item["amount"] for item in cleaned),2),"warning_count":len(warnings)}\nprint(json.dumps({"cleaned":cleaned,"summary":summary,"warnings":warnings}, separators=(",",":"), sort_keys=True))';
  await pythonProject.locator('[data-project-field="source"]').fill(python);
  await pythonProject.locator('[data-action="run-project"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="project-output"]')?.textContent?.includes('"status": "VALIDATED"'), null, { timeout: 45_000 });
  await shot(page, "12-w5-python-cleaning");

  const localAgent = page.locator('[data-project-id="local-agent"]');
  await localAgent.locator('[data-project-field="topic"]').fill("本地资料验收");
  await localAgent.locator('[data-project-field="allowedTools"]').fill("read_fixture,extract_fields,write_artifact");
  await localAgent.locator('[data-action="run-project"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="project-output"]')?.textContent?.includes('"status": "VALIDATED"'), null, { timeout: 45_000 });
  await shot(page, "13-project-c-local-agent");
}

async function captureAgentAndWorkflow(page) {
  await page.click('[data-nav="labs"]');
  await page.click('[data-lab="agent"]');
  await page.locator('[data-field="agent-tools"]').fill("read_fixture,extract_fields,write_artifact");
  await page.click('[data-action="run-agent"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("awaiting_approval"), null, { timeout: 30_000 });
  await shot(page, "14-w7-agent-approval");
  await page.click('[data-action="approve-agent"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"status": "completed"'), null, { timeout: 30_000 });
  await shot(page, "15-w7-agent-completed");

  await page.click('[data-lab="workflow"]');
  const approvalGraph = { start: "start", nodes: [
    { id: "start", type: "start", next: "approval" },
    { id: "approval", type: "approval", toolId: "write_artifact", next: "write" },
    { id: "write", type: "tool", toolId: "write_artifact", args: { name: "workflow-output", value: { $ref: "value" } }, next: "out" },
    { id: "out", type: "output" },
  ] };
  await page.locator('[data-testid="lab-panel"] details').filter({ hasText: "高级 Graph JSON" }).click();
  await page.locator('[data-field="workflow-json"]').fill(JSON.stringify(approvalGraph, null, 2));
  await page.click('[data-action="validate-workflow"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"status": "VALID"'), null, { timeout: 30_000 });
  await shot(page, "16-w8-workflow-validated");
  await page.click('[data-action="run-workflow"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("awaiting_approval"), null, { timeout: 30_000 });
  await page.click('[data-action="resume-workflow"]');
  await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"status": "completed"'), null, { timeout: 30_000 });
  await shot(page, "17-w8-workflow-completed");
}

async function main() {
  fs.mkdirSync(EVIDENCE_ROOT, { recursive: true });
  const server = spawn(RUNTIME, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: PACKAGE_ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  let context;
  try {
    await waitForServer(`${ORIGIN}/`);
    browser = await launch();
    context = await browser.newContext();
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await fresh(page);
    await runFirstLaunch(page);
    await captureCodeAndDebug(page);
    await captureProjects(page);
    await captureAgentAndWorkflow(page);

    await page.click('[data-nav="achievements"]');
    await shot(page, "18-graduation-path");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-nav="map"]');
    await shot(page, "19-mobile-map");
    await page.click('[data-nav="task"]');
    await shot(page, "20-mobile-learning-path");
    if (diagnostics.pageErrors.length || diagnostics.consoleErrors.length || diagnostics.failedRequests.length) throw new Error(`EVIDENCE_BROWSER_DIAGNOSTICS:${JSON.stringify(diagnostics)}`);
    fs.writeFileSync(path.join(EVIDENCE_ROOT, "browser-diagnostics.json"), `${JSON.stringify({ diagnostics, packageRoot: PACKAGE_ROOT, mode: "FINAL_PACKAGE_PREBUILT", note: "Later Unit screenshots use the existing renderer through a test-only route-node unlock for visual evidence; they do not claim prerequisite completion." }, null, 2)}\n`, "utf8");
    console.log(`PHASE5_EVIDENCE_SCREENSHOTS=${fs.readdirSync(EVIDENCE_ROOT).filter(name => name.endsWith(".png")).length}`);
    console.log(`PHASE5_EVIDENCE_ROOT=${EVIDENCE_ROOT}`);
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
