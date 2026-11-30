import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { decodeFunctionData, decodeEventLog, formatEther } from "viem";
import { CONTRACT, requireValue, handle, message } from "./protocol.mjs";

const same = (a, b) => typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
export function privateRows(file) {
  if (!fs.existsSync(file)) return [];
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const stat = fs.fstatSync(fd);
    requireValue(stat.isFile() && (stat.mode & 0o077) === 0 && (!process.getuid || stat.uid === process.getuid())
      && stat.size <= 16 * 1024 * 1024, "UNSAFE_STATE", "Outbox history must be private, regular and at most 16 MiB.", 503);
    const raw = fs.readFileSync(fd, "utf8");
    const after = fs.fstatSync(fd);
    requireValue(stat.size === after.size && stat.mtimeMs === after.mtimeMs, "STATE_BUSY", "Outbox changed during reading. Try again.", 409);
    return raw.split("\n").filter(Boolean).map(line => {
      const value = JSON.parse(line);
      requireValue(value && typeof value === "object" && !Array.isArray(value), "UNSAFE_STATE", "Invalid outbox history.", 503);
      return value;
    });
  } finally { if (fd !== undefined) fs.closeSync(fd); }
}
export function sentCandidates(ledgerRows, outboxRows, abi) {
  const ledger = new Map(ledgerRows.map(row => [row.id, row]));
  const outbox = new Map(outboxRows.map(row => [row.id, row]));
  const result = [];
  for (const row of ledger.values()) {
    if (row.fn !== "sendMessage" || row.status !== "confirmed" || !/^0x[0-9a-f]{64}$/i.test(row.txHash || "")) continue;
    const sent = outbox.get(row.id);
    requireValue(sent && sent.status === "confirmed" && same(sent.txHash, row.txHash),
      "UNSAFE_STATE", "Confirmed message is missing its matching local outbox record.", 503);
    const payload = JSON.parse(sent.plaintext);
    requireValue(payload.v === 1 && payload.t === "text" && message(payload.body) === payload.body,
      "UNSAFE_STATE", "Invalid outgoing message payload.", 503);
    const to = handle(sent.to);
    const call = row.call, decoded = decodeFunctionData({ abi, data: call.data });
    requireValue(same(call.to, CONTRACT) && decoded.functionName === "sendMessage" && handle(decoded.args[0]) === to
      && Number(decoded.args[1]) === 1 && same(decoded.args[2], sent.data),
    "UNSAFE_STATE", "Outgoing message does not match its local plan.", 503);
    const semantic = createHash("sha256").update(JSON.stringify({
      command: "send", fn: "sendMessage", args: [to.replace(/\.ai$/, ""), payload.body], value: String(call.value),
    })).digest("hex");
    requireValue(row.semantic === semantic, "UNSAFE_STATE", "Outgoing plaintext does not match its local semantic checksum.", 503);
    result.push({ row, to, body: payload.body, data: decoded.args[2] });
  }
  return result.sort((a, b) => b.row.confirmedAt - a.row.confirmedAt);
}
export async function verifySent(candidate, { client, abi, from }) {
  const { row, to, body, data } = candidate;
  const receipt = await client.getTransactionReceipt({ hash: row.txHash });
  const tx = await client.getTransaction({ hash: row.txHash });
  requireValue(receipt.status === "success" && same(receipt.from, from) && same(receipt.to, CONTRACT)
    && same(tx.from, from) && same(tx.to, CONTRACT) && same(tx.input, row.call.data) && BigInt(tx.value) === BigInt(row.call.value),
  "UNMATCHED_RECEIPT", "Historical outgoing transaction did not match the local plan.", 422);
  let event;
  for (const log of receipt.logs) {
    if (!same(log.address, CONTRACT)) continue;
    try {
      const decoded = decodeEventLog({ abi, topics: log.topics, data: log.data });
      if (decoded.eventName === "Mail" && same(decoded.args.from, from) && Number(decoded.args.kind) === 1
        && same(decoded.args.data, data) && same(decoded.args.to, row.expect?.fields?.to)) event = decoded;
    } catch { /* Other contract events are not message evidence. */ }
  }
  requireValue(event, "UNMATCHED_RECEIPT", "Historical outgoing Mail event did not match.", 422);
  const block = await client.getBlock({ blockNumber: receipt.blockNumber });
  return { planId: row.id, to, body, status: "confirmed", restored: true,
    recipientAddress: event.args.to.toLowerCase(), txHash: row.txHash, block: receipt.blockNumber.toString(),
    preparedAt: Number(block.timestamp) * 1000, postage: formatEther(BigInt(row.call.value)) };
}
export async function sentHistory({ dir, client, abi, from, offset = 0 }) {
  requireValue(!fs.existsSync(path.join(dir, ".lock")), "STATE_BUSY", "Another helper command is using local state. Try again later.", 409);
  requireValue(await client.getChainId() === 56, "CHAIN_MISMATCH", "RPC chain mismatch.", 503);
  const candidates = sentCandidates(privateRows(path.join(dir, "ledger.jsonl")), privateRows(path.join(dir, "outbox.jsonl")), abi);
  const end = Math.min(offset + 15, candidates.length), plans = [];
  for (const candidate of candidates.slice(offset, end)) plans.push(await verifySent(candidate, { client, abi, from }));
  return { plans, total: candidates.length, before: end < candidates.length ? end : null };
}
