import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { staticHandler } from "../serve.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/Users/lyh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright")); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const evidence = path.resolve(root, "../../evidence/packet-dynamic-header-20261130");
fs.mkdirSync(evidence, { recursive: true });
const server = http.createServer(staticHandler);
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const errors = [], report = { viewports: [], externalTraffic: "Blocked; no wallet or transactions." };
const sample = page => page.evaluate(() => {
  const renderer = document.querySelector(".packet-renderer");
  const host = document.querySelector(".packet-hero-scene").getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(host.width); canvas.height = Math.round(host.height);
  const context = canvas.getContext("2d");
  const scale = renderer.width / innerWidth;
  context.drawImage(renderer, host.x * scale, host.y * scale, host.width * scale, host.height * scale, 0, 0, canvas.width, canvas.height);
  const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let red = 0, hash = 0, edgeRed = 0;
  for (let i = 0; i < data.length; i += 4) {
    const x = i / 4 % canvas.width, y = Math.floor(i / 4 / canvas.width);
    if (data[i + 3] > 128 && data[i] > 100 && data[i] > data[i + 1] * 1.35) {
      red++;
      if (x < 3 || x > canvas.width - 4 || y < 3 || y > canvas.height - 4) edgeRed++;
    }
    if (i % 68 === 0) hash = (Math.imul(hash, 31) + data[i] + data[i + 1] * 3 + data[i + 3]) | 0;
  }
  return { red, hash, edgeRed };
});
try {
  for (const [width, height, en] of [[1440, 1000, false], [775, 800, false], [390, 844, true], [320, 740, false]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${base}/packets${en ? "?lang=en" : ""}`);
    await page.locator(".packet-hero-scene[data-packet-scene=ready]").waitFor();
    await page.waitForTimeout(350);
    const first = await sample(page);
    assert.ok(first.red > 3000, `Nonblank 3D header at ${width}`);
    assert.equal(first.edgeRed, 0, `Envelopes not cropped at ${width}`);
    await page.waitForTimeout(550);
    const second = await sample(page);
    assert.notEqual(first.hash, second.hash, "Header animation changes actual pixels");
    const hero = page.locator(".packet-hero-scene");
    const bounds = await hero.boundingBox();
    await page.mouse.move(bounds.x + bounds.width * .85, bounds.y + bounds.height * .55);
    await page.waitForTimeout(250);
    const interactive = await sample(page);
    assert.notEqual(interactive.hash, second.hash);
    await page.locator(".global-motion").click();
    await page.waitForTimeout(100);
    const paused = await sample(page);
    await page.waitForTimeout(350);
    assert.equal(paused.hash, (await sample(page)).hash, "Pause freezes header pixels");
    assert.equal(await hero.getAttribute("data-motion"), "paused");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "No horizontal overflow");
    const structure = await page.evaluate(() => {
      const header = document.querySelector(".packet-masthead"), toolbar = document.querySelector("#app > .toolbar");
      const copy = header.querySelector(".packet-masthead-copy").getBoundingClientRect(), visual = header.querySelector(".packet-hero-scene").getBoundingClientRect();
      return {
        fullWidth: Math.abs(header.getBoundingClientRect().width - innerWidth) < 2,
        outsideData: header.parentElement.id === "app" && !header.closest(".source-region"),
        toolbarVisible: toolbar.getBoundingClientRect().bottom < innerHeight,
        copyFits: copy.right <= innerWidth && (innerWidth > 600 || copy.bottom <= visual.top + 2),
        monetaryText: /\b(?:BNB|USDT|USDC)\b/.test(header.textContent),
      };
    });
    assert.deepEqual(structure, { fullWidth: true, outsideData: true, toolbarVisible: true, copyFits: true, monetaryText: false });
    assert.equal(await page.locator(".showcase .packet").count(), 3, "Existing cards retained");
    await page.screenshot({ path: path.join(evidence, `header-${width}.png`) });
    report.viewports.push({ width, height, first, second, structure, pause: true });
    await context.close();
  }
  const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await reduced.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(`${base}/packets`);
  await reducedPage.locator(".packet-hero-scene[data-motion=paused]").waitFor();
  const still = await sample(reducedPage);
  await reducedPage.waitForTimeout(350);
  assert.equal(still.hash, (await sample(reducedPage)).hash, "Reduced motion defaults to static");
  report.reducedMotion = true;
  await reduced.close();

  const fallback = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await fallback.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
      return /webgl/.test(kind) ? null : getContext.call(this, kind, ...args);
    };
  });
  const fallbackPage = await fallback.newPage();
  await fallbackPage.goto(`${base}/packets`);
  await fallbackPage.locator(".packet-hero-scene[data-packet-scene=fallback]").waitFor();
  assert.equal(await fallbackPage.locator(".packet-hero-paper:visible").count(), 3);
  await fallbackPage.screenshot({ path: path.join(evidence, "header-fallback.png") });
  report.webglFallback = true;
  await fallback.close();
  assert.deepEqual(errors, []);
  fs.writeFileSync(path.join(evidence, "verification.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
