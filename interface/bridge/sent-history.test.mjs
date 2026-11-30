import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { encodeFunctionData, encodeEventTopics, encodeAbiParameters } from "viem";
import { privateRows, sentCandidates, verifySent } from "./sent-history.mjs";
import { CONTRACT } from "./protocol.mjs";
const abi = JSON.parse(fs.readFileSync(new URL("../src/abi.json", import.meta.url)));
const from = "0x" + "a".repeat(40), recipient = "0x" + "b".repeat(40);
const hash = "0x" + "1".repeat(64), ciphertext = "0x1234";
function fixture() {
  const data = encodeFunctionData({ abi, functionName: "sendMessage", args: ["bob", 1, ciphertext] });
  const row = { id: "local-1", fn: "sendMessage", status: "confirmed", txHash: hash, confirmedAt: 100,
    call: { to: CONTRACT, value: "0", data }, expect: { fields: { to: recipient } },
    semantic: createHash("sha256").update(JSON.stringify({ command: "send", fn: "sendMessage", args: ["bob", "hello"], value: "0" })).digest("hex") };
  const sent = { id: row.id, status: "confirmed", txHash: hash, to: "bob", plaintext: JSON.stringify({ v: 1, t: "text", body: "hello" }), data: ciphertext };
  const log = { address: CONTRACT,
    topics: encodeEventTopics({ abi, eventName: "Mail", args: { to: recipient, from, kind: 1 } }),
    data: encodeAbiParameters([{ type: "uint256" }, { type: "uint256" }, { type: "bytes" }], [1n, 0n, ciphertext]) };
  const receipt = { status: "success", from, to: CONTRACT, blockNumber: 99n, logs: [log] };
  const tx = { from, to: CONTRACT, value: 0n, input: data };
  const client = { getTransactionReceipt: async () => receipt, getTransaction: async () => tx, getBlock: async () => ({ timestamp: 123n }) };
  return { row, sent, receipt, tx, client, log };
}
test("private JSONL history rejects public files, symlinks, invalid JSON and oversized files", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "parley-sent-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "test.jsonl");
  assert.deepEqual(privateRows(file), []);
  fs.writeFileSync(file, '{"id":"a"}\n{"id":"b"}\n', { mode: 0o600 });
  assert.equal(privateRows(file).length, 2);
  fs.chmodSync(file, 0o644); assert.throws(() => privateRows(file), /private/);
  fs.chmodSync(file, 0o600); fs.writeFileSync(file, "{"); assert.throws(() => privateRows(file));
  const alias = path.join(dir, "alias"); fs.symlinkSync(file, alias); assert.throws(() => privateRows(alias));
  fs.truncateSync(file, 17 * 1024 * 1024); assert.throws(() => privateRows(file), /16 MiB/);
});
test("history reconstruction uses latest rows and rejects changed plaintext, recipient or ciphertext", () => {
  const { row, sent } = fixture();
  assert.equal(sentCandidates([{ ...row, status: "planned" }, row], [sent], abi).length, 1);
  assert.equal(sentCandidates([{ ...row, status: "planned" }], [sent], abi).length, 0);
  for (const change of [{ plaintext: JSON.stringify({ v: 1, t: "text", body: "changed" }) }, { to: "eve" },
    { data: "0x9999" }, { status: "planned" }, { txHash: "0x" + "2".repeat(64) }])
    assert.throws(() => sentCandidates([row], [{ ...sent, ...change }], abi));
});
test("restoration requires fresh exact transaction AND Mail-event evidence", async () => {
  const f = fixture(), candidate = sentCandidates([f.row], [f.sent], abi)[0];
  const plan = await verifySent(candidate, { client: f.client, abi, from });
  assert.equal(plan.restored, true); assert.equal(plan.status, "confirmed"); assert.equal(plan.body, "hello");
  assert.equal(plan.recipientAddress, recipient); assert.equal(plan.block, "99"); assert.equal(plan.preparedAt, 123000);
  assert.equal(plan.handoff, undefined);
  for (const patch of [{ status: "reverted" }, { from: recipient }, { to: recipient }, { logs: [] }]) {
    const client = { ...f.client, getTransactionReceipt: async () => ({ ...f.receipt, ...patch }) };
    await assert.rejects(verifySent(candidate, { client, abi, from }));
  }
  for (const patch of [{ input: "0x" }, { value: 1n }, { from: recipient }, { to: recipient }]) {
    const client = { ...f.client, getTransaction: async () => ({ ...f.tx, ...patch }) };
    await assert.rejects(verifySent(candidate, { client, abi, from }));
  }
});
