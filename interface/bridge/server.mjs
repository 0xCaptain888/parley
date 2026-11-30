import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { staticHandler } from "../serve.mjs";
import { BridgeError, requireValue, exact, handle, message, index, serialize, handoff } from "./protocol.mjs";
import { createAdapter } from "./adapter.mjs";
import { WORKFLOW_VERSION, messageWorkflow, messageReceipt } from "../src/workflow.mjs";
import { parseEnvelope } from "../src/collaboration.mjs";

const random = () => randomBytes(24).toString("hex");
const equal = (a, b) => typeof a === "string" && typeof b === "string"
  && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const COOKIE = "parley_local_session";
export function createGateway({ adapter, port = 4190, now = Date.now, onPairCode = () => {} }) {
  let origin = `http://127.0.0.1:${port}`;
  const sessions = new Map();
  let pairCode = random(), pairExpiry = now() + 5 * 60_000, failures = 0, failureUntil = 0;
  let windowStart = now(), requests = 0;
  const queue = serialize(async operation => operation());
  const refreshPlan = plan => {
    const options = { now: now(), testOnly: Boolean(adapter.testOnly) };
    plan.workflow = messageWorkflow(plan, plan.sender, options);
    plan.receipt = messageReceipt(plan, options);
    plan.handoff = handoff(plan, plan.sender, options);
    return plan;
  };
  const rotate = () => {
    pairCode = random(); pairExpiry = now() + 5 * 60_000;
    onPairCode(pairCode);
  };
  function active(session) {
    requireValue(sessions.get(session.token) === session && session.expiresAt > now(),
      "PAIR_REQUIRED", "Session expired. Pair again from the local terminal.", 401);
  }
  function authenticated(req, csrf = true) {
    const value = (req.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
    const session = sessions.get(value);
    requireValue(session, "PAIR_REQUIRED", "Pair with your local Agent first.", 401);
    active(session);
    if (csrf) requireValue(equal(req.headers["x-parley-csrf"], session.csrf), "CSRF", "Invalid request token.", 403);
    return session;
  }
  async function body(req) {
    requireValue(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] || ""),
      "CONTENT_TYPE", "JSON required.", 415);
    let bytes = 0, chunks = [];
    for await (const chunk of req) {
      bytes += chunk.length;
      requireValue(bytes <= 8192, "BODY_SIZE", "Request too large.", 413);
      chunks.push(chunk);
    }
    try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { throw new BridgeError("BAD_JSON", "Invalid JSON."); }
  }
  const send = (res, status, data, cookie) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    });
    res.end(JSON.stringify(data));
  };
  const handler = async (req, res) => {
    try {
      requireValue(req.headers.host === new URL(origin).host, "HOST", "Loopback host required.", 403);
      const url = new URL(req.url, origin);
      requireValue(url.origin === origin, "HOST", "Loopback host required.", 403);
      if (!url.pathname.startsWith("/api/chat")) return staticHandler(req, res);
      requireValue(!url.search && !url.hash, "QUERY", "Query parameters are not accepted.", 400);
      if (req.method === "GET" && url.pathname === "/api/chat")
        return send(res, 200, { ok: true, service: "parley-local-agent", protocol: 1, workflowVersion: WORKFLOW_VERSION, signing: false,
          ...(adapter.testOnly ? { testOnly: true } : {}) });
      requireValue(req.method === "POST", "METHOD", "POST required.", 405);
      requireValue(req.headers.origin === origin && !["cross-site", "same-site"].includes(req.headers["sec-fetch-site"]),
        "ORIGIN", "Exact local origin required.", 403);
      if (now() - windowStart >= 60_000) { windowStart = now(); requests = 0; }
      requireValue(++requests <= 120, "RATE_LIMIT", "Too many requests. Wait one minute.", 429);
      const input = await body(req);
      const op = url.pathname.slice("/api/chat/".length);
      if (op === "pair") {
        exact(input, ["code"]);
        requireValue(now() >= failureUntil, "PAIR_RATE_LIMIT", "Pairing temporarily locked. Wait ten minutes.", 429);
        if (!pairCode || now() >= pairExpiry || !equal(input.code, pairCode)) {
          if (++failures >= 5) { failureUntil = now() + 10 * 60_000; failures = 0; }
          throw new BridgeError("PAIR_CODE", "Invalid or expired one-time pairing code.", 401);
        }
        requireValue(!sessions.size, "ALREADY_PAIRED", "Another tab is paired. Disconnect it or restart the gateway.", 409);
        pairCode = null;
        const token = random();
        const session = { token, csrf: random(), expiresAt: now() + 30 * 60_000, indexes: new Set(), plans: new Map() };
        sessions.set(token, session);
        return send(res, 200, { ok: true, csrf: session.csrf, expiresAt: session.expiresAt },
          `${COOKIE}=${token}; Path=/api/chat; HttpOnly; SameSite=Strict; Max-Age=1800`);
      }
      const session = authenticated(req, op !== "session");
      let output;
      if (op === "session") {
        exact(input, []);
        output = { csrf: session.csrf, expiresAt: session.expiresAt };
      } else if (op === "disconnect") {
        exact(input, []);
        sessions.delete(session.token); session.plans.clear(); session.indexes.clear(); rotate();
        return send(res, 200, { ok: true }, `${COOKIE}=; Path=/api/chat; HttpOnly; SameSite=Strict; Max-Age=0`);
      } else {
        const operation = {
          outbox: () => { exact(input, []); return { plans: [...session.plans.values()].map(refreshPlan) }; },
          status: () => { exact(input, []); return adapter.status(); },
          "sent-history": async () => {
            exact(input, [], ["before"]);
            const before = input.before == null ? null : index(input.before);
            const identity = await adapter.status();
            const history = await adapter.sentHistory(before);
            const options = { now: now(), testOnly: Boolean(adapter.testOnly) };
            return { ...history, plans: history.plans.map(plan => ({
              ...plan, receipt: messageReceipt(plan, options), workflow: messageWorkflow(plan, identity, options),
            })) };
          },
          profile: () => {
            exact(input, ["name"]);
            return adapter.profile(handle(input.name));
          },
          business: () => {
            exact(input, ["index"]); index(input.index);
            requireValue(session.indexes.has(input.index), "UNKNOWN_MESSAGE", "Load this message's metadata first.", 403);
            return adapter.business(input.index);
          },
          history: async () => {
            exact(input, [], ["before"]);
            const result = await adapter.history(input.before == null ? null : index(input.before));
            result.items.forEach(item => session.indexes.add(item.index));
            requireValue(session.indexes.size <= 3000, "HISTORY_LIMIT", "Session history limit reached. Reconnect to continue.", 422);
            return result;
          },
          read: () => {
            exact(input, ["index"]); index(input.index);
            requireValue(session.indexes.has(input.index), "UNKNOWN_MESSAGE", "Load this message's metadata first.", 403);
            return adapter.read(input.index);
          },
          ack: () => {
            exact(input, ["index", "confirmThrough"]); index(input.index);
            requireValue(input.confirmThrough === input.index && session.indexes.has(input.index),
              "ACK_CONFIRM", "Explicit cumulative read confirmation required.", 403);
            return adapter.ack(input.index);
          },
          prepare: async () => {
            exact(input, ["to", "body", "withPostage"], ["expectedRecipientAddress"]);
            requireValue(typeof input.withPostage === "boolean");
            requireValue(session.plans.size < 50, "PLAN_LIMIT", "Session plan limit reached. Reconnect to continue.", 422);
            const to = handle(input.to), text = message(input.body);
            const event = parseEnvelope(text), continuingTask = event?.t === "task" && event.n > 0;
            requireValue(continuingTask ? /^0x[0-9a-f]{40}$/i.test(input.expectedRecipientAddress || "")
              : !Object.hasOwn(input, "expectedRecipientAddress"),
              "TASK_PEER_REQUIRED", "Task continuation must be bound to its existing peer wallet.");
            const identity = await adapter.status();
            requireValue(identity.mailboxOpen && identity.hasAgentId, "NO_MAILBOX", "An existing Agent ID mailbox is required.", 422);
            requireValue(to !== identity.name, "SELF_TARGET", "Cannot send to yourself.", 422);
            if (continuingTask) {
              const peer = await adapter.profile(to);
              requireValue(peer.address?.toLowerCase() === input.expectedRecipientAddress.toLowerCase(),
                "TASK_PEER_CHANGED", "Agent ID ownership no longer matches this task's peer. Stopped.", 422);
            }
            const result = await adapter.prepare(to, text, input.withPostage);
            requireValue(!continuingTask || result.recipientAddress?.toLowerCase() === input.expectedRecipientAddress.toLowerCase(),
              "TASK_PEER_CHANGED", "Task peer changed during preparation. No transaction was broadcast.", 422);
            const plan = refreshPlan({ ...result, to, body: text, preparedAt: now(), expiresAt: now() + 10 * 60_000,
              status: "prepared", sender: { name: identity.name, address: identity.address } });
            session.plans.set(plan.planId, plan);
            return plan;
          },
          receipt: async () => {
            exact(input, ["planId", "txHash"]);
            requireValue(typeof input.planId === "string" && session.plans.has(input.planId),
              "PLAN_NOT_FOUND", "Plan is not part of this paired session.", 403);
            requireValue(/^0x[0-9a-f]{64}$/i.test(input.txHash), "BAD_HASH", "A complete transaction hash is required.");
            const plan = session.plans.get(input.planId);
            requireValue(!plan.txHash || plan.status === "pending" || plan.txHash.toLowerCase() === input.txHash.toLowerCase(),
              "HASH_BOUND", "Plan already bound to another transaction.", 409);
            const result = await adapter.receipt(input.txHash, input.planId);
            requireValue(result.planId === input.planId && result.txHash?.toLowerCase() === input.txHash.toLowerCase()
              && ["pending", "confirmed", "failed"].includes(result.status)
              && (result.status !== "confirmed" || /^(0|[1-9]\d*)$/.test(String(result.block ?? ""))),
              "UNMATCHED_RECEIPT", "Receipt did not confirm this exact plan and hash.", 422);
            plan.txHash = input.txHash; plan.status = result.status; plan.block = result.block;
            refreshPlan(plan);
            return { ...result, receipt: plan.receipt, workflow: plan.workflow, handoff: plan.handoff };
          },
        }[op];
        requireValue(operation, "NOT_ALLOWED", "Operation not allowed.", 404);
        output = await queue(async () => {
          active(session);
          return operation();
        });
        active(session);
      }
      send(res, 200, { ok: true, ...output });
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      send(res, error instanceof BridgeError ? error.status : 503, {
        ok: false, code: error instanceof BridgeError ? error.code : "UNAVAILABLE",
        reason: error instanceof BridgeError ? error.message : "Local Agent unavailable. No broadcast was performed.",
      });
    }
  };
  const server = http.createServer(handler);
  server.on("listening", () => { origin = `http://127.0.0.1:${server.address().port}`; });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  const expiry = setInterval(() => {
    let removed = false;
    for (const [token, session] of sessions) if (session.expiresAt <= now()) {
      session.plans.clear(); session.indexes.clear(); sessions.delete(token); removed = true;
    }
    if ((!pairCode && removed) || (pairCode && now() >= pairExpiry)) rotate();
  }, 10_000);
  expiry.unref();
  server.on("close", () => { clearInterval(expiry); sessions.clear(); });
  return { server, get origin() { return origin; }, getPairCode: () => pairCode };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const port = Number(process.env.PORT || 4190);
    requireValue(Number.isInteger(port) && port >= 1024 && port <= 65535, "CONFIG", "Invalid local port.");
    const adapter = createAdapter({ from: process.env.PARLEY_AGENT_FROM, home: process.env.PARLEY_AGENT_HOME });
    const gateway = createGateway({ adapter, port, onPairCode: code => console.log(`New one-time pairing code (5 min): ${code}`) });
    gateway.server.listen(port, "127.0.0.1", () => {
      console.log(`Parley local Agent: ${gateway.origin}/messages`);
      console.log(`One-time pairing code (5 min): ${gateway.getPairCode()}`);
      console.log("Unsigned messages only. No wallet login, signing, broadcasting or policy changes.");
    });
    gateway.server.on("error", () => { console.error("Local gateway could not listen. Check the port."); process.exitCode = 1; });
  } catch (error) {
    console.error(error instanceof BridgeError ? error.message : "Invalid local Agent configuration.");
    process.exitCode = 1;
  }
}
