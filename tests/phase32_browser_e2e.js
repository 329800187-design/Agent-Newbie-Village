const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const ROOT = path.resolve(process.env.PHASE322_ROOT || path.join(__dirname, ".."));
const PORT = 4175;
const MODE = process.env.PHASE322_BROWSER_MODE === "prebuilt" ? "prebuilt" : "dev";
const SERVER_RUNTIME = process.env.PHASE322_RUNTIME || (MODE === "prebuilt" ? "node" : "npx");
const REPORT_ROOT = process.env.PHASE322_REPORT_ROOT || "reports/restart-2026-phase3.2.2/evidence/browser";
const REPORT_PATH = path.isAbsolute(REPORT_ROOT) ? REPORT_ROOT : path.join(ROOT, REPORT_ROOT);

function waitForServer(url, timeoutMs = 15_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        if (Date.now() - started > timeoutMs) return reject(new Error(`server timeout: ${url}`));
        setTimeout(poll, 100);
      });
      request.on("error", () => Date.now() - started > timeoutMs ? reject(new Error(`server timeout: ${url}`)) : setTimeout(poll, 100));
    };
    poll();
  });
}

async function waitForText(page, selector, text, timeout = 30_000) {
  try {
    await page.waitForFunction(({ selector: query, text: expected }) => document.querySelector(query)?.textContent?.includes(expected), { selector, text }, { timeout });
  } catch (error) {
    console.error(`[WAIT_TIMEOUT] selector=${selector} expected=${text} actual=${await page.locator(selector).textContent().catch(() => "<missing>")}`);
    throw error;
  }
}

async function runAndExport(page, projectId) {
  const card = page.locator(`[data-project-id="${projectId}"]`);
  const challenge = projectId === "work-brief"
    ? { goal: "整理独立会议资料", sources: JSON.stringify([{ path: "independent-meeting.md", content: "# 独立会议\n- 完成新的访谈。\n- 风险：一项反馈待确认。\n" }], null, 2) }
    : projectId === "python-cleaning"
      ? { inputCsv: "order_id,amount\nD-101,6.50\nD-102,invalid\nD-101,7.00\n" }
      : { topic: "独立资料验收", task: "从本地资料提取会议主题和优先级" };
  for (const [name, value] of Object.entries(challenge)) await card.locator(`[data-project-challenge-field="${name}"]`).fill(String(value));
  await card.locator('[data-action="independent-project"]').click();
  await waitForText(page, '[data-testid="project-output"]', '"status": "INDEPENDENT_VERIFICATION"', 120_000);
  await waitForText(page, '[data-testid="project-output"]', '"status": "COMPLETED"', 120_000);
  const download = page.waitForEvent("download");
  await page.click(`[data-action="export-project"][data-project-id="${projectId}"]`);
  const file = await download;
  if (!file.suggestedFilename().includes(projectId)) throw new Error(`unexpected export filename: ${file.suggestedFilename()}`);
  const importDir = REPORT_PATH;
  fs.mkdirSync(importDir, { recursive: true });
  const importedPath = path.join(importDir, `${projectId}-roundtrip.json`);
  await file.saveAs(importedPath);
  await page.locator(`[data-action="import-project-file"][data-project-id="${projectId}"]`).setInputFiles(importedPath);
  await waitForText(page, '[data-testid="project-output"]', '"status": "REIMPORTED"');
}

async function main() {
  const report = new TestReport(`Phase 3.2.2 ${MODE} product browser E2E`);
  const server = MODE === "prebuilt"
    ? spawn(SERVER_RUNTIME, ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] })
    : spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  let context;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    context = await browser.newContext({ acceptDownloads: true });
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");

    report.assert(await page.locator('[data-app="agent-village-phase304"]').count() === 1, "根路径默认进入 Phase 3.0.4 产品");
    report.assert(await page.locator('[data-testid="world-map"] .world-card').count() === 8, "八个历史世界均可见");
    report.assert(await page.locator('[data-testid="world-map"] .map-node').count() === 39, "39 个 Unit 由 CourseManifest 生成");
    report.assert(await page.locator('[data-testid="map-overview"] .map-overview-stop').count() === 8 && await page.locator('[data-testid="world-map"] [data-node-role="boss"]').count() === 8, "地图总览、八条关卡路径和八个 Boss 终点可见");
    report.assert(await page.locator('[data-testid="product-nav"] [data-nav]').count() === 7, "地图/任务/词典/实验室/作品/成就/设置导航可见");
    report.assert(await page.locator('[data-testid="guide-panel"] [data-testid="character-peipei"]').count() === 1 && await page.locator('[data-testid="guide-panel"] [data-testid="character-xiaohei"]').count() === 1, "培培与小黑引导可见");
    report.assert(await page.locator('[data-view="map"]').isVisible() && !(await page.locator('[data-view="task"]').first().isVisible()), "默认只显示地图主视图");
    await page.click('[data-nav="task"]');
    await page.waitForFunction(() => document.querySelector('[data-primary-view]')?.getAttribute('data-primary-view') === 'task');
    report.assert(await page.locator('[data-testid="lesson-goal-card"]').isVisible() && await page.locator('[data-testid="lesson-operation"]').isVisible() && await page.locator('[data-testid="lesson-hints"]').isVisible(), "TASK 页面显示四步教学骨架");
    report.assert(!(await page.locator('[data-view="map"]').isVisible()), "切换任务后地图主视图隐藏");
    await page.click('[data-nav="map"]');
    for (const route of ["dictionary", "achievements", "settings", "map"]) {
      await page.click(`[data-nav="${route}"]`);
      await page.waitForFunction(expected => document.querySelector('[data-primary-view]')?.getAttribute('data-primary-view') === expected, route);
      const visibleRoutes = await page.locator('[data-view]:not([hidden])').evaluateAll(elements => [...new Set(elements.map(element => element.getAttribute("data-view")))].sort());
      report.assert(visibleRoutes.length === 1 && visibleRoutes[0] === route, `${route.toUpperCase()} 页面独立可见`);
    }
    await page.click('[data-nav="task"]');
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('[data-primary-view]')?.getAttribute('data-primary-view') === 'map');
    await page.goForward();
    await page.waitForFunction(() => document.querySelector('[data-primary-view]')?.getAttribute('data-primary-view') === 'task');
    report.assert(await page.locator('[data-primary-view="task"]').count() === 1, "浏览器后退/前进保持导航状态");

    await page.click('[data-action="run-phase32-exercise"]');
    await waitForText(page, '[data-testid="exercise-status"]', "FAILED");
    report.assert((await page.locator('[data-testid="trace-panel"]').textContent()).includes("CLASSIFICATION_FIELDS"), "首个 Unit 失败证据来自结构化 Validator");
    await page.click('[data-action="phase32-hint"]');
    report.assert((await page.locator('[data-testid="exercise-hint"]').textContent()).length > 0, "失败后显示渐进提示");
    await page.click('[data-action="retry-phase32-exercise"]');
    await page.locator('[data-exercise-field="classFact"]').selectOption("FACT");
    await page.locator('[data-exercise-field="classInference"]').selectOption("INFERENCE");
    await page.locator('[data-exercise-field="classUnknown"]').selectOption("UNKNOWN");
    await page.locator('[data-exercise-field="sourceFact"]').fill("weekly_updates.md");
    await page.locator('[data-exercise-field="decision"]').fill("保留未知项并回查来源");
    await page.click('[data-action="run-phase32-exercise"]');
    await waitForText(page, '[data-testid="exercise-status"]', "COMPLETED");
    report.assert((await page.locator('[data-testid="artifact-preview"]').textContent()).includes("accepted"), "修复后生成可观察 Unit artifact");
    const masteryValues = await page.locator('[data-testid="mastery-renderer-container"] [data-exercise-field]').evaluateAll(elements => elements.map(element => ({ type: element instanceof HTMLInputElement ? element.type : "field", value: element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement ? element.value : "", checked: element instanceof HTMLInputElement ? element.checked : false })));
    report.assert(masteryValues.every(item => item.checked === false && (item.type === "checkbox" || item.value === "")), "独立挑战表单为空白，没有预填训练答案");
    await page.locator('[data-field="mastery-json"]').fill(JSON.stringify({ challengeId: "phase32-mastery-m0_ai_boundary", context: "把事实/推断/未知分类迁移到客户周报", input: { classifications: { fact: "FACT", inference: "INFERENCE", unknown: "UNKNOWN" }, sources: { fact: "customer_weekly.md", inference: "meeting_summary.md", unknown: "follow_up.md" }, decision: "保留未知项并回查来源" } }));
    await page.click('[data-action="submit-mastery"]');
    await waitForText(page, '[data-testid="mastery-status"]', "MASTERED");
    report.assert((await page.locator('[data-testid="unit-status"]').textContent()).includes("MASTERED"), "独立迁移挑战单独产生 MASTERED 状态");

    await page.click('[data-nav="labs"]');
    await page.click('[data-lab="python"]');
    await page.locator('[data-field="python-code"]').fill('from pathlib import Path\nPath("/workspace/result.txt").write_text("ok")\nprint(Path("/workspace/result.txt").read_text())');
    await page.locator('[data-field="python-input"]').fill("{}");
    await page.locator('[data-field="python-files"]').fill('{"/workspace/input.txt":"seed"}');
    await page.click('[data-action="run-python"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "ok"', 45_000);
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes('result.txt'), "Python Lab 通过真实虚拟文件读写产生结果");
    await page.locator('[data-field="python-code"]').fill('import js\nprint("should not run")');
    await page.click('[data-action="run-python"]');
    await waitForText(page, '[data-testid="lab-output"]', "JAVASCRIPT_BRIDGE_DISABLED", 45_000);
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes('JAVASCRIPT_BRIDGE_DISABLED'), "Python Lab 拒绝 JS Bridge 逃逸入口");

    await page.click('[data-lab="agent"]');
    await page.locator('[data-field="agent-tools"]').fill("read_fixture,extract_fields,write_artifact");
    await page.click('[data-action="run-agent"]');
    await waitForText(page, '[data-testid="lab-output"]', "awaiting_approval");
    await page.click('[data-action="approve-agent"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "completed"');
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("LOCAL_DETERMINISTIC_SIMULATION"), "Agent Builder 显示本地确定性模拟和审批恢复");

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
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes('"status": "VALID"'), "Workflow 编辑图结构校验可见");
    await page.click('[data-action="run-workflow"]');
    await waitForText(page, '[data-testid="lab-output"]', "awaiting_approval");
    await page.click('[data-action="resume-workflow"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "completed"');
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("tool_result"), "Workflow 从持久化审批检查点恢复并保留 trace");

    await page.click('[data-lab="skill"]');
    await page.click('[data-action="validate-skill"]');
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes('"valid": true'), "Skill Validator 通过结构化 SKILL.md");
    await page.click('[data-action="run-skill"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "completed"');
    await page.click('[data-lab="mcp"]');
    await page.click('[data-action="run-mcp"]');
    await waitForText(page, '[data-testid="lab-output"]', "IN_MEMORY_MCP");
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("list_tools"), "MCP Lab 保留 SDK 协议 trace");
    await page.click('[data-lab="context"]');
    await page.click('[data-action="build-context"]');
    await waitForText(page, '[data-testid="lab-output"]', "contentHash");
    await page.click('[data-lab="memory"]');
    await page.click('[data-action="write-memory"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "SAVED"');
    await page.click('[data-action="read-memory"]');
    await waitForText(page, '[data-testid="lab-output"]', '"confirmed": false');
    await page.click('[data-lab="harness"]');
    await page.click('[data-action="run-harness"]');
    await waitForText(page, '[data-testid="lab-output"]', "interrupted");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert(await page.locator('[data-primary-view="labs"]').count() === 1 && await page.locator('[data-view="labs"]').isVisible(), "刷新后恢复 LABS 页面");
    await page.click('[data-lab="harness"]');
    await page.click('[data-action="resume-harness"]');
    await waitForText(page, '[data-testid="lab-output"]', '"status": "completed"');
    await page.click('[data-lab="evals"]');
    await page.click('[data-action="run-eval"]');
    await waitForText(page, '[data-testid="lab-output"]', "checks");
    report.assert((await page.locator('[data-testid="lab-output"]').textContent()).includes("jsonSchema"), "Evals Lab 展示逐项 JSON Schema 评价");

    await page.click('[data-nav="projects"]');
    const workBrief = page.locator('[data-project-id="work-brief"]');
    await workBrief.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "FAILED"');
    await workBrief.locator('[data-project-field="goal"]').fill("整理工作资料并生成结构化简报");
    await workBrief.locator('[data-project-field="outputSchema"]').fill("summary,facts,unknowns,next_steps");
    await workBrief.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "VALIDATED"', 45_000);
    await runAndExport(page, "work-brief");

    const pythonProject = page.locator('[data-project-id="python-cleaning"]');
    await pythonProject.locator('[data-project-field="source"]').fill('print("broken")');
    await pythonProject.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "FAILED"', 45_000);
    const validPython = 'import csv, io, json\nrows=list(csv.DictReader(io.StringIO(input["csv"])))\nseen=set()\ncleaned=[]\nwarnings=[]\nfor row_number,row in enumerate(rows,start=2):\n    order_id=row["order_id"].strip()\n    amount_text=row["amount"].strip()\n    if not order_id:\n        warnings.append({"row":row_number,"code":"ORDER_ID_MISSING"})\n        continue\n    if order_id in seen:\n        warnings.append({"row":row_number,"code":"DUPLICATE_ORDER_ID","order_id":order_id})\n        continue\n    try:\n        amount=float(amount_text)\n    except ValueError:\n        warnings.append({"row":row_number,"code":"AMOUNT_INVALID","value":amount_text})\n        continue\n    seen.add(order_id)\n    cleaned.append({"order_id":order_id,"amount":amount})\nsummary={"count":len(cleaned),"total":round(sum(item["amount"] for item in cleaned),2),"warning_count":len(warnings)}\nprint(json.dumps({"cleaned":cleaned,"summary":summary,"warnings":warnings}, separators=(",",":"), sort_keys=True))';
    await pythonProject.locator('[data-project-field="source"]').fill(validPython);
    await pythonProject.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "VALIDATED"', 45_000);
    await runAndExport(page, "python-cleaning");

    const localAgent = page.locator('[data-project-id="local-agent"]');
    await localAgent.locator('[data-project-field="topic"]').fill("本地资料验收");
    await localAgent.locator('[data-project-field="allowedTools"]').fill("read_fixture,extract_fields");
    await localAgent.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "FAILED"');
    await localAgent.locator('[data-project-field="allowedTools"]').fill("read_fixture,extract_fields,write_artifact");
    await localAgent.locator('[data-action="run-project"]').click();
    await waitForText(page, '[data-testid="project-output"]', '"status": "VALIDATED"');
    await runAndExport(page, "local-agent");
    report.assert((await page.locator('[data-testid="project-output"]').textContent()).includes("REIMPORTED"), "三个项目均支持导出后重新导入");

    await page.click('[data-nav="settings"]');
    const backupDownload = page.waitForEvent("download");
    await page.click('[data-action="export-backup"]');
    const backupFile = await backupDownload;
    const backupPath = path.join(REPORT_PATH, "learning-backup.json");
    await backupFile.saveAs(backupPath);
    await page.locator('[data-action="import-backup-file"]').setInputFiles(backupPath);
    await waitForText(page, '[data-testid="backup-status"]', "BACKUP_LOADED");
    await page.click('[data-action="verify-backup"]');
    await waitForText(page, '[data-testid="backup-status"]', "BACKUP_VERIFIED");
    page.once("dialog", dialog => dialog.accept());
    await page.click('[data-action="restore-backup"]');
    await waitForText(page, '[data-testid="backup-status"]', "RESTORED_AND_VERIFIED");
    report.assert((await page.locator('[data-testid="backup-status"]').textContent()).includes("RESTORED_AND_VERIFIED"), "产品学习存档支持导出、验证、确认恢复和 Read Back");

    fs.mkdirSync(REPORT_PATH, { recursive: true });
    await page.screenshot({ path: path.join(REPORT_PATH, `phase32.2-${MODE}-final.png`), fullPage: true });
    report.assert(diagnostics.pageErrors?.length === 0, `无 pageerror (${diagnostics.pageErrors?.join(" | ") || ""})`);
    report.assert(diagnostics.consoleErrors?.length === 0, `无 console error (${diagnostics.consoleErrors?.join(" | ") || ""})`);
    report.assert(diagnostics.failedRequests?.length === 0, `无资源请求失败 (${diagnostics.failedRequests?.join(" | ") || ""})`);
    await context.close();
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
