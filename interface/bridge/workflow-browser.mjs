import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { parseEnvelope } from "../src/collaboration.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/Users/lyh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright")); }
const root = fileURLToPath(new URL("../", import.meta.url));
const output = process.env.PARLEY_BROWSER_OUTPUT || path.join(os.tmpdir(), "parley-workflow-browser");
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const findings = [];
try {
  for (const [width, en] of [[1440, false], [390, true]]) {
    const port = 4195;
    const child = spawn(process.execPath, ["bridge/ui-fixture.mjs"], {
      cwd: root, env: { ...process.env, PARLEY_UI_TEST_PORT: String(port) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let context;
    try {
      const code = await new Promise((resolve, reject) => {
        let stdout = "", stderr = "";
        const timeout = setTimeout(() => reject(new Error("Synthetic fixture did not start.")), 10000);
        child.stderr.on("data", value => { stderr += value; });
        child.once("exit", () => { clearTimeout(timeout); reject(new Error(stderr || "Fixture exited.")); });
        child.stdout.on("data", value => {
          stdout += value;
          const match = stdout.match(/Synthetic pairing code: ([a-f0-9]+)/);
          if (match) { clearTimeout(timeout); resolve(match[1]); }
        });
      });
      context = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
      await context.route("**/*", route => new URL(route.request().url()).origin === `http://127.0.0.1:${port}`
        ? route.continue() : route.abort());
      const page = await context.newPage(), errors = [], operations = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("request", request => {
        const match = request.url().match(/\/api\/chat\/([^/?]+)/);
        if (match) operations.push(match[1]);
      });
      const t = (zh, english) => en ? english : zh;
      const button = name => page.getByRole("button", { name, exact: true });
      const dialog = page.getByRole("dialog");
      await page.goto(`http://127.0.0.1:${port}/messages${en ? "?lang=en" : ""}`);
      await button(t("配对 Agent", "Pair Agent")).first().click();
      await page.locator('input[name="pair-code"]').fill(code);
      await button(t("安全配对", "Pair securely")).click();
      await page.locator('[data-mail-index="0"]').waitFor();
      for (let index = 0; index < 5; index++) {
        await page.locator(`[data-mail-index="${index}"]`).getByRole("button", { name: t("本机解密", "Decrypt locally"), exact: true }).click();
      }
      if (width < 700) await button(t("返回会话", "Back to conversations")).click();
      await button(t("恢复已确认的历史发件", "Restore confirmed sent history")).click();
      if (width < 700) await page.locator(".chat-conversation").filter({ hasText: "testpeer.ai" }).click();
      const openTask = async () => {
        await page.locator(".workspace-toolbar").getByRole("button", { name: t("协作任务", "Collaborations"), exact: true }).click();
        await dialog.getByRole("button").filter({ hasText: "TEST ONLY · Deliver illustration" }).click();
      };
      await openTask();
      await button(t("Agent 续接", "Agent continuation")).click();
      assert.match(await dialog.textContent(), /Ready for the next task draft|可准备下一条任务消息/);
      const downloadEvent = page.waitForEvent("download");
      await button(t("下载交接 JSON", "Download handoff JSON")).click();
      const exported = JSON.parse(fs.readFileSync(await (await downloadEvent).path(), "utf8"));
      assert.equal(exported.type, "parley-agent-workflow");
      assert.equal(exported.stage, "ready");
      assert.equal(exported.testOnly, true);
      const input = dialog.getByLabel(t("检查已有交接 JSON", "Check an existing handoff JSON"), { exact: true });
      const check = button(t("与当前记录核对", "Check against current records"));
      await input.fill(JSON.stringify({ ...exported, permissions: { ...exported.permissions, sign: true } }));
      await check.click();
      assert.match(await dialog.textContent(), /differs from current evidence|当前证据不一致/);
      assert.equal(await button(t("接受任务", "Accept task")).count(), 0);
      await input.fill(JSON.stringify(exported)); await check.click();
      await page.screenshot({ path: path.join(output, `${width}-continuation.png`), fullPage: true });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.equal(await dialog.evaluate(el => el.scrollWidth > el.clientWidth + 1), false);
      await button(t("接受任务", "Accept task")).click();
      const draft = parseEnvelope(await page.locator('[name="chat-draft"]').inputValue());
      assert.equal(draft.s, "accepted"); assert.equal(draft.n, 1);
      assert.equal(operations.filter(op => op === "prepare").length, 0);
      assert.equal(operations.filter(op => op === "ack").length, 0);
      await button(t("准备发送", "Prepare message")).click();
      await dialog.locator(".chat-handoff").waitFor();
      const messageText = await dialog.locator(".chat-handoff").inputValue();
      assert.match(messageText, /"operation": "message.send"/);
      assert.match(messageText, /"version": 1/);
      await dialog.locator('input[placeholder^="0x"]').fill("0x" + "2".repeat(64));
      await button(t("核验回执", "Verify receipt")).click();
      await dialog.getByText(/UNMATCHED_RECEIPT/).waitFor();
      await dialog.locator('input[placeholder^="0x"]').fill("0x" + "1".repeat(64));
      await button(t("核验回执", "Verify receipt")).click();
      await dialog.getByText(/"verification": "synthetic-exact-plan"/).waitFor();
      assert.equal(await dialog.locator(".chat-handoff").count(), 0);
      await button(t("关闭", "Close")).click();
      await openTask(); await button(t("Agent 续接", "Agent continuation")).click();
      await dialog.getByLabel(t("检查已有交接 JSON", "Check an existing handoff JSON"), { exact: true }).fill(JSON.stringify(exported));
      await button(t("与当前记录核对", "Check against current records")).click();
      assert.match(await dialog.textContent(), /differs from current evidence|当前证据不一致/);
      await page.screenshot({ path: path.join(output, `${width}-stale-package-rejected.png`), fullPage: true });
      await button(t("关闭", "Close")).click();
      const business = page.locator('[data-mail-index="5"]');
      await business.getByRole("button", { name: t("核验业务状态", "Check business state"), exact: true }).click();
      await business.getByRole("button", { name: t("付款 · Agent", "Pay · Agent"), exact: true }).click();
      assert.match(await dialog.locator(".chat-handoff").inputValue(), /"operation": "business.act"/);
      assert.match(await dialog.locator(".chat-handoff").inputValue(), /"approveTokens": false/);
      assert.equal(operations.filter(op => op === "prepare").length, 1);
      assert.equal(operations.filter(op => op === "ack").length, 0);
      assert.deepEqual(errors, []);
      findings.push({ width, language: en ? "en" : "zh", syntheticOnly: true,
        exportedReadyTask: true, tamperRejected: true, draftOnly: true,
        exactPlanReceipt: true, stalePackageRejected: true, businessWorkflow: true,
        noHorizontalOverflow: true, pageErrors: errors });
    } finally {
      if (context) await context.close();
      if (child.exitCode === null) { child.kill("SIGTERM"); await once(child, "exit"); }
    }
  }
  fs.writeFileSync(path.join(output, "report.json"), JSON.stringify({
    at: new Date().toISOString(), realWalletUsed: false, signing: false, broadcasting: false, findings,
  }, null, 2) + "\n");
  console.log(`Workflow browser checks passed: ${findings.length} desktop/mobile/language flows. ${output}`);
} finally { await browser.close(); }
