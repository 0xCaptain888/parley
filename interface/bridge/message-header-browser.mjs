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
const evidence = path.resolve(root, "../../evidence/message-dynamic-header-20261130");
fs.mkdirSync(evidence, { recursive: true });
const server = http.createServer(staticHandler);
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const errors = [], operations = [], report = { viewports: [], network: "External traffic blocked. Static example inbox only." };
const sample = page => page.evaluate(() => {
  const source = document.querySelector(".message-canvas"), out = document.createElement("canvas");
  out.width = source.width; out.height = source.height;
  const context = out.getContext("2d"); context.drawImage(source, 0, 0);
  const data = context.getImageData(0, 0, out.width, out.height).data;
  let opaque = 0, coral = 0, edge = 0, hash = 0;
  for (let i = 0; i < data.length; i += 4) {
    const x = i / 4 % out.width, y = Math.floor(i / 4 / out.width);
    if (data[i + 3] > 128) {
      opaque++;
      if (x < 2 || x > out.width - 3 || y < 2 || y > out.height - 3) edge++;
      if (data[i] > 150 && data[i] > data[i + 1] * 1.2) coral++;
    }
    if (i % 68 === 0) hash = (Math.imul(hash, 31) + data[i] + data[i + 1] * 3 + data[i + 3]) | 0;
  }
  return { opaque, coral, edge, hash };
});
async function setup(options) {
  const context = await browser.newContext({ ...options, deviceScaleFactor: 1 });
  await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.method() === "POST" && request.url().includes("/api/chat/")) operations.push(request.url());
  });
  return { context, page };
}
try {
  for (const [width, height, en] of [[1440, 1000, false], [775, 800, false], [390, 844, true], [320, 740, false]]) {
    const { context, page } = await setup({ viewport: { width, height } });
    await page.goto(`${base}/messages${en ? "?lang=en" : ""}`);
    const host = page.locator(".message-hero-scene");
    await page.locator(".message-hero-scene[data-scene=ready]").waitFor();
    await page.waitForTimeout(350);
    const first = await sample(page);
    assert.ok(first.opaque > 3000 && first.coral > 500, `Two visible letter assets at ${width}`);
    assert.equal(first.edge, 0, "3D letters not cropped");
    await page.waitForTimeout(450);
    assert.notEqual(first.hash, (await sample(page)).hash, "Animation changes canvas pixels");
    const bounds = await host.boundingBox();
    await page.mouse.move(bounds.x + bounds.width * .85, bounds.y + bounds.height * .55);
    await page.waitForTimeout(300);
    assert.ok(Number(await host.getAttribute("data-tilt")) > .2, "Pointer drives 3D parallax");
    await page.locator(".global-motion").click();
    await page.waitForTimeout(100);
    const paused = await sample(page);
    await page.waitForTimeout(300);
    assert.equal(paused.hash, (await sample(page)).hash, "Global pause freezes scene");
    const layout = await page.evaluate(() => {
      const copy = document.querySelector(".message-masthead-copy").getBoundingClientRect();
      const visual = document.querySelector(".message-hero-scene").getBoundingClientRect();
      const shell = document.querySelector(".chat-shell").getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        fullWidth: Math.abs(document.querySelector(".message-masthead").getBoundingClientRect().width - innerWidth) < 2,
        copyFits: copy.right <= innerWidth && (innerWidth > 760 || copy.bottom <= visual.top + 2),
        inboxPeeks: shell.top < innerHeight - 100,
        singleHeading: document.querySelectorAll("#app h1").length === 1,
      };
    });
    assert.deepEqual(layout, { overflow: false, fullWidth: true, copyFits: true, inboxPeeks: true, singleHeading: true });
    await page.screenshot({ path: path.join(evidence, `messages-${width}.png`) });
    await page.evaluate(() => { window.__messageCanvas = document.querySelector(".message-canvas"); window.__messageHero = document.querySelector(".message-masthead"); });
    if (width <= 760) await page.getByRole("button", { name: en ? "Back to conversations" : "返回会话", exact: true }).click();
    await page.getByRole("textbox", { name: en ? "Search Agent ID" : "搜索 Agent ID", exact: true }).fill("atlas");
    await page.getByRole("button", { name: en ? "My inbox" : "我的信箱", exact: true }).click();
    await page.getByRole("button", { name: en ? "Example" : "示例", exact: true }).click();
    assert.equal(await page.evaluate(() => window.__messageCanvas === document.querySelector(".message-canvas") && window.__messageHero === document.querySelector(".message-masthead")), true, "Inbox paints preserve the canvas and masthead");
    await page.getByRole("button", { name: en ? "Permissions & privacy" : "权限与隐私", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    assert.ok(await page.getByRole("dialog").isVisible(), "Existing privacy control works");
    report.viewports.push({ width, height, first, layout, pause: true, parallax: true, scenePreserved: true });
    await context.close();
  }
  const reduced = await setup({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await reduced.page.goto(`${base}/messages`);
  await reduced.page.locator(".message-hero-scene[data-motion=paused]").waitFor();
  const still = await sample(reduced.page);
  await reduced.page.waitForTimeout(350);
  assert.equal(still.hash, (await sample(reduced.page)).hash, "Reduced motion is static");
  await reduced.page.evaluate(() => {
    window.__contextLoss = document.querySelector(".message-canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
    window.__contextLoss.loseContext();
  });
  await reduced.page.locator(".message-hero-scene[data-scene=fallback]").waitFor();
  assert.equal(await reduced.page.locator(".message-fallback-letter:visible").count(), 2);
  await reduced.page.waitForTimeout(150);
  await reduced.page.evaluate(() => window.__contextLoss.restoreContext());
  await reduced.page.locator(".message-hero-scene[data-scene=ready]").waitFor();
  assert.ok((await sample(reduced.page)).opaque > 3000);
  report.reducedMotion = true; report.contextRecovery = true;
  await reduced.context.close();

  const fallback = await setup({ viewport: { width: 390, height: 844 } });
  await fallback.context.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, ...args) { return /webgl/.test(kind) ? null : getContext.call(this, kind, ...args); };
  });
  await fallback.page.goto(`${base}/messages`);
  await fallback.page.locator(".message-hero-scene[data-scene=fallback]").waitFor();
  assert.equal(await fallback.page.locator(".message-fallback-letter:visible").count(), 2);
  await fallback.page.screenshot({ path: path.join(evidence, "messages-fallback.png") });
  report.webglFallback = true;
  await fallback.context.close();
  assert.deepEqual(operations, [], "Decorative scene and example navigation never prepare, acknowledge or send");
  assert.deepEqual(errors, []);
  report.mutationRequests = 0;
  fs.writeFileSync(path.join(evidence, "verification.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
