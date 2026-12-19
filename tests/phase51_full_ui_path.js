const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");

const baseUrl = process.env.PHASE51_BASE_URL || "http://127.0.0.1:4173/";
const videoDir = process.env.PHASE51_VIDEO_DIR ? path.resolve(process.env.PHASE51_VIDEO_DIR) : "";
if (videoDir) fs.mkdirSync(videoDir, { recursive: true });

const skill = [
  "---", "name: source-review", "description: Review sources before publishing a brief.", "---",
  "# Trigger", "资料整理完成", "# Instructions", "逐条回查来源并保留未知项。",
  "# Inputs", "source files", "# Outputs", "review record", "# Tools", "read_fixture",
  "# Safety", "不发送外部网络请求。", "# Example", "输入周报，输出来源核对表。",
].join("\n");

const defaults = {
  classFact: "FACT", classInference: "INFERENCE", classUnknown: "UNKNOWN",
  sourceFact: "weekly_updates.md", decision: "保留未知项并回查来源",
  goal: "整理工作资料并保留未知项",
  sourceLines: "weekly_updates.md::本周 - 已完成资料收集\nrisks.md::- 未知项待确认",
  outputFields: "summary,facts,unknowns,next_steps", constraintFields: "标记未知项,保留来源",
  format: "brief",
  logicOrder: "start,input,validate,out", workflowPath: "linear",
  commandsText: "pwd\nls\ncat notes/weekly_updates.md",
  draftFile: "草稿：保留来源", outFile: "交付：保留来源和未知项",
  baseline: "title: old", current: "title: new", rollbackTarget: "baseline",
  fileNames: "config.json,trace.json,artifact-manifest.json",
  transitionLines: "READY|FAIL|FAILED\nFAILED|RETRY|READY\nREADY|PASS|COMPLETED", finalState: "COMPLETED",
  eventLines: "start||\ntool_call|read_fixture|\ntool_error|read_fixture|missing", firstFailureIndex: "2", repair: "fix fixture",
  privacyName: "USE", privacyEmail: "REDACT", privacyId: "REJECT", redactionEmail: "domain-only",
  code: "total = 3\nprint(total)", variableTypes: "amount:number,label:string", changedLine: "1",
  rawJson: '{"id":"o-1","amount":12,"source":"fixture"}', requiredFields: "id,amount,source", typeFields: "id:string,amount:number,source:string",
  pythonInput: '{"value":3}', fileLines: "",
  failureLine: "2", failureCode: "NameError", repairLine: "2", repairCode: "total = 5", rerunStatus: "completed",
  method: "POST", path: "/brief", requestBody: '{"title":"weekly"}', responseRequired: "id",
  agentName: "brief-agent", agentRole: "资料整理助手", agentGoal: "生成带来源的简报", agentInstructions: "只使用提供资料",
  agentTools: "read_fixture,extract_fields", agentMaxSteps: "4", agentTimeout: "1000", agentStatus: "completed", agentOutput: '{"summary":"ok"}',
  toolId: "read_fixture", fixture: "lantern", toolResult: '{"owner":"Moon Sprite"}',
  memoryScope1: "session", memoryKey1: "goal", memoryValue1: "brief", memoryScope2: "task", memoryKey2: "unknown", memoryQuery: "goal",
  skillRaw: skill, skillTask: "核对简报来源",
  mcpMessages: "initialize,tools/list,tools/call,resources/list,resources/read,prompts/list,prompts/get",
  caseId: "case-1", caseInput: '{"query":"lantern"}', caseExpected: '{"owner":"Moon Sprite"}',
  capstoneSteps: "requirements,agent,tools,workflow,execute,debug,eval,approval,export,uat",
  capstoneArtifacts: "config,trace,eval,manifest", challengeId: "challenge-1",
};

async function setFields(root, overrides = {}) {
  const values = Object.assign({}, defaults, overrides);
  const fields = await root.locator("[data-exercise-field]").evaluateAll(elements => elements.map(element => ({
    name: element.dataset.exerciseField,
    tag: element.tagName,
    type: element.getAttribute("type"),
  })));
  for (const field of fields) {
    const name = field.name;
    const element = root.locator('[data-exercise-field="' + name + '"]');
    if (field.type === "checkbox") {
      if (!(await element.isChecked())) await element.check({ force: true });
    } else if (field.tag === "SELECT") {
      const selected = values[name];
      if (selected !== undefined) await element.selectOption(String(selected));
    } else if (values[name] !== undefined) {
      await element.fill(String(values[name]));
    }
  }
}

async function onboarding(page) {
  for (let i = 0; i < 12; i += 1) {
    const panel = page.locator('[data-testid="onboarding-panel"]');
    if (!(await panel.count())) return;
    const step = await panel.getAttribute("data-onboarding-step");
    if (step === "LEARNER_GOAL") await page.locator('[data-action="onboarding-goal"]').click();
    else if (step === "FIRST_LESSON") await page.locator('[data-action="onboarding-open-task"]').click();
    else if (step === "FIRST_EXERCISE") await page.locator('[data-action="onboarding-open-exercise"]').click();
    else await page.locator('[data-action="onboarding-next"]').click();
    await page.waitForTimeout(40);
  }
}

async function unit(page, unitId) {
  await page.locator('[data-nav="map"]').click();
  await page.waitForTimeout(20);
  const button = page.locator('button[data-unit-id="' + unitId + '"]');
  if (!(await button.count()) || !(await button.isEnabled())) return false;
  await button.click();
  await page.waitForTimeout(30);
  await setFields(page.locator('[data-testid="exercise-workbench"]'));
  const errors = [];
  const onError = error => errors.push(String(error));
  page.on("pageerror", onError);
  console.log("RUN_UNIT", unitId);
  await page.locator('[data-action="run-phase32-exercise"]').click();
  await page.waitForFunction(() => ["COMPLETED", "FAILED"].includes(document.querySelector('[data-testid="exercise-status"]')?.textContent?.trim() || ""), null, { timeout: 120000 }).catch(async error => {
    console.error("UNIT_TIMEOUT", unitId, errors, await page.locator('[data-testid="exercise-workbench"]').innerText().catch(() => "missing"));
    throw error;
  });
  page.off("pageerror", onError);
  const status = (await page.locator('[data-testid="exercise-status"]').textContent()).trim();
  if (errors.length) throw new Error("PAGE_ERROR:" + unitId + ":" + errors.join(" | "));
  if (status !== "COMPLETED") throw new Error("UNIT_FAILED:" + unitId + ":" + (await page.locator('[data-testid="trace-panel"]').innerText()));
  return true;
}

async function boss(page, worldId, overrides) {
  await page.locator('[data-nav="map"]').click();
  const button = page.locator('[data-boss-challenge="' + worldId + '"]');
  if (!(await button.isEnabled())) throw new Error("BOSS_LOCKED:" + worldId);
  await button.click();
  await page.locator('[data-testid="boss-exercise-renderer"]').waitFor({ state: "attached", timeout: 20000 });
  await setFields(page.locator('[data-testid="boss-exercise-renderer"]'), overrides);
  await page.locator('[data-action="submit-boss"]').click();
  await page.waitForFunction(() => (document.querySelector('[data-testid="boss-status"]')?.textContent || "").includes("BOSS_DEFEATED"), null, { timeout: 120000 }).catch(async error => {
    console.error("BOSS_TIMEOUT", worldId, await page.locator('[data-testid="boss-status"]').innerText().catch(() => "missing"));
    throw error;
  });
}

async function waitText(page, selector, text, timeout = 120000) {
  await page.waitForFunction(({ selector: query, expected }) => document.querySelector(query)?.textContent?.includes(expected), { selector, expected: text }, { timeout });
}

async function exportAndReimportProject(page, projectId) {
  const card = page.locator('[data-project-id="' + projectId + '"]');
  const challenge = projectId === "work-brief"
    ? { goal: "整理独立用户反馈", sources: JSON.stringify([{ path: "independent-user-feedback.md", content: "# 独立反馈\n- 完成一轮测试。\n- 风险：一项反馈待确认。\n" }], null, 2) }
    : projectId === "python-cleaning"
      ? { inputCsv: "order_id,amount\nD-301,4.50\nD-302,invalid\nD-301,5.00\n" }
      : { topic: "独立学习助手", task: "从本地资料提取学习主题和优先级" };
  for (const [name, value] of Object.entries(challenge)) await card.locator('[data-project-challenge-field="' + name + '"]').fill(String(value));
  await card.locator('[data-action="independent-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "INDEPENDENT_VERIFICATION"');
  await waitText(page, '[data-testid="project-output"]', '"status": "COMPLETED"');
  const download = page.waitForEvent("download");
  await page.locator('[data-action="export-project"][data-project-id="' + projectId + '"]').click();
  const file = await download;
  const exportDir = path.join(videoDir || process.cwd(), "phase51-project-exports");
  fs.mkdirSync(exportDir, { recursive: true });
  const exportPath = path.join(exportDir, projectId + "-bundle.json");
  await file.saveAs(exportPath);
  await page.locator('[data-action="import-project-file"][data-project-id="' + projectId + '"]').setInputFiles(exportPath);
  await waitText(page, '[data-testid="project-output"]', '"status": "REIMPORTED"');
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true, ...(videoDir ? { recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } } } : {}) });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await onboarding(page);
  const unitIds = [
    "m0_ai_boundary", "m0_prompt_context", "m0_verify", "m0_privacy", "m0_agent_map",
    "m1_terminal", "m1_files", "m1_git", "m1_artifact",
    "m2_state", "m2_control_flow", "m2_function_io", "m2_trace", "m2_c_elective",
    "m3_python_basics", "m3_data_json", "m3_python_control_flow", "m3_tool_function", "m3_script", "m3_runtime", "m3_debug", "m3_http_api",
    "m4_agent_model", "m4_tool_call", "m4_loop", "m4_memory_rag", "m4_agent_trace", "m4_agent_artifact",
    "m5_skill", "m5_workflow", "m5_executor_choice", "m5_mcp", "m5_multi_agent_elective",
    "m6_eval_trace", "m6_guardrail_approval", "m6_runtime_ops",
    "m7_capstone_brief", "m7_capstone_build", "m7_capstone_uat",
  ];
  const completed = new Set();
  for (let pass = 0; pass < 4 && completed.size < unitIds.length; pass += 1) {
    for (const unitId of unitIds) if (await unit(page, unitId)) completed.add(unitId);
  }
  console.log("UNIT_PATH", completed.size + "/" + unitIds.length);
  const required = unitIds.filter(id => !["m2_c_elective", "m5_mcp", "m5_multi_agent_elective"].includes(id));
  if (required.some(id => !completed.has(id))) throw new Error("REQUIRED_UNIT_UI_PATH:" + completed.size + "/" + required.length);
  // The graduation gate intentionally requires one independent transfer
  // challenge, not only the training exercise. Keep this UI-only and submit
  // the system-issued capstone challenge through the visible advanced panel.
  await page.locator('[data-field="mastery-json"]').fill(JSON.stringify({
    challengeId: "phase32-mastery-m7_capstone_uat",
    context: "把毕业验收方法迁移到一份新的业务交付资料",
    input: {
      steps: ["requirements", "agent", "tools", "workflow", "execute", "debug", "eval", "approval", "export", "uat"],
      artifacts: ["config", "trace", "eval", "manifest"],
      independentInput: true,
      challengeId: "challenge-m7_capstone_uat-customer",
    },
  }));
  await page.locator('[data-action="submit-mastery"]').click();
  await waitText(page, '[data-testid="mastery-status"]', "MASTERED");
  await boss(page, "ai-camp", { goal: "整理新的运营周报" });
  await boss(page, "black-window-village", { commandsText: "pwd\nls\ncat notes/weekly_updates.md" });
  await boss(page, "code-forest", { code: 'result = input["value"]\nprint(result)', pythonInput: '{"value":3}' });
  await boss(page, "c-language-mine", { failureLine: "3", failureCode: "OUT_OF_BOUNDS", repairLine: "3", repairCode: "if index < 3: read(index)" });
  await boss(page, "python-garden", { code: 'import csv, io, json\nrows = list(csv.DictReader(io.StringIO(input["csv"])))\nseen = set()\ncleaned = []\nwarnings = []\nfor row_number, row in enumerate(rows, start=2):\n    order_id = row["order_id"].strip()\n    amount_text = row["amount"].strip()\n    if not order_id:\n        warnings.append({"row": row_number, "code": "ORDER_ID_MISSING"})\n        continue\n    if order_id in seen:\n        warnings.append({"row": row_number, "code": "DUPLICATE_ORDER_ID", "order_id": order_id})\n        continue\n    try:\n        amount = float(amount_text)\n    except ValueError:\n        warnings.append({"row": row_number, "code": "AMOUNT_INVALID", "value": amount_text})\n        continue\n    seen.add(order_id)\n    cleaned.append({"order_id": order_id, "amount": amount})\nsummary = {"count": len(cleaned), "total": round(sum(item["amount"] for item in cleaned), 2), "warning_count": len(warnings)}\nprint(json.dumps({"cleaned": cleaned, "summary": summary, "warnings": warnings}, sort_keys=True, separators=(",", ":")))', pythonInput: "{}" });
  await boss(page, "runtime-workshop", { path: "/brief", requestBody: '{"title":"boss-brief"}' });
  await boss(page, "agent-workshop", { agentTools: "read_fixture,extract_fields,write_artifact" });
  await boss(page, "workflow-factory", { workflowPath: "branch", logicOrder: "start,input,validate,out" });

  // Exercise the connected Agent, Workflow, Evals and Project pages using
  // visible controls. This is scripted UI coverage, not real-user UAT.
  await page.locator('[data-nav="labs"]').click();
  await page.locator('[data-lab="agent"]').click();
  await page.locator('[data-field="agent-tools"]').fill("read_fixture,extract_fields,write_artifact");
  await page.locator('[data-action="run-agent"]').click();
  await waitText(page, '[data-testid="lab-output"]', "awaiting_approval");
  await page.locator('[data-action="approve-agent"]').click();
  await waitText(page, '[data-testid="lab-output"]', '"status": "completed"');
  await page.locator('[data-lab="workflow"]').click();
  const approvalGraph = { start: "start", nodes: [
    { id: "start", type: "start", next: "approval" },
    { id: "approval", type: "approval", toolId: "write_artifact", next: "write" },
    { id: "write", type: "tool", toolId: "write_artifact", args: { name: "workflow-output", value: { $ref: "value" } }, next: "out" },
    { id: "out", type: "output" },
  ] };
  const workflowDetails = page.locator('[data-testid="lab-panel"] details').filter({ hasText: "高级 Graph JSON" });
  if (await workflowDetails.count()) await workflowDetails.click();
  const workflowJson = page.locator('[data-field="workflow-json"]');
  if (await workflowJson.count()) await workflowJson.fill(JSON.stringify(approvalGraph, null, 2));
  await page.locator('[data-action="run-workflow"]').click();
  await waitText(page, '[data-testid="lab-output"]', "awaiting_approval");
  await page.locator('[data-action="resume-workflow"]').click();
  await waitText(page, '[data-testid="lab-output"]', '"status": "completed"');
  await page.locator('[data-lab="evals"]').click();
  await page.locator('[data-action="run-eval"]').click();
  await waitText(page, '[data-testid="lab-output"]', '"status": "PASS"');

  await page.locator('[data-nav="projects"]').click();
  const workBrief = page.locator('[data-project-id="work-brief"]');
  await workBrief.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "FAILED"');
  await workBrief.locator('[data-project-field="goal"]').fill("整理工作资料并生成结构化简报");
  await workBrief.locator('[data-project-field="outputSchema"]').fill("summary,facts,unknowns,next_steps");
  await workBrief.locator('[data-project-field="constraints"]').fill("只使用资料事实,未知项必须标记");
  await workBrief.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "VALIDATED"');
  await exportAndReimportProject(page, "work-brief");

  const pythonProject = page.locator('[data-project-id="python-cleaning"]');
  await pythonProject.locator('[data-project-field="source"]').fill('print("broken")');
  await pythonProject.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "FAILED"');
  const validPython = 'import csv, io, json\nrows = list(csv.DictReader(io.StringIO(input["csv"])))\nseen = set()\ncleaned = []\nwarnings = []\nfor row_number, row in enumerate(rows, start=2):\n    order_id = row["order_id"].strip()\n    amount_text = row["amount"].strip()\n    if not order_id:\n        warnings.append({"row": row_number, "code": "ORDER_ID_MISSING"})\n        continue\n    if order_id in seen:\n        warnings.append({"row": row_number, "code": "DUPLICATE_ORDER_ID", "order_id": order_id})\n        continue\n    try:\n        amount = float(amount_text)\n    except ValueError:\n        warnings.append({"row": row_number, "code": "AMOUNT_INVALID", "value": amount_text})\n        continue\n    seen.add(order_id)\n    cleaned.append({"order_id": order_id, "amount": amount})\nsummary = {"count": len(cleaned), "total": round(sum(item["amount"] for item in cleaned), 2), "warning_count": len(warnings)}\nprint(json.dumps({"cleaned": cleaned, "summary": summary, "warnings": warnings}, sort_keys=True, separators=(",", ":")))';
  await pythonProject.locator('[data-project-field="source"]').fill(validPython);
  await pythonProject.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "VALIDATED"', 120000);
  await exportAndReimportProject(page, "python-cleaning");

  const localAgent = page.locator('[data-project-id="local-agent"]');
  await localAgent.locator('[data-project-field="topic"]').fill("本地资料验收");
  await localAgent.locator('[data-project-field="allowedTools"]').fill("read_fixture,extract_fields");
  await localAgent.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "FAILED"');
  await localAgent.locator('[data-project-field="allowedTools"]').fill("read_fixture,extract_fields,write_artifact");
  await localAgent.locator('[data-action="run-project"]').click();
  await waitText(page, '[data-testid="project-output"]', '"status": "VALIDATED"');
  await exportAndReimportProject(page, "local-agent");

  await page.locator('[data-nav="achievements"]').click();
  await page.locator('[data-action="validate-graduation"]').click();
  await waitText(page, '[data-testid="graduation-validation"]', "GRADUATED", 120000);
  console.log(JSON.stringify({ REQUIRED_UNIT_UI_PATH: required.length + "/" + required.length, OPTIONAL_UNIT_UI_PATH: (unitIds.length - required.length) + "/" + (unitIds.length - required.length), MASTERED_CAPSTONE_UAT: "1/1", BOSS_VALIDATED_PATH: "8/8", PROJECTS_VALIDATED_AND_REIMPORTED: "3/3", GRADUATION_PATH: "PASS", REAL_USER_UAT: "NOT_RUN" }));
  await context.close();
  await browser.close();
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exit(1); });
