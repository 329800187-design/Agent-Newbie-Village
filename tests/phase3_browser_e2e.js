const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors, TestReport } = require("./_pw.js");

const PORT = 4174;

function waitForServer(url, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) return resolve();
        setTimeout(poll, 100);
      });
      request.on("error", () => {
        if (Date.now() - started > timeoutMs) reject(new Error(`server timeout: ${url}`));
        else setTimeout(poll, 100);
      });
    };
    poll();
  });
}

async function main() {
  const report = new TestReport("Phase 3 gamified learner workbench browser E2E");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], {
    cwd: path.resolve(__dirname, ".."),
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let browser;
  let context;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/?phase3=e2e`, { waitUntil: "networkidle" });

    report.assert(await page.locator('[data-testid="world-map"]').isVisible(), "世界地图可见");
    report.assert(await page.locator('[data-testid="current-lesson"]').isVisible(), "当前课程可见");
    report.assert(await page.locator('[data-testid="exercise-workbench"]').isVisible(), "练习工作台可见");
    report.assert(await page.locator('[data-testid="trace-panel"]').isVisible(), "轨迹面板可见");
    report.assert(await page.locator('[data-testid="artifact-panel"]').isVisible(), "Artifact 面板可见");
    report.assert(await page.locator('[data-testid="progress-panel"]').isVisible(), "进度面板可见");
    report.assert(await page.locator('[data-testid="character-peipei"]').isVisible(), "培培角色可见");
    report.assert(await page.locator('[data-testid="character-xiaohei"]').isVisible(), "小黑角色可见");
    report.assert(await page.locator('[data-testid="character-peipei-image"]').evaluate((image) => image.naturalWidth > 0), "培培从 manifest 指向的本地素材成功加载");
    report.assert(await page.locator('[data-testid="character-xiaohei-image"]').evaluate((image) => image.naturalWidth > 0), "小黑从 manifest 指向的本地素材成功加载");
    await page.locator('[data-testid="character-peipei-image"]').dispatchEvent("error");
    await page.waitForFunction(() => document.querySelector('[data-testid="character-peipei"] .guide-avatar')?.getAttribute("data-asset-status") === "FALLBACK_MISSING");
    report.assert((await page.locator('[data-testid="character-peipei-fallback"]').isVisible()), "素材加载失败时显示明确回退");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert((await page.locator('[data-testid="current-lesson"]').textContent()).includes("输出契约"), "当前 lesson 来自 LESSON_REGISTRY");

    await page.locator('[data-field="output-schema"]').fill("");
    await page.click('[data-action="submit-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("VALIDATOR_FAIL"));
    report.assert((await page.locator('[data-testid="trace-panel"]').textContent()).includes("OUTPUT_SCHEMA_MISSING"), "失败 evidence 保留 OUTPUT_SCHEMA_MISSING");
    report.assert((await page.locator('[data-testid="diagnosis-panel"]').textContent()).includes("OUTPUT_SCHEMA_MISSING"), "失败诊断可见");
    await page.click('[data-action="show-hint"]');
    report.assert((await page.locator('[data-testid="hint-panel"]').textContent()).includes("输出模板"), "修复提示可见且指向检查方向");
    report.assert(await page.locator('[data-action="retry"]').isEnabled(), "失败后允许重试");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert((await page.locator('[data-testid="exercise-status"]').textContent()).includes("VALIDATOR_FAIL"), "刷新后恢复失败 exercise 状态");
    report.assert(await page.locator('[data-action="retry"]').isEnabled(), "刷新后仍可继续修复重试");
    report.assert(await page.locator('[data-action="show-hint"]').isEnabled(), "刷新后仍可查看失败提示");

    await page.locator('[data-field="output-schema"]').fill("summary,facts,unknowns,next_steps");
    await page.click('[data-action="retry"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.startsWith("READY"));
    await page.click('[data-action="submit-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent?.includes("VALIDATOR_PASS"));
    report.assert((await page.locator('[data-testid="trace-panel"]').textContent()).includes("output-contract-missing"), "重试 trace 保留失败诊断关联");
    report.assert((await page.locator('[data-testid="progress-status"]').textContent()) === "COMPLETED", "完成状态来自 ProgressStore 事件投影");
    report.assert((await page.locator('[data-testid="xp-value"]').textContent()) === "XP 10", "成功验证只发放一次 XP");
    report.assert((await page.locator('[data-testid="artifact-status"]').textContent()).includes("SUCCESS"), "成功运行已收藏 artifact bundle");

    const downloadPromise = page.waitForEvent("download");
    await page.click('[data-action="export-artifact"]');
    const download = await downloadPromise;
    report.assert(download.suggestedFilename() === "artifact-bundle.json", "可以导出 artifact bundle");
    const downloaded = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
    report.assert(downloaded.files && downloaded.files["prompt.md"] && downloaded.files["work_brief.md"] && downloaded.files["execution_trace.json"], "bundle 包含三类核心产物");

    fs.mkdirSync(path.resolve("reports/restart-2026-phase3/evidence/browser"), { recursive: true });
    await page.screenshot({ path: path.resolve("reports/restart-2026-phase3/evidence/browser/learner-workbench-success.png"), fullPage: true });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
    report.assert((await page.locator('[data-testid="progress-status"]').textContent()) === "COMPLETED", "刷新后恢复权威完成状态");
    report.assert((await page.locator('[data-testid="xp-value"]').textContent()) === "XP 10", "刷新后 XP 不重复增加");
    report.assert((await page.locator('[data-testid="artifact-status"]').textContent()).includes("SUCCESS"), "刷新后恢复已保存作品");
    await page.click('[data-lesson-id="work-brief-artifact-manifest"]');
    report.assert((await page.locator('[data-testid="exercise-status"]').textContent()).includes("SPEC_ONLY"), "未实现课程单元明确保持 SPEC_ONLY");
    report.assert(await page.locator('[data-action="submit-exercise"]').count() === 0, "SPEC_ONLY 单元不提供可伪造完成的提交入口");
    report.assert(diagnostics.pageErrors?.length === 0, "初始化无 pageerror");
    report.assert(diagnostics.consoleErrors?.length === 0, "初始化无 console error");
    report.assert(diagnostics.failedRequests?.length === 0, "无资源请求失败");
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch(error => {
  console.error("[FATAL]", error.stack || error);
  process.exitCode = 1;
});
