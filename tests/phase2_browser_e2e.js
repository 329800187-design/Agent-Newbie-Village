const { spawn } = require("node:child_process");
const http = require("node:http");
const { launch, findChromium, attachCollectors, TestReport } = require("./_pw.js");

const PORT = 4173;

function waitForServer(url, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      const request = http.get(url, (response) => {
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
  const report = new TestReport("Phase 2 first vertical slice browser E2E");
  const vite = spawn("npx", ["vite", "--config", "apps/learner/vite.config.ts", "--host", "127.0.0.1", "--port", String(PORT)], {
    cwd: require("node:path").resolve(__dirname, ".."),
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let browser;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    const page = await browser.newPage({ acceptDownloads: true });
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    await page.goto(`http://127.0.0.1:${PORT}/?shell=phase2`, { waitUntil: "networkidle" });
    report.assert(await page.locator('[data-testid="app-health"]').textContent() === "LOCAL_HTTP_READY", "本地 HTTP 页面可打开");
    report.assert(await page.locator('[data-testid="microteach-list"] [data-exposed="true"]').count() === 7, "七项前置微教学记录为 exposed");

    await page.click('[data-action="toggle-files"]');
    report.assert((await page.locator('[data-testid="fixture-list"]').textContent()).includes("project_notes.md"), "用户可以查看内置资料");

    await page.locator('[data-field="goal"]').fill("把工作资料整理成结构化简报");
    await page.locator('[data-field="output-schema"]').fill("summary,facts,unknowns,next_steps");
    await page.locator('[data-field="constraints"]').fill("只使用内置资料;标记未知项;不要编造事实");
    await page.selectOption('[data-field="format"]', "brief");
    await page.click('[data-action="inject-failure"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="run-status"]')?.textContent?.startsWith("VALIDATOR_FAIL"));
    report.assert((await page.locator('[data-testid="evidence"]').textContent()).includes("OUTPUT_SCHEMA_MISSING"), "失败证据显示缺少输出结构");
    report.assert(await page.locator('[data-action="complete"]').isDisabled(), "验证失败时不解锁完成按钮");
    report.assert((await page.locator('[data-field="output-schema"]').inputValue()) === "", "失败注入后必须实际编辑输出结构字段");

    await page.locator('[data-field="output-schema"]').fill("summary,facts,unknowns,next_steps");
    await page.click('[data-action="run"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="run-status"]')?.textContent === "VALIDATOR_PASS");
    report.assert((await page.locator('[data-testid="evidence"]').textContent()).includes("output-contract-missing"), "重试 trace 保留先前诊断");
    report.assert(await page.locator('[data-action="complete"]').isEnabled(), "Validator 通过后才允许完成");
    report.assert((await page.locator('[data-testid="artifact-preview"]').textContent()).includes("结构化简报"), "成功结果显示结构化简报 artifact");

    await page.click('[data-action="complete"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="prototype-status"]')?.textContent?.includes("已完成"));
    report.assert((await page.locator('[data-testid="prototype-status"]').textContent()).includes("奖励 1"), "完成事务只发放一次奖励");
    await page.click('[data-action="complete"]');
    report.assert((await page.locator('[data-testid="prototype-status"]').textContent()).includes("奖励 1"), "重复提交保持幂等");

    const downloadPromise = page.waitForEvent("download");
    await page.click('[data-action="export"]');
    const download = await downloadPromise;
    report.assert(download.suggestedFilename() === "artifact-manifest.json", "可以导出 artifact manifest");
    await page.screenshot({ path: require("node:path").resolve("reports/restart-2026-phase2/evidence/browser/vertical-slice-final.png"), fullPage: true });

    await page.reload({ waitUntil: "networkidle" });
    report.assert((await page.locator('[data-testid="prototype-status"]').textContent()).includes("已完成"), "刷新后恢复 prototype 状态");
    report.assert((await page.locator('[data-testid="map-status"]').textContent()).includes("m2_trace"), "地图与运行时状态分离但能反映已完成切片");
    report.assert(diagnostics.pageErrors.length === 0, `浏览器无 pageerror (${diagnostics.pageErrors.join(" | ")})`);
    report.assert(diagnostics.consoleErrors.length === 0, `浏览器无 console error (${diagnostics.consoleErrors.join(" | ")})`);
    report.assert(diagnostics.failedRequests.length === 0, `无资源请求失败 (${diagnostics.failedRequests.join(" | ")})`);
  } finally {
    if (browser) await browser.close();
    vite.kill("SIGTERM");
  }
  process.exitCode = report.finish();
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
