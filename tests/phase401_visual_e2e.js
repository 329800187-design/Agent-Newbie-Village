const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { launch, attachCollectors } = require("./_pw.js");

const ROOT = path.resolve(process.env.PHASE401_ROOT || path.join(__dirname, ".."));
const PORT = Number(process.env.PHASE401_PORT || 4176);
const REPORT_ROOT = path.resolve(ROOT, process.env.PHASE401_REPORT_ROOT || "reports/restart-2026-phase4.0.1/evidence/visual");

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

async function ready(page) {
  await page.waitForFunction(() => document.querySelector('[data-testid="shell-state"]')?.textContent === "READY", null, { timeout: 30_000 });
}

async function main() {
  fs.mkdirSync(REPORT_ROOT, { recursive: true });
  const server = spawn(process.env.PHASE401_RUNTIME || "node", ["tools/serve-dist.mjs", "--host", "127.0.0.1", "--port", String(PORT)], { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  let context;
  const results = [];
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launch();
    context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    const diagnostics = {};
    attachCollectors(page, diagnostics);
    const check = async (name, value) => {
      const passed = Boolean(await value);
      results.push({ name, passed });
      if (!passed) throw new Error(`CHECK_FAILED:${name}`);
    };
    const goto = async hash => { await page.goto(`http://127.0.0.1:${PORT}/#${hash}`, { waitUntil: "networkidle" }); await ready(page); };
    const screenshot = async (name, options = {}) => { await page.screenshot({ path: path.join(REPORT_ROOT, `${name}.png`), ...options }); };

    await goto("map");
    await check("continuous map exists", await page.locator('[data-testid="continuous-world-map"]').count() === 1);
    await check("eight spatial world pins", await page.locator('[data-testid="continuous-world-map"] [data-world-map-pin]').count() === 8);
    await check("39 nodes remain bound", await page.locator('[data-testid="world-territories"] .map-node').count() === 39);
    await check("world unlock state is rendered from progress", await page.locator('[data-world-map-pin]').evaluateAll(pins => {
      const states = pins.map(pin => pin.dataset.worldState);
      const validStates = states.every(state => ["LOCKED", "OPEN", "CLEARED"].includes(state));
      const firstWorldIsReachable = states[0] === "OPEN" || states[0] === "CLEARED";
      const laterWorldsRespectLocking = pins.slice(1).every((pin, index) => {
        const card = document.querySelector(`[data-world-card-id="${pin.dataset.worldId}"]`);
        return card?.dataset.worldUnlock === "OPEN" || card?.dataset.worldUnlock === "LOCKED";
      });
      return validStates && firstWorldIsReachable && laterWorldsRespectLocking;
    }));
    await check("world progress state is rendered from progress", await page.locator('[data-world-card-id]').evaluateAll(cards => cards.length === 8 && cards.every(card => {
      const progress = card.dataset.worldRequiredProgress ?? "";
      const [completed, total] = progress.split("/").map(Number);
      const bar = card.querySelector('.world-progress__track span');
      const width = Number.parseFloat(bar?.getAttribute("style")?.match(/([0-9.]+)%/)?.[1] ?? "NaN");
      return Number.isInteger(completed) && Number.isInteger(total) && completed >= 0 && total >= 0 && Number.isFinite(width) && width >= 0 && width <= 100;
    })));
    await check("eight Boss gallery images", await page.locator('[data-testid="world-boss-gallery"] .boss-gallery-card').count() === 8);
    await check("24 terrain images integrated", await page.locator('[data-testid="world-territories"] [data-terrain-asset]').count() === 24);
    const loadLazyImages = async locator => {
      for (let index = 0; index < await locator.count(); index += 1) {
        const image = locator.nth(index);
        await image.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
        const handle = await image.elementHandle();
        if (handle) await page.waitForFunction(element => element.complete && element.naturalWidth > 0, handle, { timeout: 15_000 });
      }
    };
    await loadLazyImages(page.locator('.world-card__scene-art'));
    await loadLazyImages(page.locator('.world-boss__art img'));
    await check("world map and main art are loaded", await page.locator('.world-card__scene-art').evaluateAll(images => images.length === 8 && images.every(image => image.complete && image.naturalWidth > 0)));
    await check("Boss art is loaded", await page.locator('.world-boss__art img').evaluateAll(images => images.length === 8 && images.every(image => image.complete && image.naturalWidth > 0)));
    await screenshot("desktop-home-map", { fullPage: true });
    await page.locator('[data-testid="continuous-world-map"]').screenshot({ path: path.join(REPORT_ROOT, "desktop-continuous-map.png") });
    for (let index = 0; index < await page.locator('[data-testid="world-boss-gallery"] .boss-gallery-card').count(); index += 1) await page.locator('[data-testid="world-boss-gallery"] .boss-gallery-card').nth(index).screenshot({ path: `/tmp/phase401-boss-paint-${index}.png` });
    await page.locator('[data-testid="world-boss-gallery"]').screenshot({ path: path.join(REPORT_ROOT, "desktop-boss-gallery.png") });
    for (let index = 0; index < 8; index += 1) {
      const card = page.locator('.world-card').nth(index);
      await card.evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
      await page.waitForTimeout(250);
      await page.waitForFunction(indexValue => [...document.querySelectorAll('.world-card')[indexValue].querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0), index, { timeout: 15_000 });
      await page.screenshot({ path: path.join(REPORT_ROOT, `desktop-world-${String(index + 1).padStart(2, "0")}.png`) });
    }

    const beforeZoom = await page.locator('[data-testid="map-zoom-value"]').textContent();
    await page.click('[data-map-action="zoom-in"]');
    await check("map zoom changes state", (await page.locator('[data-testid="map-zoom-value"]').textContent()) !== beforeZoom);
    const beforeTransform = await page.locator('[data-map-canvas]').getAttribute("style");
    const viewportBox = await page.locator('[data-map-viewport]').boundingBox();
    if (!viewportBox) throw new Error("MAP_VIEWPORT_NOT_VISIBLE");
    await page.mouse.move(viewportBox.x + viewportBox.width * 0.45, viewportBox.y + 220);
    await page.mouse.down();
    await page.mouse.move(viewportBox.x + viewportBox.width * 0.55, viewportBox.y + 250);
    await page.mouse.up();
    await check("map drag changes canvas transform", (await page.locator('[data-map-canvas]').getAttribute("style")) !== beforeTransform);
    await page.selectOption('[data-map-world-jump]', "workflow-factory");
    await page.waitForTimeout(250);
    await check("world jump scrolls map or page", await page.locator('[data-map-viewport]').evaluate(element => element.scrollTop > 0) || await page.evaluate(() => window.scrollY > 0));

    await page.click('[data-nav="achievements"]');
    await check("16 character action showcase tiles", await page.locator('[data-testid="character-action-showcase"] .character-action-tile').count() === 16);
    await check("action showcase images are loaded", await page.locator('[data-testid="character-action-showcase"] img').evaluateAll(images => images.length === 16 && images.every(image => image.complete && image.naturalWidth > 0)));
    await page.locator('[data-testid="character-action-showcase"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    for (let index = 0; index < await page.locator('[data-testid="character-action-showcase"] .character-action-tile').count(); index += 1) await page.locator('[data-testid="character-action-showcase"] .character-action-tile').nth(index).screenshot({ path: `/tmp/phase401-action-paint-${index}.png` });
    await page.locator('[data-testid="character-action-showcase"]').screenshot({ path: path.join(REPORT_ROOT, "desktop-character-actions.png") });

    await page.click('[data-nav="task"]');
    await check("feedback scene is tied to current learning state", await page.locator('[data-testid="learning-feedback"]').getAttribute("data-feedback-state") === "READY");
    await screenshot("desktop-course", { fullPage: true });
    await page.click('[data-action="run-phase32-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="learning-feedback"]')?.getAttribute("data-feedback-state") === "REPAIR", null, { timeout: 30_000 });
    await check("failure feedback switches to repair state", await page.locator('[data-testid="learning-feedback"]').getAttribute("data-feedback-state") === "REPAIR");
    await check("failure feedback uses warning action", (await page.locator('[data-testid="guide-panel"] [data-testid="character-xiaohei"]').getAttribute("data-action-id")) === "xiaohei_warning");
    await page.click('[data-action="retry-phase32-exercise"]');
    await page.locator('[data-exercise-field="classFact"]').selectOption("FACT");
    await page.locator('[data-exercise-field="classInference"]').selectOption("INFERENCE");
    await page.locator('[data-exercise-field="classUnknown"]').selectOption("UNKNOWN");
    await page.locator('[data-exercise-field="sourceFact"]').fill("weekly_updates.md");
    await page.locator('[data-exercise-field="decision"]').fill("保留未知项并回查来源");
    await page.click('[data-action="run-phase32-exercise"]');
    await page.waitForFunction(() => document.querySelector('[data-testid="exercise-status"]')?.textContent === "COMPLETED", null, { timeout: 30_000 });
    await check("completion feedback switches to success state", await page.locator('[data-testid="learning-feedback"]').getAttribute("data-feedback-state") === "SUCCESS");
    await check("completion produces an accepted artifact", (await page.locator('[data-testid="artifact-preview"]').textContent()).includes("accepted"));
    await page.click('[data-nav="labs"]');
    await check("lab page is visible", await page.locator('[data-primary-view="labs"]').isVisible());
    await check("lab page has no horizontal overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await screenshot("desktop-lab", { fullPage: true });
    await page.click('[data-nav="achievements"]');
    await check("completion page is visible", await page.locator('[data-testid="progress-panel"]').isVisible());
    await check("completion page keeps action evidence", await page.locator('[data-testid="character-action-showcase"] .character-action-tile').count() === 16);
    await screenshot("desktop-completion", { fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await goto("map");
    await check("mobile map has no horizontal overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await check("mobile map is a vertical route", await page.locator('.continuous-map__canvas').evaluate(element => element.getBoundingClientRect().height > 1500 && [...document.querySelectorAll('[data-world-map-pin]')].every(pin => Math.abs(pin.getBoundingClientRect().left + pin.getBoundingClientRect().width / 2 - window.innerWidth / 2) < 8)));
    await check("mobile world pin meets touch target", await page.locator('[data-world-map-pin]').first().evaluate(element => element.getBoundingClientRect().height >= 44));
    await screenshot("mobile-home", { fullPage: true });
    await page.locator('[data-testid="continuous-world-map"]').screenshot({ path: path.join(REPORT_ROOT, "mobile-map.png") });
    await page.click('[data-nav="task"]');
    await check("mobile course has no horizontal overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await screenshot("mobile-course", { fullPage: true });

    for (const viewport of [
      [1280, 800, "desktop-1280"],
      [1024, 768, "tablet-1024"],
      [768, 1024, "tablet-768"],
      [360, 800, "mobile-360"],
    ]) {
      await page.setViewportSize({ width: viewport[0], height: viewport[1] });
      await goto("map");
      await check(`${viewport[2]} map has no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      await check(`${viewport[2]} map keeps 8 worlds and 39 nodes`, await page.locator('[data-world-map-pin]').count() === 8 && await page.locator('[data-testid="world-territories"] .map-node').count() === 39);
      await page.click('[data-nav="task"]');
      await check(`${viewport[2]} course has no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    }

    await fs.promises.writeFile(path.join(REPORT_ROOT, "visual-checks.json"), `${JSON.stringify({ viewport: { tested: [[1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844], [360, 800]] }, checks: results, diagnostics }, null, 2)}\n`);
    if (diagnostics.pageErrors?.length || diagnostics.consoleErrors?.length || diagnostics.failedRequests?.length) throw new Error(`BROWSER_DIAGNOSTICS:${JSON.stringify(diagnostics)}`);
    console.log(`Phase 4.0.1 visual E2E: ${results.length} checks passed`);
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

main().catch(error => { console.error("[FATAL]", error.stack || error); process.exitCode = 1; });
