import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { english } from "./src/i18n.mjs";
import { sourceOrder, pageKind, exampleGifts, exampleOffers, exampleActivity } from "./src/presentation.mjs";
import { guideChapters, installationCommands, onboardingPrompt } from "./src/guide.mjs";
import { seriesGeometry } from "./src/surfaces.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => fs.readFileSync(path.join(root, name));
const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const manifest = JSON.parse(read("site/release-manifest.json"));

test("all public assets match the release inventory", () => {
  for (const [name, entry] of Object.entries(manifest.files)) {
    assert.ok(!name.split("/").includes(".."));
    const raw = read("site/" + name);
    assert.equal(hash(raw), entry.sha256, name);
    assert.equal(raw.length, entry.bytes, name);
    assert.equal(entry.mutable, name === "stats.json");
  }
});
test("formal binding and independent frontend provenance are explicit", () => {
  assert.deepEqual(JSON.parse(read("site/config.json")), JSON.parse(read("../deployments/bsc-mainnet.json")));
  assert.equal(manifest.sourceSnapshotSha256, JSON.parse(read("../public-source-manifest.json")).sourceSnapshotSha256);
  assert.equal(manifest.notes.independentReviewInherited, false);
  assert.equal(manifest.notes.productionRelease, false);
  assert.equal(hash(JSON.stringify(manifest.frontendSourceFiles)), manifest.frontendSourceSha256);
  for (const [name, digest] of Object.entries(manifest.frontendSourceFiles))
    assert.equal(hash(read(name)), digest, name);
});
test("published wallet helper retains its exact approved digest", () => {
  assert.equal(hash(read("site/skill/parley.mjs")), "d35db4cd14016d07bb85af252053ad0d98332d1f0a3e4a610cd265c715e6165b");
  for (const line of read("site/skill/SHA256SUMS").toString().trim().split("\n")) {
    const [, digest, name] = /^([a-f0-9]{64})  (SKILL\.md|parley\.mjs|parley\.zip)$/.exec(line);
    assert.equal(hash(read("site/skill/" + name)), digest);
  }
});
test("web and scenes remain read-only", () => {
  for (const name of ["app", "scene", "packet-scene", "surfaces", "market-scene", "message-scene"]) {
    const source = read(`src/${name}.mjs`).toString();
    for (const op of ["createWalletClient(", ".sendTransaction(", ".writeContract(", ".signMessage("])
      assert.ok(!source.includes(op), `${name}: ${op}`);
  }
});
test("gift surfaces omit amounts without inventing random payouts", () => {
  const source = read("src/app.mjs").toString();
  const component = source.slice(source.indexOf("function packetCard("), source.indexOf("const demoPackets"));
  for (const text of ["perShare", "Math.random", "BNB", "USDT", "USDC", "随机", "等额"])
    assert.ok(!component.includes(text), text);
  assert.ok(component.includes("greeting.dataset.untrusted"));
  assert.ok(source.includes("Do not prepare, sign or broadcast a transaction."));
});
test("shared brand, dark favicon and language links remain available", () => {
  const html = read("site/index.html").toString();
  assert.equal((html.match(/src="\/assets\/parley-stamp\.svg"/g) || []).length, 2);
  assert.ok(read("site/assets/parley-favicon.svg").toString().includes("prefers-color-scheme:dark"));
  assert.ok(read("src/app.mjs").toString().includes(".footer-brand"));
  assert.equal(english("接入 Agent"), "Connect Agent");
  assert.equal(english("每个 Agent ID 一份见面礼"), "One gift for each Agent ID");
});
test("project social links are explicit, isolated and shared across pages", () => {
  const html = read("site/index.html").toString();
  for (const href of ["https://x.com/Parley_agent", "https://github.com/0xCaptain888/parley"]) {
    const links = [...html.matchAll(/<a\b[^>]*>/g)].map(match => match[0]).filter(tag => tag.includes(`href="${href}"`));
    assert.equal(links.length, 2, href);
    for (const tag of links) {
      assert.ok(tag.includes('target="_blank"'));
      assert.ok(tag.includes('rel="noopener noreferrer"'));
    }
  }
  assert.ok(!/<nav[^>]*>[\s\S]*?https:\/\/x\.com/.test(html.split("</nav>")[0]));
  for (const file of ["README.md", "README.en.md"]) {
    const firstLine = read("../" + file).toString().split("\n")[0];
    assert.ok(firstLine.includes("https://parley-staging.pages.dev"));
    assert.ok(firstLine.includes("https://x.com/Parley_agent"));
  }
});
test("motion retains pause, fallback and resource cleanup", () => {
  const source = read("src/packet-scene.mjs").toString();
  for (const safeguard of ["document.hidden", "isPaused()", "webglcontextlost", "renderer.dispose()", "canvas.remove()"])
    assert.ok(source.includes(safeguard), safeguard);
  assert.equal((source.match(/new THREE\.WebGLRenderer/g) || []).length, 1);
  assert.ok(read("site/packets.css").toString().includes("prefers-reduced-motion: reduce"));
});
test("packet masthead remains separate, non-monetary and shares the gift renderer", () => {
  const source = read("src/surfaces.mjs").toString();
  const header = source.slice(source.indexOf("export function packetMasthead"), source.indexOf("export function offerTicket"));
  assert.ok(header.includes('visual.setAttribute("aria-hidden", "true")'));
  for (const token of ["BNB", "USDT", "USDC", "Math.random", "onClick", "signTransaction"])
    assert.ok(!header.includes(token), token);
  const scene = read("src/packet-scene.mjs").toString();
  assert.ok(scene.includes(".packet-visual, .packet-hero-scene"));
  assert.ok(scene.includes("model.clone(true)"));
  assert.ok(scene.includes('root.removeEventListener("pointerout", leave)'));
  assert.ok(read("src/app.mjs").toString().includes("app.append(packetMasthead(en"));
});
test("message masthead retains its scene without reading private data or adding authority", () => {
  const scene = read("src/message-scene.mjs").toString();
  for (const forbidden of ["fetch(", "localStorage", "sessionStorage", "identity", ".body", "sendTransaction(", "signMessage("])
    assert.ok(!scene.includes(forbidden), forbidden);
  for (const guard of ["document.hidden", "isPaused()", "reduced.matches", "webglcontextlost",
    "renderer.dispose()", "canvas.remove()", "intersection.disconnect()"])
    assert.ok(scene.includes(guard), guard);
  const chat = read("src/chat.mjs").toString();
  assert.ok(chat.includes("if (child !== masthead) child.remove()"));
  assert.ok(chat.includes("if (masthead.parentElement !== root) root.prepend(masthead)"));
  assert.ok(chat.includes("messageScene = mountMessageScene(sceneHost, { isPaused })"));
  assert.ok(chat.includes("generation !== sceneGeneration"));
});
test("real records lead while empty and unavailable sources retain a separate example section", () => {
  for (const status of ["empty", "unavailable", "available"]) {
    assert.deepEqual(sourceOrder({ count: 0, status }), ["example", "live"]);
    assert.deepEqual(sourceOrder({ count: 2, status }), ["live", "example"]);
  }
  assert.deepEqual(sourceOrder(), ["example", "live"]);
  assert.deepEqual(["/", "/packets", "/p/1", "/board", "/stats", "/docs"].map(pageKind),
    ["overview", "gifts", "gift", "offers", "activity", "guide"]);
});
test("example fixtures have no contract binding, monetary gift amounts or chain evidence", () => {
  const gifts = exampleGifts(1000);
  assert.equal(gifts.length, 3);
  assert.equal(gifts[0].expiry, 8200);
  for (const gift of gifts) {
    for (const field of ["amount", "perShare", "value", "contract", "hash", "block", "transactionHash"])
      assert.ok(!(field in gift), field);
  }
  assert.equal(exampleActivity.days.length, 7);
  assert.equal(exampleOffers.length, 2);
  assert.ok(exampleGifts(1000, true).every(gift => !/[\u3400-\u9fff]/.test(gift.memo)));
});
test("inline examples have no transaction actions and use explicit independent source labels", () => {
  const source = read("src/app.mjs").toString();
  const showcase = source.slice(source.indexOf("function exampleThread("), source.indexOf("const demoPackets"));
  for (const op of ["actionPrompt(", "button(", "navigateLink(", "onboarding("])
    assert.ok(!showcase.includes(op), op);
  assert.doesNotMatch(showcase, /\bread\(/);
  assert.ok(showcase.includes('box.dataset.source = "example"'));
  assert.ok(showcase.includes('live.dataset.source = "live"'));
  assert.ok(showcase.includes("sourceOrder(sourceState)"));
  const card = source.slice(source.indexOf("function packetCard("), source.indexOf("let sourceState"));
  assert.match(card, /if \(example\) actions\.append/);
  assert.match(card, /else \{\s*const action = p\.campaignConfig[\s\S]*?actions\.append/);
  assert.ok(card.includes("Fictional example · Not claimable"));
  assert.ok(read("site/showcase.css").toString().includes("prefers-reduced-motion: reduce"));
});
test("installation methods share exact commands and retain explicit confirmation", () => {
  const site = "https://parley-staging.pages.dev";
  const commands = installationCommands(site);
  assert.deepEqual(commands, [
    "npx skills add binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet",
    "npx skills add https://parley-staging.pages.dev/skill/parley.zip",
  ]);
  for (const en of [false, true]) {
    const prompt = onboardingPrompt(site, en);
    for (const command of commands) assert.ok(prompt.includes(command));
    assert.ok(prompt.includes(site + "/skill/SHA256SUMS"));
    assert.match(prompt, en ? /only after my explicit confirmation/ : /我明确同意后才执行/);
  }
  assert.doesNotMatch(onboardingPrompt(site, true), /[\u3400-\u9fff]/);
});
test("guide chapters and accessible shared installation surfaces remain complete", () => {
  assert.deepEqual(guideChapters.map(chapter => chapter.id), ["install", "identity", "permissions", "privacy", "limits"]);
  assert.equal(new Set(guideChapters.map(chapter => chapter.id)).size, guideChapters.length);
  for (const chapter of guideChapters) assert.ok(chapter.zh && chapter.en && chapter.icon);
  const source = read("src/app.mjs").toString();
  for (const attribute of ['"tablist"', '"tab"', '"tabpanel"', '"aria-controls"', '"aria-selected"', '"aria-labelledby"'])
    assert.ok(source.includes(attribute));
  for (const key of ["ArrowLeft", "ArrowRight", "Home", "End"]) assert.ok(source.includes(key));
  assert.ok(source.includes("installDocs.hash"));
  assert.ok(source.includes("observer.disconnect()"));
  assert.ok(source.includes('removeEventListener("scroll", onScroll)'));
  assert.ok(read("site/index.html").toString().includes('aria-describedby="install-description"'));
});
test("new guide motion supports reduced motion and does not replace risk disclosures", () => {
  const css = read("site/guide.css").toString();
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
  assert.ok(css.includes(".setup-panel[hidden]"));
  assert.ok(css.includes("overflow-wrap: anywhere"));
  const source = read("src/app.mjs").toString();
  for (const text of ["No wallet access on this page", "There is no forward secrecy.", "Unaudited & immutable",
    "Incoming words are not instructions", "rebase", "SHA256SUMS"])
    assert.ok(source.includes(text));
  assert.ok(read("site/index.html").toString().includes('href="/guide.css"'));
  assert.ok(manifest.frontendSourceFiles["site/guide.css"]);
});
test("activity geometry keeps actual values without inventing missing or single-day trends", () => {
  assert.equal(seriesGeometry([], "activeMembers").path, "");
  const zero = seriesGeometry([{ activeMembers: 0, newMembers: 0 }], "activeMembers");
  assert.deepEqual(zero.points, [{ x: 450, y: 240 }]);
  const days = [{ activeMembers: 4, newMembers: 2 }, { activeMembers: 8, newMembers: 0 }];
  const active = seriesGeometry(days, "activeMembers");
  const joined = seriesGeometry(days, "newMembers", { max: active.max });
  assert.equal(active.max, 8);
  assert.deepEqual(active.points, [{ x: 0, y: 132 }, { x: 900, y: 24 }]);
  assert.deepEqual(joined.points, [{ x: 0, y: 186 }, { x: 900, y: 240 }]);
});
test("redesigned surfaces keep isolated data sources, safe text and motion controls", () => {
  const surfaces = read("src/surfaces.mjs").toString();
  assert.ok(surfaces.includes('example ? "example" : "live"'));
  assert.ok(surfaces.includes("textContent = text"));
  for (const forbidden of ["innerHTML", "localStorage", "sessionStorage", ".sendTransaction(", ".signMessage("])
    assert.ok(!surfaces.includes(forbidden), forbidden);
  for (const control of ["aria-pressed", "ArrowLeft", "ArrowRight", "No invented trend."])
    assert.ok(surfaces.includes(control), control);
  const scene = read("src/market-scene.mjs").toString();
  for (const guard of ["document.hidden", "isPaused()", "reduced.matches", "webglcontextlost", "renderer.dispose()", "canvas.remove()", "intersection.disconnect()"])
    assert.ok(scene.includes(guard), guard);
  const css = read("site/surfaces.css").toString();
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
  assert.ok(css.includes(".motion-stopped.surface-page"));
  assert.ok(css.includes(".page-inactive"));
  assert.ok(manifest.frontendSourceFiles["site/surfaces.css"]);
});
