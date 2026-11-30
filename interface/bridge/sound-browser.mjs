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
const evidence = path.resolve(root, "../../evidence/packet-recorded-music-20261130");
fs.mkdirSync(evidence, { recursive: true });
const server = http.createServer(staticHandler);
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const errors = [], report = { network: "All external traffic blocked; all chat responses synthetic.", viewports: [], audio: {} };
async function instrument(context) {
  await context.addInitScript(() => {
    const Native = window.AudioContext;
    window.__soundTest = { contexts: [], notes: [], tracks: [] };
    window.AudioContext = class extends Native {
      constructor(...args) { super(...args); window.__soundTest.contexts.push(this); }
      createOscillator() {
        const oscillator = super.createOscillator(), start = oscillator.start.bind(oscillator);
        oscillator.start = at => { window.__soundTest.notes.push({ frequency: oscillator.frequency.value, at }); return start(at); };
        return oscillator;
      }
      createMediaElementSource(element) {
        window.__soundTest.tracks.push(element);
        return super.createMediaElementSource(element);
      }
    };
  });
}
const pixels = page => page.evaluate(() => {
  const source = document.querySelector(".packet-renderer"), out = document.createElement("canvas");
  out.width = source.width; out.height = source.height;
  const context = out.getContext("2d"); context.drawImage(source, 0, 0);
  const data = context.getImageData(0, 0, out.width, out.height).data;
  let red = 0, hash = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 128 && data[i] > 100 && data[i] > data[i + 1] * 1.35) red++;
    if (i % 68 === 0) hash = (Math.imul(hash, 31) + data[i] + data[i + 1] * 3 + data[i + 3]) | 0;
  }
  return { red, hash };
});
try {
  for (const [width, height, en] of [[1440, 1000, false], [390, 844, true], [320, 740, false]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await instrument(context);
    await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage(); page.on("pageerror", error => errors.push(error.message));
    const musicRequests = [];
    page.on("request", request => { if (request.url().endsWith(".mp3")) musicRequests.push(request.url()); });
    await page.goto(`${base}/packets${en ? "?lang=en" : ""}`);
    await page.locator(".packet-renderer").waitFor();
    await page.waitForTimeout(900);
    assert.equal(await page.locator(".showcase .packet").count(), 3);
    await page.screenshot({ path: path.join(evidence, `packets-${width}.png`) });
    await page.locator(".showcase .packet-visual").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const before = await pixels(page);
    await page.waitForTimeout(650);
    const after = await pixels(page);
    assert.ok(before.red > 1500, `Visible red 3D envelope at ${width}`);
    assert.notEqual(before.hash, after.hash, `Animation changes pixels at ${width}`);
    assert.equal(await page.evaluate(() => window.__soundTest.contexts.length), 0, "No autoplay context");
    assert.equal(musicRequests.length, 0, "No background music download before consent");
    await page.getByRole("button", { name: en ? "Sound & music" : "声音与音乐", exact: true }).click();
    const panel = page.locator("#sound-panel");
    const bounds = await panel.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, "Sound panel fits viewport");
    await page.screenshot({ path: path.join(evidence, `sound-controls-${width}.png`) });
    await panel.getByRole("switch", { name: en ? "Enable sound" : "开启声音", exact: true }).check();
    await page.waitForFunction(() => window.__soundTest.contexts[0]?.state === "running" && window.__soundTest.tracks[0]?.currentTime > 0.1);
    assert.equal(await page.evaluate(() => window.__soundTest.tracks[0].loop), true, "Full arrangement loops");
    assert.ok(musicRequests.length > 0, "Music is fetched from local assets after consent");
    assert.equal(await page.evaluate(() => window.__soundTest.notes.length), 0, "Old background synthesizer removed");
    await panel.getByRole("switch", { name: en ? "Background music" : "背景音乐", exact: true }).uncheck();
    assert.equal(await page.evaluate(() => window.__soundTest.tracks[0].paused), true, "Music pauses independently");
    const notes = await page.evaluate(() => window.__soundTest.notes.length);
    await panel.getByRole("button", { name: en ? "Close" : "关闭", exact: true }).click();
    const visual = page.locator(".showcase .packet-visual").first();
    await visual.click(); await page.waitForTimeout(600);
    assert.equal(await visual.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => window.__soundTest.notes.length), notes + 6, "Envelope opening sound");
    await visual.click();
    assert.equal(await page.evaluate(() => window.__soundTest.notes.length), notes + 6, "Closing is silent");
    await page.getByRole("button", { name: en ? "Sound & music" : "声音与音乐", exact: true }).click();
    await panel.getByRole("switch", { name: en ? "Gift & message sounds" : "红包与私信音效", exact: true }).uncheck();
    await panel.getByRole("button", { name: en ? "Close" : "关闭", exact: true }).click();
    await visual.click();
    assert.equal(await page.evaluate(() => window.__soundTest.notes.length), notes + 6, "Effects switch mutes opening");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "No horizontal overflow");
    const headerOverlaps = await page.evaluate(() => {
      const brand = document.querySelector(".brand").getBoundingClientRect();
      const actions = document.querySelector(".topbar-actions").getBoundingClientRect();
      return brand.right > actions.left;
    });
    assert.equal(headerOverlaps, false, `Header fits at ${width}`);
    await page.screenshot({ path: path.join(evidence, `packets-open-${width}.png`) });
    await page.locator(".global-motion").click();
    await visual.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
    const pausedA = await pixels(page); await page.waitForTimeout(350); const pausedB = await pixels(page);
    assert.equal(pausedA.hash, pausedB.hash, "Pause freezes visual movement");
    await visual.click(); await page.waitForTimeout(100);
    const closed = await pixels(page);
    assert.notEqual(closed.hash, pausedB.hash, "Envelope still opens/closes explicitly when motion is paused");
    report.viewports.push({ width, height, before, after, overflow: false, giftSound: true, pause: true });
    await context.close();
  }
  // A deliberately stalled RPC must not postpone the gift scene.
  const slow = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await slow.route("**/*", route => new URL(route.request().url()).origin === base
    ? route.continue() : new Promise(resolve => setTimeout(() => { route.abort().catch(() => {}); resolve(); }, 6000)));
  const slowPage = await slow.newPage();
  await slowPage.goto(`${base}/packets`);
  await slowPage.locator(".packet-renderer").waitFor({ timeout: 3000 });
  assert.equal(await slowPage.locator(".live-region").getAttribute("data-status"), "loading");
  report.immediateSceneDuringRpc = true;
  await slow.close();

  const refreshContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  let chainReads = 0;
  await refreshContext.route("**/*", async route => {
    if (new URL(route.request().url()).origin === base) return route.continue();
    const response = request => {
      if (request.method === "eth_chainId") chainReads++;
      return { id: request.id, jsonrpc: "2.0", result: request.method === "eth_chainId" ? "0x38" : "0x" + "0".repeat(64) };
    };
    const request = route.request().postDataJSON();
    return route.fulfill({ contentType: "application/json", body: JSON.stringify(Array.isArray(request) ? request.map(response) : response(request)) });
  });
  const refreshPage = await refreshContext.newPage();
  await refreshPage.clock.install();
  await refreshPage.goto(`${base}/packets`);
  await refreshPage.locator(".live-region[data-status=empty]").waitFor();
  await refreshPage.locator(".packet-renderer").waitFor();
  await refreshPage.evaluate(() => {
    window.__originalScene = document.querySelector(".packet-renderer");
    window.__originalGift = document.querySelector(".packet-visual");
  });
  await refreshPage.locator(".packet-visual").first().click();
  await refreshPage.locator("#refresh").click();
  await refreshPage.waitForFunction(() => !document.querySelector("#refresh").disabled);
  await refreshPage.clock.fastForward(16000);
  await refreshPage.waitForFunction(() => !document.querySelector("#refresh").disabled);
  assert.ok(chainReads >= 3, "Initial, manual and scheduled chain checks executed");
  assert.equal(await refreshPage.evaluate(() => window.__originalScene === document.querySelector(".packet-renderer")
    && window.__originalGift === document.querySelector(".packet-visual")
    && window.__originalGift.dataset.open === "true"), true, "Refresh preserves scene, example cards and open state");
  assert.equal(await refreshPage.locator(".global-motion").getAttribute("aria-pressed"), "true", "Reduced-motion starts paused");
  report.refreshPreservesScene = true; report.reducedMotion = true;
  await refreshContext.close();

  const chat = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await instrument(chat);
  let total = 1;
  const calls = [];
  await chat.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (!url.pathname.startsWith("/api/chat")) return route.continue();
    const op = url.pathname.split("/").at(-1); calls.push(op);
    const data = {
      chat: { service: "parley-local-agent", protocol: 1, workflowVersion: 1, signing: false, testOnly: false },
      session: { ok: true, csrf: "synthetic-only", expiresAt: Date.now() + 600000 },
      status: { ok: true, name: "test.ai", chainId: 56, address: "0x" + "a".repeat(40), mailboxOpen: true, hasAgentId: true },
      history: { ok: true, total, acked: 0, before: null, items: Array.from({ length: total }, (_, index) =>
        ({ index, from: "synthetic.ai", senderAddress: "0x" + "b".repeat(40), kind: 1, time: 1800000000 + index })) },
      outbox: { ok: true, plans: [] },
    }[op];
    await route.fulfill({ status: data ? 200 : 400, contentType: "application/json", body: JSON.stringify(data || { ok: false }) });
  });
  const page = await chat.newPage(); page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${base}/messages`);
  await page.waitForFunction(() => document.querySelector(".chat-root")?.textContent.includes("test.ai"));
  await page.getByRole("button", { name: "声音与音乐", exact: true }).click();
  const panel = page.locator("#sound-panel");
  await panel.getByRole("switch", { name: "背景音乐", exact: true }).uncheck();
  await panel.getByRole("switch", { name: "开启声音", exact: true }).check();
  await page.waitForFunction(() => window.__soundTest.contexts[0]?.state === "running");
  await panel.getByRole("button", { name: "关闭", exact: true }).click();
  assert.equal(await page.evaluate(() => window.__soundTest.notes.length), 0, "Initial inbox is silent");
  total = 2;
  await page.locator("#refresh").click();
  await page.waitForFunction(() => window.__soundTest.notes.length === 2);
  await page.locator("#refresh").click(); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__soundTest.notes.length), 2, "Refresh does not replay cue");
  assert.ok(calls.every(op => ["chat", "session", "status", "history", "outbox"].includes(op)), "No ack/read/prepare/sign/broadcast");
  report.incoming = { firstLoadSilent: true, newMessageNotes: 2, duplicateSilent: true, calls };
  await chat.close();

  const offlinePage = await browser.newPage();
  await offlinePage.route("**/test-sound-engine.mjs", route => route.fulfill({
    contentType: "application/javascript", body: fs.readFileSync(path.join(root, "src/sound.mjs"), "utf8") }));
  await offlinePage.goto(base + "/docs?demo=1");
  report.audio = await offlinePage.evaluate(async () => {
    const { createSound } = await import("/test-sound-engine.mjs");
    const results = {};
    for (const kind of ["music", "gift", "message"]) {
      const offline = new OfflineAudioContext(2, 44100 * 8, 44100);
      const context = new Proxy(offline, { set(target, key, value) { return Reflect.set(target, key, value, target); }, get(target, key) {
        if (key === "state") return "running";
        if (["resume", "suspend", "close"].includes(key)) return async () => {};
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      } });
      let sound, duration;
      if (kind === "music") {
        const raw = await fetch("/assets/parley-bgm-wednesday-night.mp3").then(response => response.arrayBuffer());
        const track = await offline.decodeAudioData(raw);
        duration = track.duration;
        const source = offline.createBufferSource(), gain = offline.createGain();
        source.buffer = track; gain.gain.value = 0.5 * 0.65 * 0.6;
        source.connect(gain); gain.connect(offline.destination); source.start();
      } else {
        sound = createSound({ contextFactory: () => context, preferences: { music: false, volume: 0.5 },
          hidden: () => false });
        await sound.enable(); sound.effect(kind);
      }
      const buffer = await offline.startRendering(), data = buffer.getChannelData(0);
      let peak = 0, power = 0, active = 0;
      for (const value of data) { peak = Math.max(peak, Math.abs(value)); power += value * value; if (Math.abs(value) > 0.00001) active++; }
      results[kind] = { peak, rms: Math.sqrt(power / data.length), active, ...(duration ? { duration } : {}) };
      sound?.dispose();
    }
    return results;
  });
  for (const [kind, audio] of Object.entries(report.audio)) {
    assert.ok(audio.peak > 0.001 && audio.peak < 0.95, `${kind} renders non-silent unclipped audio`);
    assert.ok(audio.active > 1000);
  }
  assert.ok(report.audio.music.active > report.audio.gift.active * 2, "Background is a sustained composition");
  assert.ok(report.audio.music.duration > 170, "Recorded full arrangement, not the previous short generated loop");
  await offlinePage.close();
  assert.deepEqual(errors, []);
  fs.writeFileSync(path.join(evidence, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
