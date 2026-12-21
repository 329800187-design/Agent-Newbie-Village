// 3.2.2/3.2.3 deep UI regression: exact supported viewports plus real local Agent and
// Workflow runs. This is automated evidence, not a substitute for a beginner UAT.
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4195;
const VIEWPORTS = [
  [360, 800, "phone-compact"],
  [390, 844, "phone"],
  [768, 1024, "tablet-portrait"],
  [1024, 768, "desktop-compact"],
  [1280, 800, "desktop"],
  [1440, 900, "desktop-wide"],
];

function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const req = http.get(`http://127.0.0.1:${PORT}/`, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("PHASE322_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      req.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("PHASE322_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function main() {
  const report = new TestReport("Agent 新手村 3.2.3 compatibility deep UI and local runtime");
  const server = spawn(process.execPath, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer();
    browser = await launch();
    for (const [width, height, label] of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: label.includes("phone") || label === "tablet-portrait" });
      const page = await context.newPage();
      page.setDefaultTimeout(30000);
      const diagnostics = {};
      attachCollectors(page, diagnostics);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      const shell = await page.evaluate(() => ({
        product: document.querySelector('[data-testid="primary-view"]')?.getAttribute("data-product-version"),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }));
      report.assert(["3.2.2", "3.2.3", "3.2.4"].includes(shell.product), `${label} renders product 3.2.x`);
      report.assert(shell.overflow <= 2, `${label} has no horizontal overflow (${shell.overflow})`);
      await page.locator('[data-nav="task"]').click();
      await page.locator('[data-testid="phase322-action-card"]').waitFor();
      report.assert((await page.locator('[data-testid="phase322-first-action"]').textContent()).length > 20, `${label} shows an actionable novice card`);
      await page.locator('[data-testid="phase323-lesson-body"]').waitFor();
      report.assert(await page.locator('[data-testid="phase323-action-steps"]').count() === 1, `${label} exposes executable 3.2.3 lesson steps`);
      report.assert(await page.locator('[data-testid="phase323-support-ladder"]').count() === 1, `${label} exposes a failure-to-repair ladder`);
      const touchTarget = await page.locator('[data-action="novice-stuck"]').evaluate(el => { const r = el.getBoundingClientRect(); return { width: r.width, height: r.height }; });
      report.assert(touchTarget.width >= 36 && touchTarget.height >= 32, `${label} keeps a usable rescue target`);
      report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, `${label} has no browser diagnostics`);
      await context.close();
    }

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    await page.locator('[data-nav="labs"]').click();
    await page.locator('[data-lab="agent"]').click();
    await page.locator('[data-testid="agent-builder"]').waitFor();
    report.assert(await page.locator('[data-testid="agent-scenario-picker"] option').count() === 3, "Agent Builder exposes three local work scenarios");
    await page.locator('[data-action="run-agent"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("LOCAL_DETERMINISTIC_SIMULATION"));
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("configHash"), "Agent run records a configuration hash and trace");
    await page.locator('[data-field="agent-goal"]').fill("只读取本地资料并生成待核对摘要");
    await page.locator('[data-action="run-agent"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("只读取本地资料并生成待核对摘要"));
    // The product intentionally animates the whole shell on navigation. Force the
    // DOM click so the regression checks the real event handler rather than
    // Playwright's "stable bounding box" heuristic during that transition.
    await page.locator('[data-nav="map"]').click({ force: true });
    await page.locator('[data-nav="labs"]').click({ force: true });
    await page.locator('[data-lab="agent"]').click();
    report.assert(await page.locator('[data-field="agent-goal"]').inputValue() === "只读取本地资料并生成待核对摘要", "Agent configuration survives navigation through local storage");
    await page.locator('[data-testid="agent-scenario-picker"]').selectOption("data-processor");
    await page.locator('[data-action="run-agent"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"scenarioId": "data-processor"'));
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("data-processor.json"), "Data Agent produces its named artifact evidence");
    await page.locator('[data-testid="agent-scenario-picker"]').selectOption("brief-researcher");
    await page.locator('[data-action="run-agent"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"scenarioId": "brief-researcher"'));
    await page.locator('[data-lab="workflow"]').click();
    await page.locator('[data-testid="workflow-builder"]').waitFor();
    report.assert(await page.locator('[data-testid="workflow-scenario-picker"] option').count() === 3, "Workflow Builder exposes three local work scenarios");
    await page.locator('[data-testid="workflow-scenario-picker"]').selectOption("data-check");
    await page.locator('[data-action="load-workflow-scenario"]').click();
    await page.locator('[data-action="run-workflow"]').click();
    await page.locator('[data-testid="workflow-live-trace"] li').first().waitFor();
    report.assert(await page.locator('[data-testid="workflow-live-trace"] li').count() > 1, "Workflow exposes ordered node/tool data transfer trace");
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("status"), "Workflow keeps executable result output");
    const workflowBefore = await page.locator('[data-testid="lab-output"]').textContent();
    const workflowEditor = page.locator('[data-field="workflow-json"]');
    const editedGraph = (await workflowEditor.inputValue()).replace(/"values":\s*\[\s*2,\s*3\s*\]/u, '"values": [10, 20]');
    await page.locator('details').filter({ hasText: "高级 Graph JSON" }).locator("summary").click();
    await workflowEditor.fill(editedGraph);
    report.assert((await workflowEditor.inputValue()).includes("10"), "Workflow editor accepts changed node input");
    await page.locator('[data-action="run-workflow"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"result":') && document.querySelector('[data-testid="lab-output"]')?.textContent?.includes("30"));
    const workflowAfter = await page.locator('[data-testid="lab-output"]').textContent();
    report.assert(workflowAfter !== workflowBefore && workflowAfter.includes("30"), "Workflow output changes after editing the calculate input");
    await page.locator('[data-testid="workflow-scenario-picker"]').selectOption("brief-search");
    await page.locator('[data-action="load-workflow-scenario"]').click();
    await page.locator('[data-action="run-workflow"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="lab-output"]')?.textContent?.includes('"scenarioId": "brief-search"'));
    await page.locator('[data-nav="projects"]').click({ force: true });
    await page.locator('[data-testid="project-list"]').waitFor();
    report.assert(await page.locator('[data-testid="phase323-project-contract"]').count() === 3, "Projects expose three executable input/output contracts");
    await context.close();
    console.log("PHASE323_DEEP_UI=PASS");
    console.log("REAL_USER_UAT=NOT_RUN");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
