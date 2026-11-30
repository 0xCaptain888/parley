import { DOMAIN, messageWorkflow, workflowText } from "../src/workflow.mjs";

export const { contract: CONTRACT, registry: REGISTRY, helperSha256: HELPER_SHA256 } = DOMAIN;
export class BridgeError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
export function requireValue(value, code = "BAD_INPUT", message = "Invalid request.", status = 400) {
  if (!value) throw new BridgeError(code, message, status);
}
export function exact(value, keys, optional = []) {
  requireValue(value && typeof value === "object" && !Array.isArray(value));
  requireValue(keys.every(key => Object.hasOwn(value, key)));
  requireValue(Object.keys(value).every(key => [...keys, ...optional].includes(key)));
}
export function handle(value) {
  requireValue(typeof value === "string" && value.length <= 69);
  const name = value.trim().replace(/^@/, "").toLowerCase().replace(/\.ai$/, "");
  requireValue(/^[a-z0-9]{1,64}$/.test(name), "BAD_HANDLE", "Use a 1-64 character Agent ID containing letters and numbers.");
  return name + ".ai";
}
export function message(value) {
  requireValue(typeof value === "string");
  const text = value.trim();
  requireValue(text.length && new TextEncoder().encode(text).length <= 500, "MESSAGE_SIZE", "Message must contain 1-500 UTF-8 bytes.");
  // The pinned helper strips controls. Reject them instead of silently changing the signed message.
  requireValue(!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text), "MESSAGE_CONTROL", "Use a single-line message without control characters.");
  requireValue(!text.startsWith("--"), "MESSAGE_PREFIX", "Message cannot begin with -- (helper argument boundary).");
  return text;
}
export function index(value) {
  requireValue(Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000, "BAD_INDEX", "Invalid mailbox index.");
  return value;
}
export function serialize(task, max = 8) {
  let tail = Promise.resolve(), count = 0;
  return async (...args) => {
    requireValue(count < max, "BUSY", "Agent queue is full. Try again shortly.", 429);
    count++;
    const next = tail.then(() => task(...args));
    tail = next.catch(() => {});
    try { return await next; } finally { count--; }
  };
}
export function handoff(plan, identity, options) {
  return workflowText(messageWorkflow(plan, identity, options));
}
