import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { createPublicClient, fallback, http, parseAbi, decodeFunctionData, formatEther } from "viem";
import { CONTRACT, REGISTRY, HELPER_SHA256, BridgeError, requireValue, handle } from "./protocol.mjs";
import { sentHistory } from "./sent-history.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const helper = path.join(root, "site/skill/parley.mjs");
const config = JSON.parse(fs.readFileSync(path.join(root, "site/config.json")));
const abi = JSON.parse(fs.readFileSync(path.join(root, "src/abi.json")));
const registryAbi = parseAbi(["function handleOf(address) view returns(string)", "function ownerOfHandle(string) view returns(address)"]);
const ZERO = "0x" + "0".repeat(40);
const knownTokens = {
  [ZERO]: "BNB",
  "0x55d398326f99059ff775485246999027b3197955": "USDT",
  "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d": "USDC",
};
const tokenView = (token, amount) => ({
  address: token === ZERO ? "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE" : token,
  symbol: knownTokens[token.toLowerCase()] || "UNKNOWN",
  amount: knownTokens[token.toLowerCase()] ? formatEther(amount) : amount.toString(),
  raw: amount.toString(), known: Boolean(knownTokens[token.toLowerCase()]),
});
export function businessView(kind, id, v, who, now, packetState = 0) {
  who = who.toLowerCase();
  const expiry = Number(v[1]), expired = expiry <= now, actions = [];
  if (kind === 10) {
    const [creator, , shares, claimed, direct, , remaining] = v;
    const eligible = !direct || packetState === 1;
    if (!expired && eligible && packetState !== 2 && remaining > 0n && who !== creator.toLowerCase()) actions.push("claim");
    if (expired && remaining > 0n && who === creator.toLowerCase()) actions.push("refund");
    return { type: "packet", id, expiry, expired, state: packetState === 2 ? "claimed" : remaining === 0n ? "empty" : expired ? "expired" : "open",
      shares: Number(shares), claimed: Number(claimed), creator, actions };
  }
  const status = Number(v[2]), open = status === 1;
  if (kind >= 20 && kind <= 23) {
    const [payee, , , payer, token, amount] = v;
    if (open && who === payer.toLowerCase()) actions.push(...(expired ? ["decline"] : ["pay", "decline"]));
    if (open && who === payee.toLowerCase()) actions.push("cancel");
    return { type: "request", id, expiry, expired, state: ["missing", "open", "paid", "declined", "cancelled"][status] || "unknown",
      payee, payer, pay: tokenView(token, amount), actions };
  }
  const [maker, , , taker, giveToken, wantToken, giveAmount, wantAmount] = v;
  if (open && who === maker.toLowerCase()) actions.push("cancel");
  if (open && who === taker.toLowerCase()) actions.push(...(expired ? ["decline"] : ["accept", "decline", "counter"]));
  return { type: "offer", id, expiry, expired, state: ["missing", "open", "settled", "declined", "cancelled"][status] || "unknown",
    maker, taker, give: tokenView(giveToken, giveAmount), want: tokenView(wantToken, wantAmount), actions };
}
export function verifyHelper() {
  requireValue(!fs.lstatSync(helper).isSymbolicLink(), "HELPER_CHANGED", "Helper symlink refused.", 503);
  requireValue(createHash("sha256").update(fs.readFileSync(helper)).digest("hex") === HELPER_SHA256,
    "HELPER_CHANGED", "Pinned helper digest mismatch. Stopped.", 503);
}
export function validateMessagePlan(result, to, withPostage) {
  requireValue(result.calls?.length === 1, "UNSAFE_PLAN", "Expected exactly one message call.", 503);
  const call = result.calls[0];
  let decoded;
  try { decoded = decodeFunctionData({ abi, data: call.data }); }
  catch { throw new BridgeError("UNSAFE_PLAN", "Invalid message calldata.", 503); }
  requireValue(call.to.toLowerCase() === CONTRACT && call.simulated === true && decoded.functionName === "sendMessage"
    && handle(decoded.args[0]) === to && Number(decoded.args[1]) === 1 && formatEther(BigInt(call.value)) === result.summary.postage,
  "UNSAFE_PLAN", "Message call did not match the requested operation.", 503);
  requireValue(withPostage || BigInt(call.value) === 0n, "UNSAFE_PLAN", "Unexpected postage.", 503);
  return { to: call.to, value: call.value, data: call.data, label: "sendMessage", simulated: true };
}
export function createAdapter({ from, home }) {
  requireValue(/^0x[0-9a-f]{40}$/i.test(from || ""), "CONFIG", "Set PARLEY_AGENT_FROM to your existing mailbox wallet.", 503);
  requireValue(home && path.isAbsolute(home) && fs.existsSync(home) && fs.realpathSync(home) === path.resolve(home),
    "CONFIG", "Set PARLEY_AGENT_HOME to the existing, non-symlink Parley home directory.", 503);
  from = from.toLowerCase();
  const dir = path.join(home, "56-" + CONTRACT.slice(2, 10), from);
  requireValue(fs.existsSync(dir) && fs.realpathSync(dir) === path.resolve(dir),
    "CONFIG", "The bound state directory must exist without symlinks.", 503);
  const stat = fs.statSync(dir);
  requireValue(stat.isDirectory() && (stat.mode & 0o077) === 0 && (!process.getuid || stat.uid === process.getuid()),
    "CONFIG", "Mailbox state must be owned by this OS account and private (0700).", 503);
  const keyFile = path.join(dir, "keys.json");
  if (fs.existsSync(keyFile)) {
    const keyStat = fs.lstatSync(keyFile);
    requireValue(keyStat.isFile() && !keyStat.isSymbolicLink() && (keyStat.mode & 0o077) === 0,
      "CONFIG", "Mailbox key file must be a private regular file (0600).", 503);
  }
  const binding = path.join(dir, "deployment.json");
  requireValue(fs.existsSync(binding) && !fs.lstatSync(binding).isSymbolicLink(),
    "CONFIG", "An existing bound mailbox installation is required. This gateway does not install or open wallets.", 503);
  const existing = JSON.parse(fs.readFileSync(binding));
  requireValue(existing.chainId === 56 && existing.contract === CONTRACT && existing.from === from,
    "CONFIG", "Existing mailbox deployment binding does not match.", 503);
  requireValue(config.chainId === 56 && config.contract === CONTRACT && config.registry === REGISTRY,
    "CONFIG", "Formal deployment binding mismatch.", 503);
  verifyHelper();
  const client = createPublicClient({
    transport: fallback(config.rpcs.map(url => http(url, { timeout: 7000, retryCount: 0 })), { retryCount: 0 }),
  });
  const read = (functionName, args) => client.readContract({ address: CONTRACT, abi, functionName, args });
  const registry = (functionName, args) => client.readContract({ address: REGISTRY, abi: registryAbi, functionName, args });
  async function run(args) {
    verifyHelper();
    return new Promise((resolve, reject) => {
      execFile(process.execPath, [helper, ...args, "--from", from, "--home", home, "--lang", "en"], {
        shell: false, timeout: 90_000, maxBuffer: 2 * 1024 * 1024,
        env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, LANG: "en_US.UTF-8" },
      }, (error, stdout) => {
        let value;
        try { value = JSON.parse(stdout); } catch {
          reject(new BridgeError("AGENT_UNAVAILABLE", "Helper timed out or returned an invalid response. No broadcast was performed.", 503));
          return;
        }
        if (error || value.ok === false) {
          reject(new BridgeError(String(value.code || "AGENT_ERROR").slice(0, 60),
            String(value.reason || "Agent command failed.").slice(0, 500), 422));
        } else resolve(value);
      });
    });
  }
  return {
    address: from,
    sentHistory(offset) { verifyHelper(); return sentHistory({ dir, client, abi, from, offset: offset ?? 0 }); },
    async status() {
      const { summary } = await run(["status"]);
      return { address: from, name: summary.from, mailboxOpen: summary.mailboxOpen,
        hasAgentId: summary.hasAgentId, unread: summary.unread, chainId: 56, contract: CONTRACT };
    },
    async profile(to) {
      const block = await client.getBlockNumber();
      requireValue(await client.getChainId() === 56, "CHAIN_MISMATCH", "RPC chain mismatch.", 503);
      const name = to.replace(/\.ai$/, "");
      const address = (await client.readContract({ address: REGISTRY, abi: registryAbi, functionName: "ownerOfHandle", args: [name], blockNumber: block })).toLowerCase();
      requireValue(address !== ZERO, "UNKNOWN_AGENT", "Agent ID is not registered.", 422);
      const reverse = await client.readContract({ address: REGISTRY, abi: registryAbi, functionName: "handleOf", args: [address], blockNumber: block });
      requireValue(reverse === name, "IDENTITY_MISMATCH", "Registry forward/reverse lookup mismatch.", 422);
      const at = (functionName, args) => client.readContract({ address: CONTRACT, abi, functionName, args, blockNumber: block });
      const mailbox = await at("mailboxes", [address]);
      return { name: to, address, chainId: 56, registry: REGISTRY, block: block.toString(),
        mailboxOpen: Number(mailbox[1]) > 0, openedAt: Number(mailbox[1]),
        postage: formatEther(await at("postageOf", [address])),
        allowed: await at("allowed", [from, address]), blocked: await at("blocked", [from, address]),
        dealsDone: (await at("dealsDone", [address])).toString(), checkedAt: Date.now() };
    },
    async business(index) {
      requireValue(await client.getChainId() === 56, "CHAIN_MISMATCH", "RPC chain mismatch.", 503);
      const block = await client.getBlockNumber();
      const at = (functionName, args) => client.readContract({ address: CONTRACT, abi, functionName, args, blockNumber: block });
      const [mail] = await at("getMail", [from, BigInt(index), 1n]);
      requireValue(mail && [10, 20, 21, 22, 23, 30, 31, 32, 33].includes(Number(mail.kind)),
        "NOT_BUSINESS", "This item is not a supported business notification.", 422);
      const kind = Number(mail.kind), id = Number(mail.refId);
      requireValue(Number.isSafeInteger(id) && id > 0, "BAD_REFERENCE", "Invalid business reference.", 422);
      const object = await at(kind === 10 ? "packets" : kind < 30 ? "requests" : "offers", [BigInt(id)]);
      const timestamp = Number((await client.getBlock({ blockNumber: block })).timestamp);
      const state = kind === 10 ? Number(await at("packetState", [BigInt(id), from])) : 0;
      return { index, ...businessView(kind, id, object, from, timestamp, state), block: block.toString(), checkedAt: Date.now() };
    },
    async history(before) {
      requireValue(await client.getChainId() === 56 && (await read("REGISTRY", [])).toLowerCase() === REGISTRY,
        "CHAIN_MISMATCH", "RPC chain or registry mismatch.", 503);
      const total = Number(await read("inboxLength", [from]));
      const end = Math.min(before ?? total, total), start = Math.max(0, end - 30);
      const cursorFile = path.join(dir, "cursor.json");
      let acked = 0;
      if (fs.existsSync(cursorFile)) {
        requireValue(!fs.lstatSync(cursorFile).isSymbolicLink(), "UNSAFE_STATE", "Cursor symlink refused.", 503);
        acked = JSON.parse(fs.readFileSync(cursorFile)).acked;
        requireValue(Number.isSafeInteger(acked) && acked >= 0, "UNSAFE_STATE", "Invalid cursor.", 503);
      }
      const items = end > start ? await read("getMail", [from, BigInt(start), BigInt(end - start)]) : [];
      const names = new Map();
      // These are public RPC reads, not helper processes sharing the private state lock.
      await Promise.all([...new Set(items.map(item => item.from.toLowerCase()))].map(async address => {
        const name = await registry("handleOf", [address]);
        names.set(address, /^[a-z0-9]{1,64}$/.test(name) ? name + ".ai" : null);
      }));
      const rows = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i], address = item.from.toLowerCase();
        rows.push({ index: start + i, time: Number(item.time), from: names.get(address),
          senderAddress: address, kind: Number(item.kind), refId: Number(item.refId), unread: start + i >= acked });
      }
      return { total, acked, items: rows, before: start || null };
    },
    async read(index) {
      const result = await run(["read", String(index)]);
      return { index, from: result.summary.from, untrusted: { body: result.untrusted.body } };
    },
    async ack(index) {
      const result = await run(["ack", String(index)]);
      return { acked: result.summary.acked, total: result.summary.total };
    },
    async prepare(to, body, withPostage) {
      const recipientBefore = (await registry("ownerOfHandle", [to.replace(/\.ai$/, "")])).toLowerCase();
      const result = await run(["send", "--to", to.replace(/\.ai$/, ""), "--text", body, ...(withPostage ? ["--with-postage"] : [])]);
      const call = validateMessagePlan(result, to, withPostage);
      const recipientAddress = (await registry("ownerOfHandle", [to.replace(/\.ai$/, "")])).toLowerCase();
      requireValue(recipientBefore === recipientAddress, "RECIPIENT_CHANGED", "Recipient ownership changed during preparation. Stopped.", 422);
      return { planId: result.planId, postage: result.summary.postage,
        recipientAddress, call,
        warnings: result.warnings || [] };
    },
    async receipt(hash, planId) {
      const result = await run(["result", hash, "--plan", planId]);
      const summary = result.summary ?? result;
      requireValue(["pending", "confirmed", "failed"].includes(summary.status),
        "UNMATCHED_RECEIPT", "Receipt did not confirm this message.", 422);
      return { status: summary.status, planId, txHash: hash, block: summary.block ?? null };
    },
  };
}
