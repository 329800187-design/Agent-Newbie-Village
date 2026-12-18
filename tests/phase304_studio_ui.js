// Final-package browser regression for the two higher-level workbench surfaces.
// It uses visible controls and the local runtime; it is not a human UAT claim.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4185;
const EVIDENCE_DIR = process.env.PHASE304_STUDIO_EVIDENCE_DIR ? path.resolve(process.env.PHASE304_STUDIO_EVIDENCE_DIR) : undefined;

function waitForServer(timeoutMs = 20_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(`http://127.0.0.1:${PORT}/`, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error("STUDIO_SERVER_TIMEOUT"));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error("STUDIO_SERVER_TIMEOUT")) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function waitForOutput(page, expected, timeout = 30_000) {
  await page.waitForFunction(value => (document.querySelector('[data-testid="lab-output"]')?.textContent || "").includes(value), expected, { timeout });
  return page.locator('[data-testid="lab-output"]').textContent();
}

async function main() {
  const report = new TestReport("Phase 3.0.4 Agent and Workflow Studio UI");
  let agentStudioPassed = false;
  let workflowStudioPassed = false;
  const server = spawn(process.execPath, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  try {
    await waitForServer();
    browser = await launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    await page.locator('[data-nav="labs"]').click();

    await page.locator('[data-lab="agent"]').click();
    await page.locator('[data-field="agent-tools"]').fill("read_fixture,extract_fields,write_artifact");
    await page.locator('[data-action="run-agent"]').click();
    const awaitingApproval = await waitForOutput(page, "awaiting_approval");
    report.assert(awaitingApproval.includes("LOCAL_DETERMINISTIC_SIMULATION"), "Agent Studio shows the explicit offline boundary before approval");
    if (EVIDENCE_DIR) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE_DIR, "Agent Studio-待审批.png"), fullPage: true });
    }
    await page.locator('[data-action="approve-agent"]').click();
    const agentCompleted = await waitForOutput(page, '"status": "completed"');
    console.log(`AGENT_OUTPUT_SNIPPET=${JSON.stringify(agentCompleted.slice(-900))}`);
    agentStudioPassed = agentCompleted.includes('"trace"') && agentCompleted.includes('"artifacts"') && agentCompleted.includes('"status": "completed"');
    report.assert(agentStudioPassed, "Agent Studio records approval, tool trace and artifact evidence");
    if (EVIDENCE_DIR) await page.screenshot({ path: path.join(EVIDENCE_DIR, "Agent Studio-已完成.png"), fullPage: true });

    await page.locator('[data-lab="workflow"]').click();
    const approvalGraph = { start: "start", nodes: [
      { id: "start", type: "start", next: "approval" },
      { id: "approval", type: "approval", toolId: "write_artifact", next: "write" },
      { id: "write", type: "tool", toolId: "write_artifact", args: { name: "workflow-output", value: { $ref: "value" } }, next: "out" },
      { id: "out", type: "output" },
    ] };
    await page.locator('[data-testid="lab-panel"] details').filter({ hasText: "高级 Graph JSON" }).click();
    await page.locator('[data-field="workflow-json"]').fill(JSON.stringify(approvalGraph, null, 2));
    await page.locator('[data-action="validate-workflow"]').click();
    const validGraph = await waitForOutput(page, '"status": "VALID"');
    report.assert(validGraph.includes("graph"), "Workflow Studio validates the edited graph before execution");
    await page.locator('[data-action="run-workflow"]').click();
    await waitForOutput(page, "awaiting_approval");
    await page.locator('[data-action="resume-workflow"]').click();
    const workflowCompleted = await waitForOutput(page, '"status": "completed"');
    console.log(`WORKFLOW_OUTPUT_SNIPPET=${JSON.stringify(workflowCompleted.slice(-900))}`);
    workflowStudioPassed = workflowCompleted.includes("tool_result") && workflowCompleted.includes('"artifacts"') && workflowCompleted.includes('"status": "completed"');
    report.assert(workflowStudioPassed, "Workflow Studio resumes a checkpoint and preserves trace evidence");
    if (EVIDENCE_DIR) await page.screenshot({ path: path.join(EVIDENCE_DIR, "Workflow Studio-已恢复.png"), fullPage: true });

    report.assert(diagnostics.pageErrors.length === 0 && diagnostics.consoleErrors.length === 0 && diagnostics.failedRequests.length === 0, "Agent and Workflow Studio have no browser errors or failed resources");
    console.log(`AGENT_STUDIO=${agentStudioPassed ? "PASS" : "FAIL"}`);
    console.log(`WORKFLOW_STUDIO=${workflowStudioPassed ? "PASS" : "FAIL"}`);
    console.log("REAL_USER_UAT=NOT_RUN");
    await context.close();
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
