const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");

const baseUrl = process.env.PHASE51_BASE_URL || "http://127.0.0.1:4173/";
const evidenceDir = process.env.PHASE51_RESPONSIVE_EVIDENCE_DIR ? path.resolve(process.env.PHASE51_RESPONSIVE_EVIDENCE_DIR) : "";
if (evidenceDir) fs.mkdirSync(evidenceDir, { recursive: true });

const viewports = [
  ["desktop-1440", { width: 1440, height: 900 }, "desktop"],
  ["desktop-1280", { width: 1280, height: 800 }, "desktop"],
  ["tablet-1024", { width: 1024, height: 768 }, "tablet"],
  ["tablet-768", { width: 768, height: 1024 }, "tablet"],
  ["mobile-390", { width: 390, height: 844 }, "mobile"],
  ["mobile-360", { width: 360, height: 800 }, "mobile"],
];

async function finishIntro(page) {
  for (let i = 0; i < 8; i += 1) {
    const panel = page.locator('[data-testid="onboarding-panel"]');
    if (!(await panel.count())) return;
    const step = await panel.getAttribute("data-onboarding-step");
    if (step === "LEARNER_GOAL") await page.locator('[data-action="onboarding-goal"]').click();
    else if (step === "FIRST_LESSON") await page.locator('[data-action="onboarding-open-task"]').click();
    else if (step === "FIRST_EXERCISE") await page.locator('[data-action="onboarding-open-exercise"]').click();
    else await page.locator('[data-action="onboarding-next"]').click();
    await page.waitForTimeout(30);
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const [name, viewport, className] of viewports) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      await page.goto(baseUrl, { waitUntil: "networkidle" });
      await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY");
      await finishIntro(page);
      await page.locator('[data-nav="map"]').click();
      const layout = await page.evaluate(() => ({
        viewport: window.innerWidth,
        bodyScrollWidth: document.body.scrollWidth,
        documentScrollWidth: document.documentElement.scrollWidth,
      }));
      if (layout.bodyScrollWidth > layout.viewport || layout.documentScrollWidth > layout.viewport) throw new Error(`${name}:HORIZONTAL_OVERFLOW:${JSON.stringify(layout)}`);
      await page.locator('[data-map-action="zoom-in"]').click();
      await page.locator('[data-map-action="zoom-out"]').click();
      await page.locator('[data-map-action="reset"]').click();
      await page.locator('[data-map-world-jump]').selectOption("python-garden");
      const firstNode = page.locator('button[data-unit-id]:not(:disabled)').first();
      if (!(await firstNode.count())) throw new Error(`${name}:NO_OPEN_LESSON`);
      await firstNode.click();
      await page.locator('[data-nav="task"]').click();
      if (!(await page.locator('[data-testid="exercise-workbench"]').isVisible())) throw new Error(`${name}:TASK_NOT_VISIBLE`);
      const fields = page.locator('[data-testid="exercise-workbench"] [data-exercise-field]');
      if (!(await fields.count())) throw new Error(`${name}:EXERCISE_FIELDS_NOT_VISIBLE`);
      const firstField = fields.first();
      if (await firstField.count()) await firstField.focus();
      if (evidenceDir) await page.screenshot({ path: path.join(evidenceDir, `${name}.png`), fullPage: true });
      results.push({ name, viewport, className, layout, status: "PASS" });
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify({
    VIEWPORTS: results.length + "/6",
    DESKTOP_INTERACTION: results.filter(item => item.className === "desktop").length === 2 ? "PASS" : "FAIL",
    TABLET_INTERACTION: results.filter(item => item.className === "tablet").length === 2 ? "PASS" : "FAIL",
    MOBILE_VIEWPORT_INTERACTION: results.filter(item => item.className === "mobile").length === 2 ? "PASS" : "FAIL",
    HORIZONTAL_OVERFLOW: results.every(item => item.status === "PASS") ? "PASS" : "FAIL",
  }));
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exit(1); });
