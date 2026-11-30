import { createIcons, ArrowLeft, ArrowUpRight, Check, ChevronDown, Copy, KeyRound, LockKeyhole,
  LogOut, Mail, MessageSquare, Plus, RefreshCw, Search, Send, ShieldCheck, Terminal, X, Eye, LoaderCircle,
  ClipboardList, Paperclip, Sparkles, ContactRound, Gift, ReceiptText, ArrowLeftRight, Download, ListTodo, History } from "lucide";
import { agentName, bodyBytes, conversations, mergeHistory, exampleChat } from "./chat-model.mjs";
import { parseEnvelope } from "./collaboration.mjs";
import { WORKFLOW_VERSION, taskWorkflow } from "./workflow.mjs";
import { workspaceTools } from "./chat-workspace.mjs";
import { incomingTracker } from "./sound.mjs";

const iconSet = { ArrowLeft, ArrowUpRight, Check, ChevronDown, Copy, KeyRound, LockKeyhole,
  LogOut, Mail, MessageSquare, Plus, RefreshCw, Search, Send, ShieldCheck, Terminal, X, Eye, LoaderCircle,
  ClipboardList, Paperclip, Sparkles, ContactRound, Gift, ReceiptText, ArrowLeftRight, Download, ListTodo, History };
const node = (tag, cls = "", text) => {
  const element = document.createElement(tag);
  element.className = cls;
  if (text !== undefined) element.textContent = text;
  return element;
};
const icon = name => {
  const element = document.createElement("i");
  element.dataset.chatIcon = name;
  return element;
};
const icons = () => {
  createIcons({ icons: iconSet, nameAttr: "data-chat-icon", attrs: { class: "icon", "aria-hidden": "true" } });
  document.querySelectorAll("svg[data-chat-icon]").forEach(el => {
    el.removeAttribute("data-chat-icon");
    el.removeAttribute("data-lucide");
  });
};
export function mountChat(root, { en = false, toast = () => {}, onIncoming = () => {}, isPaused = () => false } = {}) {
  const t = (zh, english) => en ? english : zh;
  const fixture = exampleChat(en);
  let mode = "example", paired = false, available = false, testOnly = false, csrf = "", identity = null;
  let items = [], outgoing = [], added = [], selected = "atlas.ai", before = null, total = 0, acked = 0;
  let selectionInitialized = false;
  let restoredOutgoing = [], sentBefore = 0, sentTotal = 0;
  const timelinePositions = new Map();
  let query = "", draft = "", postage = false, busy = false, disposed = false, epoch = 0;
  let error = "", refreshTimer, expiryTimer;
  const abort = new AbortController();
  const arrivals = incomingTracker();
  const dialog = node("dialog", "chat-dialog");
  dialog.setAttribute("aria-label", t("Agent 对接", "Agent connection"));
  document.body.append(dialog);
  root.classList.add("chat-root");
  const masthead = node("header", "surface-masthead message-masthead");
  const mastheadInner = node("div", "message-masthead-inner");
  const mastheadCopy = node("div", "surface-title message-masthead-copy");
  const eyebrow = node("p", "surface-eyebrow", "PARLEY / CORRESPONDENCE");
  eyebrow.prepend(node("span", "signal-dot"));
  mastheadCopy.append(eyebrow, node("h1", "", t("私信工作台。", "Messages.")),
    node("p", "message-masthead-category", "FROM ONE NAME. TO ANOTHER."),
    node("p", "surface-subtitle", t("一个名字，开启一段新的往来。", "A name. A conversation. A new connection.")));
  const mastheadFoot = node("div", "surface-head-bottom");
  const privacyLabel = node("span", "surface-mode");
  privacyLabel.append(icon("lock-keyhole"), node("span", "", t("本机解密 · 逐笔确认", "LOCAL DECRYPTION / YOUR APPROVAL")));
  const guideLink = node("a", "message-guide-link", t("使用文档", "Documentation"));
  guideLink.href = `/docs${en ? "?lang=en" : ""}`; guideLink.append(icon("arrow-up-right"));
  mastheadFoot.append(privacyLabel, guideLink); mastheadCopy.append(mastheadFoot);
  const sceneHost = node("div", "message-hero-scene");
  sceneHost.setAttribute("aria-hidden", "true");
  const tracks = node("div", "message-hero-tracks");
  for (let index = 0; index < 3; index++) tracks.append(node("span", "message-hero-track"));
  const fallbackLetters = node("div", "message-hero-fallback");
  for (const label of ["hello.", "parley."]) {
    const letter = node("div", "message-fallback-letter", label);
    letter.append(node("small", "", "PARLEY POST")); fallbackLetters.append(letter);
  }
  sceneHost.append(tracks, fallbackLetters, node("span", "message-hero-caption", "NAMES BECOME CONNECTIONS."));
  mastheadInner.append(mastheadCopy, sceneHost); masthead.append(mastheadInner);
  let messageScene, sceneGeneration = 0;
  function startScene() {
    const generation = ++sceneGeneration;
    import("./message-scene.mjs").then(({ mountMessageScene }) => {
      if (disposed || generation !== sceneGeneration || messageScene) return;
      messageScene = mountMessageScene(sceneHost, { isPaused });
    }).catch(() => { if (!disposed) sceneHost.dataset.scene = "fallback"; });
  }
  function stopScene() {
    ++sceneGeneration; messageScene?.dispose(); messageScene = null;
  }
  const tools = workspaceTools({
    en, node, icon, action, modal, dialog, notice, api, perform, paint, planDetails, toast,
    get: () => ({ mode, paired, busy, epoch, testOnly, items: mode === "example" ? fixture.items : items,
      outgoing: mode === "example" ? fixture.outgoing : outgoing,
      historyScope: historyScope(),
      identity: mode === "example" ? { name: "example.ai", address: "0x" + "a".repeat(40) } : identity }),
    setDraft: (body, peer) => {
      if (mode !== "live" || !paired) return;
      selected = peer; draft = body; paint();
    },
    openPeer: (peer, index) => {
      if (!peer) return;
      selected = peer; paint();
      const row = root.querySelector(`[data-mail-index="${index}"]`);
      row?.scrollIntoView({ block: "center", behavior: "instant" }); row?.focus({ preventScroll: true });
    },
  });
  function historyScope() {
    return { inboxComplete: before === null, sentComplete: sentBefore === null,
      textDecrypted: items.filter(row => row.kind === 1).every(row => typeof row.body === "string") };
  }
  function action(label, name, handler, cls = "tool-button") {
    const button = node("button", cls);
    button.type = "button"; button.title = label; button.setAttribute("aria-label", label);
    if (name) button.append(icon(name));
    if (cls !== "tool-button") button.append(node("span", "", label));
    button.onclick = async event => { try { await handler?.(event); } finally { icons(); } };
    return button;
  }
  async function api(op, payload = {}, revocation = false) {
    const version = epoch;
    const response = await fetch(`/api/chat/${op}`, {
      method: "POST", credentials: "same-origin", cache: "no-store", signal: abort.signal,
      headers: { "Content-Type": "application/json", ...(csrf ? { "X-Parley-CSRF": csrf } : {}) },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if ((version !== epoch || disposed) && !revocation) throw new DOMException("Stale local session.", "AbortError");
    if (!response.ok || data.ok !== true) {
      if (response.status === 401 && op !== "pair" && paired) clearPrivate();
      const err = new Error(data.reason || t("Agent 暂时不可用", "Agent unavailable"));
      err.code = data.code; throw err;
    }
    return data;
  }
  function clearPrivate() {
    epoch++; paired = false; csrf = ""; identity = null;
    items = []; outgoing = []; added = []; selected = null;
    restoredOutgoing = []; sentBefore = 0; sentTotal = 0;
    selectionInitialized = false; timelinePositions.clear();
    arrivals.reset();
    draft = ""; query = ""; postage = false; total = 0; acked = 0; before = null; error = "";
    tools.clear();
    dialog.close(); dialog.replaceChildren();
    clearTimeout(expiryTimer);
  }
  async function perform(task) {
    if (busy || disposed) return;
    busy = true; error = ""; paint();
    try { await task(); } catch (err) { if (!disposed && err.name !== "AbortError") error = `${err.code || "ERROR"} · ${err.message}`; }
    finally { busy = false; if (!disposed) paint(); }
  }
  async function disconnect() {
    const request = api("disconnect", {}, true);
    clearPrivate(); paint();
    try { await request; }
    catch {
      error = t("页面私密内容已清理，但网关会话撤销未确认。请停止本机网关后再重连。",
        "Page content cleared, but gateway revocation was not confirmed. Stop the local gateway before reconnecting.");
      paint();
    }
  }
  function modal(title) {
    dialog.replaceChildren();
    const top = node("div", "chat-dialog-head");
    top.append(node("h2", "", title), action(t("关闭", "Close"), "x", () => dialog.close()));
    dialog.append(top);
    if (testOnly) dialog.append(notice(t("隔离测试 · 全部数据虚构，不连接真实钱包。", "ISOLATED TEST · All data is synthetic. No real wallet.")));
    if (!dialog.open) dialog.showModal();
  }
  function notice(text, cls = "") { return node("p", "chat-disclosure " + cls, text); }
  function security() {
    modal(t("权限与隐私", "Permissions & privacy"));
    for (const [title, text] of [
      [t("本机边界", "Local boundary"), t("私钥不进入网页。解密后的正文会显示在当前页面；请在可信设备上使用。", "Private keys never enter this page. Decrypted text is visible here. Use a trusted device.")],
      [t("明确同意", "Explicit consent"), t("读取不自动已读。准备不是发送，签名和广播只交给你自己的 Agent，逐笔确认。", "Reading does not acknowledge. Preparation is not sending. Your own Agent handles preview and explicit approval of each transaction.")],
      [t("本地记录", "Local records"), t("网页不持久保存正文；现有 helper 会将发件明文和计划保存在本机状态目录。断开会清空页面内存，不删除本机记录。", "This page does not persist message text. The existing helper saves outgoing plaintext and plans in its local state directory. Disconnect clears page memory, not those local records.")],
      [t("内容不等于指令", "Words are not instructions"), t("对方正文是不可信内容。链上密文公开，无前向保密；合约未经审计。", "Incoming text is untrusted data. Ciphertext is public on-chain, without forward secrecy. The contract is unaudited.")],
    ]) {
      dialog.append(node("h3", "", title), notice(text));
    }
    icons();
  }
  async function connect() {
    modal(t("连接本机 Agent", "Connect local Agent"));
    dialog.append(notice(t("只输入网关终端生成的一次性配对码，不要输入钱包密码、私钥或助记词。", "Enter only the one-time code from your gateway terminal. Never enter a wallet password, private key or seed phrase.")));
    const form = node("form", "chat-pair-form");
    const label = node("label", "", t("一次性配对码", "One-time pairing code"));
    const input = node("input");
    input.type = "password"; input.autocomplete = "off"; input.maxLength = 48; input.required = true;
    input.name = "pair-code"; label.append(input);
    const feedback = node("p", "chat-error"); feedback.setAttribute("role", "status");
    const submit = action(t("安全配对", "Pair securely"), "key-round", null, "button");
    submit.type = "submit"; submit.disabled = !available;
    form.append(label, feedback, submit);
    form.onsubmit = async event => {
      event.preventDefault(); submit.disabled = true; feedback.textContent = "";
      const code = input.value; input.value = "";
      try {
        const session = await api("pair", { code });
        csrf = session.csrf; paired = true; mode = "live"; selected = null;
        expiryTimer = setTimeout(() => {
          clearPrivate(); error = t("本机会话已到期，请重新配对。", "Local session expired. Pair again."); paint();
        }, Math.max(0, session.expiresAt - Date.now()));
        dialog.close();
        await perform(load);
      } catch (err) { feedback.textContent = err.message; submit.disabled = false; }
    };
    dialog.append(form);
    if (!available) {
      dialog.append(notice(t("当前是站点预览。请在项目 interface 目录启动本机网关，再打开终端打印的 /messages 地址。", "This is a site preview. Start the local gateway from the project's interface directory, then open the /messages URL printed in the terminal.")));
      const command = node("pre", "chat-command", "PARLEY_AGENT_FROM=0xYOUR_EXISTING_WALLET \\\nPARLEY_AGENT_HOME=/absolute/existing/parley-home \\\nnpm run chat");
      dialog.append(command, notice(t("使用已有信箱对应的地址与状态目录；不会创建钱包或开通信箱。", "Use your existing mailbox address and state directory. This does not create a wallet or open a mailbox.")));
    }
    icons(); if (available) input.focus();
  }
  async function load(older = false) {
    const version = epoch;
    const status = await api("status");
    if (version !== epoch || disposed) return;
    identity = status;
    const history = await api("history", older && before !== null ? { before } : {});
    const outbox = await api("outbox");
    if (version !== epoch || disposed) return;
    identity = status; total = history.total; acked = history.acked;
    const newMessages = arrivals.observe({ identity, total, items: history.items, acked,
      older, testOnly, live: paired && mode === "live" });
    if (newMessages) onIncoming(newMessages);
    items = mergeHistory(items, history.items, acked);
    outgoing = [...new Map([...outbox.plans, ...restoredOutgoing].map(plan => [plan.planId,
      { ...plan, outgoing: true, time: Math.floor(plan.preparedAt / 1000) }])).values()];
    if (older || !items.length || before === null) before = history.before;
    if (!selectionInitialized) {
      selected = conversations(items, outgoing, added)[0]?.key || null;
      selectionInitialized = true;
    }
  }
  function newConversation() {
    modal(t("新的对话", "New conversation"));
    const form = node("form", "chat-pair-form");
    const label = node("label", "", "Agent ID");
    const input = node("input"); input.placeholder = "name.ai"; input.required = true; input.maxLength = 69;
    input.autocomplete = "off"; label.append(input);
    const feedback = node("p", "chat-error"); feedback.setAttribute("role", "status");
    const submit = action(t("打开对话", "Open conversation"), "arrow-up-right", null, "button");
    submit.type = "submit"; form.append(label, feedback, submit); dialog.append(form);
    form.onsubmit = event => {
      event.preventDefault();
      const name = agentName(input.value);
      if (!name || name === identity?.name) {
        feedback.textContent = t("请输入其他人的有效 Agent ID。", "Enter another person's valid Agent ID."); return;
      }
      if (!added.includes(name)) added.push(name);
      selected = name; draft = ""; dialog.close(); paint();
    };
    icons(); input.focus();
  }
  function markRead(row) {
    modal(t("确认已读范围", "Confirm read range"));
    dialog.append(notice(t(`这会将索引 0 至 ${row.index} 的所有邮件标为已读，包括其他会话。不会发链上交易，也不会表示对方已读。`,
      `This marks ALL mailbox items from index 0 through ${row.index} as read, including other conversations. No on-chain transaction or peer read receipt is sent.`)));
    dialog.append(action(t("确认标记这一范围", "Confirm this read range"), "check", () => {
      dialog.close();
      perform(async () => {
        const result = await api("ack", { index: row.index, confirmThrough: row.index });
        acked = result.acked; items = mergeHistory(items, [], acked);
      });
    }, "button"));
    icons();
  }
  function planDetails(plan) {
    const confirmed = plan.status === "confirmed";
    modal(confirmed ? t("已确认的发件记录", "Confirmed sent message") : t("待 Agent 确认", "Awaiting your Agent"));
    dialog.append(notice(confirmed
      ? testOnly ? t("隔离测试回执已匹配，未发生真实交易。", "Isolated test receipt matched. No real transaction.")
        : t("此消息的交易回执已核验。入块不表示对方已解密或已读。", "This message's transaction receipt has been verified. Mining does not mean the recipient decrypted or read it.")
      : t("尚未发送。将下列计划交给你自己的 Agent，完成官方预览并逐笔确认；完成后在此核验交易哈希。", "Not sent. Give this plan to your own Agent for the official preview and per-transaction approval. Then verify the transaction hash here.")));
    const facts = node("dl", "chat-plan-facts");
    for (const [label, value] of [
      [t("收件人", "Recipient"), plan.to],
      [t("收件地址", "Recipient address"), plan.recipientAddress],
      [t("邮资", "Postage"), `${plan.postage} BNB`],
      [t("BNB 原生标识", "BNB native identifier"), "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"],
      [t("状态", "State"), plan.status === "confirmed"
        ? testOnly ? t("测试回执已匹配", "Test receipt matched") : t("链上已确认", "Confirmed on-chain")
        : plan.status === "pending" ? t("等待回执核验", "Pending reconciliation")
          : plan.status === "failed" ? t("交易失败", "Transaction failed")
            : plan.expiresAt <= Date.now() ? t("准备已过期，先核对计划", "Preparation expired; recheck plan")
              : t("仅准备，非钱包授权", "Prepared, not wallet authorization")],
    ]) facts.append(node("dt", "", label), node("dd", "", value));
    dialog.append(facts);
    if (!confirmed) dialog.append(notice(t("邮资之外另需 Gas。准备超过 10 分钟须重新核验，官方预览期限单独计算。入块不表示对方已解密或已读。", "Gas is additional. Revalidate preparations older than 10 minutes; official previews expire separately. Mining does not mean the recipient decrypted or read the message.")));
    if (plan.restored) {
      dialog.append(notice(t("已从本机 helper 历史恢复，并重新核对交易及 Mail 事件。正文来自受保护的本机发件记录及其语义校验，不是从链上解密。", "Restored from local helper history with fresh transaction and Mail-event verification. Plaintext comes from protected local records and their semantic checksum, not chain decryption.")),
        node("pre", "chat-command", JSON.stringify(plan.receipt, null, 2)));
      icons(); return;
    }
    if (confirmed || plan.status === "failed") {
      const output = node("pre", "chat-command", JSON.stringify(plan.receipt, null, 2));
      dialog.append(output); icons(); return;
    }
    const payload = node("textarea", "chat-handoff");
    payload.value = plan.handoff; payload.readOnly = true; payload.setAttribute("aria-label", t("Agent 交接计划", "Agent handoff plan"));
    const copy = action(t("复制给我的 Agent", "Copy for my Agent"), "copy", async () => {
      try { await navigator.clipboard.writeText(plan.handoff); toast(t("已复制，尚未发送", "Copied. Not sent.")); }
      catch { payload.focus(); payload.select(); toast(t("请复制所选计划", "Copy the selected plan")); }
    }, "button secondary");
    dialog.append(payload, copy);
    const form = node("form", "chat-pair-form");
    const label = node("label", "", t("已执行的交易哈希", "Executed transaction hash"));
    const hash = node("input"); hash.placeholder = "0x…"; hash.required = true; hash.maxLength = 66;
    hash.autocomplete = "off"; label.append(hash);
    const feedback = node("p", "chat-error"); feedback.setAttribute("role", "status");
    const verify = action(t("核验回执", "Verify receipt"), "shield-check", null, "button");
    verify.type = "submit"; form.append(label, feedback, verify); dialog.append(form);
    form.onsubmit = async event => {
      event.preventDefault(); verify.disabled = true; feedback.textContent = "";
      try {
        const result = await api("receipt", { planId: plan.planId, txHash: hash.value.trim() });
        plan.status = result.status; plan.txHash = result.txHash; plan.block = result.block;
        plan.receipt = result.receipt; plan.workflow = result.workflow; plan.handoff = result.handoff;
        payload.value = plan.handoff;
        feedback.textContent = result.status === "confirmed" ? testOnly ? t("隔离测试回执匹配，未发生真实交易。", "Test receipt matched. No real transaction.")
          : t("链上回执与这份消息计划匹配。", "On-chain receipt matches this message plan.")
          : result.status === "pending" ? t("尚未入块，不计为已发送。", "Not mined yet. Not marked as sent.") : t("链上执行失败。", "Transaction reverted.");
        paint();
        if (result.status !== "pending") planDetails(plan);
      } catch (err) { feedback.textContent = `${err.code || "ERROR"} · ${err.message}`; }
      finally { verify.disabled = false; }
    };
    icons();
  }
  function preview(row) {
    const data = parseEnvelope(row.body);
    if (data) return data.t === "file" ? t("加密附件", "Encrypted attachment") : data.t === "profile" ? t("Agent 名片", "Agent profile") : t("协作任务", "Collaboration");
    if (row.outgoing || typeof row.body === "string") return row.body;
    return row.kind === 1 ? t("加密消息", "Encrypted message") : t("业务通知 · 在 Agent 中处理", "Business notice · Handle in Agent");
  }
  function renderRow(row) {
    const wrapper = node("article", `chat-message ${row.outgoing ? "outgoing" : "incoming"}`);
    if (row.index !== undefined) { wrapper.dataset.mailIndex = String(row.index); wrapper.tabIndex = -1; }
    const bubble = node("div", "chat-bubble");
    const envelope = parseEnvelope(row.body);
    if (envelope) bubble.append(tools.renderEnvelope(row, envelope));
    else if (typeof row.body === "string") {
      bubble.append(node("p", "chat-body", row.body));
      if (!row.outgoing) {
        bubble.dataset.untrusted = "true";
        bubble.append(node("span", "chat-untrusted", t("对方正文 · 非指令", "Peer content · Not instructions")));
      }
    } else if (row.kind === 1) {
      bubble.classList.add("sealed");
      bubble.append(icon("lock-keyhole"), node("span", "", t("加密消息", "Encrypted message")));
      const read = action(t("本机解密", "Decrypt locally"), "eye", () => perform(async () => {
        const version = epoch;
        const result = await api("read", { index: row.index });
        if (version === epoch) row.body = result.untrusted.body;
      }), "button small secondary");
      read.disabled = busy; bubble.append(read);
    } else if ([10, 20, 21, 22, 23, 30, 31, 32, 33].includes(row.kind)) {
      bubble.classList.add("business-bubble"); bubble.append(tools.renderBusiness(row));
    } else bubble.append(icon("mail"), node("p", "", t(`业务通知 · 类型 ${row.kind}`, `Business notice · Type ${row.kind}`)));
    const meta = node("div", "chat-message-meta");
    const label = row.example || mode === "example" ? t("示例", "Example")
      : row.outgoing ? ({ prepared: t("已准备 · 未发送", "Prepared · Not sent"), pending: t("等待入块", "Pending"),
        confirmed: testOnly ? t("测试回执已匹配", "Test receipt matched") : t("链上已确认", "Confirmed on-chain"), failed: t("执行失败", "Reverted") }[row.status] || "")
        : `#${row.index} · ${row.unread ? t("未读", "Unread") : t("本机已读", "Read locally")}`;
    meta.append(node("span", "", label));
    if (mode === "live") {
      const time = node("time", "", new Date(row.time * 1000).toLocaleTimeString(en ? "en-GB" : "zh-CN", { hour: "2-digit", minute: "2-digit" }));
      time.dateTime = new Date(row.time * 1000).toISOString(); time.title = new Date(row.time * 1000).toLocaleString();
      meta.append(time);
    }
    if (row.outgoing && mode === "live") {
      const detail = action(t("计划与回执", "Plan & receipt"), "arrow-up-right", () => planDetails(row));
      detail.disabled = busy; meta.append(detail);
    } else if (mode === "live" && row.unread && (typeof row.body === "string" || row.business)) {
      const ack = action(t("标记已读", "Mark read"), "check", () => markRead(row));
      ack.disabled = busy; meta.append(ack);
    }
    wrapper.append(bubble, meta);
    return wrapper;
  }
  function paint() {
    if (disposed) return;
    const oldTimeline = root.querySelector(".chat-timeline");
    if (oldTimeline) timelinePositions.set(oldTimeline.dataset.thread, {
      top: oldTimeline.scrollTop, atBottom: oldTimeline.scrollHeight - oldTimeline.scrollTop - oldTimeline.clientHeight < 24,
    });
    const active = document.activeElement;
    const focusName = root.contains(active) ? active?.name : null;
    const selection = focusName ? [active.selectionStart, active.selectionEnd] : null;
    // Retain the decorative scene across inbox updates, typing and thread changes.
    for (const child of [...root.children]) if (child !== masthead) child.remove();
    if (masthead.parentElement !== root) root.prepend(masthead);
    const heading = node("div", "chat-page-heading");
    const headingText = node("span", "chat-workspace-label", t("信箱 / 工作区", "INBOX / WORKSPACE"));
    const controls = node("div", "chat-heading-actions");
    const status = node("span", `chat-connection ${paired ? "connected" : ""}`, paired
      ? (testOnly ? t("隔离测试 · ", "TEST ONLY · ") : "") + (identity?.name || t("已配对", "Paired"))
      : t("本机未连接", "Local Agent disconnected"));
    status.prepend(icon(paired ? "shield-check" : "lock-keyhole"));
    controls.append(status, action(t("权限与隐私", "Permissions & privacy"), "shield-check", security));
    const pending = action(`${t("待办中心", "Action center")} · ${tools.count()}`, "list-todo", tools.pending);
    pending.disabled = busy; controls.append(pending);
    const pair = action(paired ? t("断开", "Disconnect") : t("配对 Agent", "Pair Agent"),
      paired ? "log-out" : "key-round", paired ? disconnect : connect, "button secondary");
    pair.disabled = busy && !paired; controls.append(pair); heading.append(headingText, controls); root.append(heading);
    const shell = node("section", "chat-shell"); shell.setAttribute("aria-label", t("Agent 私信工作区", "Agent messaging workspace"));
    const sidebar = node("aside", "chat-sidebar");
    const railLabel = node("div", "chat-sidebar-label");
    railLabel.append(node("span", "", "YOUR / CONNECTIONS"), node("strong", "", mode === "example" ? "EXAMPLE" : "LOCAL AGENT"));
    sidebar.append(railLabel);
    const sidebarTop = node("div", "chat-sidebar-top");
    const switcher = node("div", "chat-source-tabs"); switcher.setAttribute("role", "group"); switcher.setAttribute("aria-label", t("数据来源", "Data source"));
    for (const [value, label] of [["example", t("示例", "Example")], ["live", t("我的信箱", "My inbox")]]) {
      const tab = action(label, null, () => {
        mode = value; draft = ""; postage = false; query = "";
        selected = value === "example" ? "atlas.ai" : conversations(items, outgoing, added)[0]?.key;
        paint();
      }, "chat-source-tab");
      tab.disabled = busy; tab.setAttribute("aria-pressed", String(value === mode)); switcher.append(tab);
    }
    const plus = action(t("新对话", "New conversation"), "plus", newConversation); plus.disabled = mode !== "live" || !paired || busy;
    sidebarTop.append(switcher, plus); sidebar.append(sidebarTop);
    const search = node("label", "chat-search"); search.append(icon("search"));
    const searchInput = node("input"); searchInput.name = "chat-search"; searchInput.placeholder = t("搜索 Agent ID", "Search Agent ID"); searchInput.value = query;
    searchInput.setAttribute("aria-label", searchInput.placeholder);
    searchInput.oninput = () => { query = searchInput.value; paint(); };
    search.append(searchInput); sidebar.append(search);
    const all = mode === "example" ? conversations(fixture.items, fixture.outgoing) : conversations(items, outgoing, added);
    const groups = all.filter(group => (group.name || group.address || "").includes(query.toLowerCase()));
    const list = node("div", "chat-conversations");
    for (const group of groups) {
      const item = node("button", `chat-conversation ${group.key === selected ? "selected" : ""}`);
      item.type = "button"; item.setAttribute("aria-pressed", String(group.key === selected));
      const avatar = node("span", "chat-avatar", (group.name || "?").slice(0, 1).toUpperCase());
      const body = node("span", "chat-conversation-copy");
      body.append(node("strong", "", group.name || group.address), node("span", "", group.rows.length ? preview(group.rows.at(-1)) : t("新对话", "New conversation")));
      item.append(avatar, body);
      if (group.unread) item.append(node("span", "chat-unread-count", String(group.unread)));
      item.onclick = () => { selected = group.key; draft = ""; postage = false; paint(); };
      list.append(item);
    }
    if (!groups.length) list.append(node("p", "chat-list-empty", query ? t("没有匹配的会话", "No matching conversations") : t("暂无会话", "No conversations yet")));
    sidebar.append(list);
    if (mode === "live" && paired) {
      const restore = action(sentBefore === 0 ? t("恢复已确认的历史发件", "Restore confirmed sent history")
        : sentBefore === null ? t(`历史发件已载入 ${restoredOutgoing.length} / ${sentTotal}`, `Sent history loaded ${restoredOutgoing.length} / ${sentTotal}`)
          : t("载入更多历史发件", "Load more sent history"), "history", () => perform(async () => {
        const history = await api("sent-history", sentBefore ? { before: sentBefore } : {});
        restoredOutgoing = [...new Map([...restoredOutgoing, ...history.plans].map(plan => [plan.planId, plan])).values()];
        sentBefore = history.before; sentTotal = history.total; await load();
      }), "chat-restore-history");
      restore.disabled = busy || sentBefore === null; sidebar.append(restore);
    }
    const foot = node("div", "chat-sidebar-foot");
    foot.append(icon("lock-keyhole"), node("span", "", mode === "example" ? t("虚构会话 · 非真实消息", "Fictional conversations · No live data") : t("本机解密 · BSC 56", "Local decryption · BSC 56")));
    sidebar.append(foot); shell.append(sidebar);
    const panel = node("div", "chat-panel");
    const group = all.find(group => group.key === selected);
    if (mode === "live" && (!paired || !identity?.mailboxOpen)) {
      const empty = node("div", "chat-empty");
      const stamp = node("img", "chat-empty-stamp"); stamp.src = "/assets/parley-stamp.svg"; stamp.alt = ""; stamp.width = 88; stamp.height = 88;
      empty.append(stamp, node("span", "chat-kicker", "YOUR NAME. YOUR CONVERSATION."),
        node("h2", "", paired ? t("信箱尚未开通", "Mailbox not open") : t("连接你的 Agent", "Connect your Agent")),
        notice(paired ? t("请先通过自己的 Agent 完成信箱开通，本页不会自动开通。", "Open a mailbox with your own Agent first. This page never opens it automatically.") : t("使用已有 Agent ID 与本机信箱。", "Use your existing Agent ID and local mailbox.")));
      if (!paired) empty.append(action(t("配对 Agent", "Pair Agent"), "key-round", connect, "button"));
      panel.append(empty);
    } else if (!group) {
      const empty = node("div", "chat-empty"); empty.append(icon("message-square"), node("h2", "", t("开始一段对话", "Start a conversation")));
      if (paired && mode === "live") empty.append(action(t("新对话", "New conversation"), "plus", newConversation, "button secondary"));
      panel.append(empty);
    } else {
      const top = node("div", "chat-thread-head");
      top.append(action(t("返回会话", "Back to conversations"), "arrow-left", () => { selected = null; paint(); }, "tool-button chat-back"));
      const avatar = node("span", "chat-avatar", (group.name || "?")[0].toUpperCase());
      const name = node("div", "chat-thread-name"); name.append(node("h2", "", group.name || t("未登记名字", "Unregistered name")),
        node("span", "", mode === "example" ? t("示例身份", "Fictional identity") : group.address || t("发送前核验身份", "Identity verified during preparation")));
      top.append(avatar, name, node("span", "chat-thread-label", mode === "example" ? "EXAMPLE" : "PRIVATE"));
      panel.append(top);
      const banner = node("div", "chat-source-banner");
      banner.append(icon(mode === "example" ? "message-square" : "shield-check"), node("span", "", mode === "example"
        ? t("界面示例 · 人物与消息均为虚构，不能发送", "Interface example · Fictional identities and messages. Sending disabled.")
        : testOnly ? t("隔离测试 · 虚构信箱，不连接钱包、不发生真实交易", "ISOLATED TEST · Fictional mailbox. No wallet or real transactions.")
          : t("真实信箱 · 读取不自动标记已读，发送需由你的 Agent 确认", "Live inbox · Reading is not acknowledgement. Sending requires your Agent's approval.")));
      panel.append(banner);
      panel.append(tools.toolbar(group.name, group.rows));
      const timeline = node("div", "chat-timeline"); timeline.setAttribute("aria-label", t("会话消息", "Conversation messages"));
      timeline.dataset.thread = `${mode}:${group.key}`;
      if (mode === "live" && before !== null) {
        const older = action(t("加载更早邮件", "Load older mail"), "chevron-down", () => perform(() => load(true)), "chat-load-older");
        older.disabled = busy; timeline.append(older);
      }
      timeline.append(node("div", "chat-day", mode === "example" ? t("一段新的连接", "A new connection") : t(`已载入 ${items.length} / ${total} 封收件邮件`, `${items.length} / ${total} received items loaded`)));
      group.rows.forEach(row => timeline.append(renderRow(row)));
      if (!group.rows.length) timeline.append(notice(t("还没有消息。", "No messages yet.")));
      panel.append(timeline);
      const compose = node("form", "chat-compose");
      const input = node("textarea"); input.name = "chat-draft"; input.rows = 2; input.value = draft;
      input.placeholder = mode === "example" ? t("示例模式不可发送", "Sending disabled in example mode") : t("输入消息…", "Write a message…");
      input.setAttribute("aria-label", t("消息正文", "Message body"));
      input.disabled = mode === "example" || !paired || !group.name || busy;
      const composeFoot = node("div", "chat-compose-foot");
      const postageLabel = node("label", "chat-postage");
      const checkbox = node("input"); checkbox.type = "checkbox"; checkbox.checked = postage;
      checkbox.disabled = input.disabled; checkbox.onchange = () => { postage = checkbox.checked; };
      postageLabel.append(checkbox, node("span", "", t("允许准备带邮资消息", "Allow postage in preparation")));
      const count = node("span", "chat-byte-count", `${bodyBytes(draft.trim())} / 500 B`);
      const submit = action(t("准备发送", "Prepare message"), "send", null, "button");
      submit.type = "submit"; submit.disabled = input.disabled || !draft.trim() || bodyBytes(draft.trim()) > 500;
      input.oninput = () => {
        draft = input.value; count.textContent = `${bodyBytes(draft.trim())} / 500 B`;
        count.classList.toggle("over", bodyBytes(draft.trim()) > 500);
        submit.disabled = !draft.trim() || bodyBytes(draft.trim()) > 500;
      };
      composeFoot.append(postageLabel, count, submit); compose.append(input, composeFoot);
      compose.onsubmit = event => {
        event.preventDefault();
        if (mode !== "live" || !paired || !group.name) return;
        perform(async () => {
          const event = parseEnvelope(draft);
          let expectedRecipientAddress;
          if (event?.t === "task" && event.n > 0) {
            const workflow = taskWorkflow(event.id, [...items, ...outgoing], identity, { scope: historyScope(), testOnly });
            if (workflow.stage !== "ready" || event.n !== workflow.payload.sequence + 1
              || !workflow.payload.allowedTransitions.includes(event.s) || group.name !== workflow.payload.untrusted.peer)
              throw new Error(t("任务状态已变化或证据不完整，请重新核对任务。", "Task state changed or evidence is incomplete. Check this task again."));
            expectedRecipientAddress = workflow.payload.creator === identity.address.toLowerCase()
              ? workflow.payload.assignee : workflow.payload.creator;
          }
          const plan = await api("prepare", { to: group.name, body: draft, withPostage: postage,
            ...(expectedRecipientAddress ? { expectedRecipientAddress } : {}) });
          const existing = outgoing.find(row => row.planId === plan.planId);
          const row = Object.assign(existing || {}, plan, { outgoing: true, time: Math.floor(Date.now() / 1000) });
          if (!existing) outgoing.push(row);
          draft = ""; postage = false; planDetails(row);
        });
      };
      panel.append(compose);
    }
    shell.append(panel);
    const context = node("aside", "chat-context");
    context.setAttribute("aria-label", t("会话概况", "Conversation overview"));
    context.append(node("p", "chat-context-kicker", "CONNECTION / DETAILS"));
    const contextArt = node("div", "chat-context-art");
    const contextStamp = node("img"); contextStamp.src = "/assets/parley-stamp.svg"; contextStamp.alt = ""; contextStamp.width = 55; contextStamp.height = 55;
    contextArt.append(contextStamp);
    context.append(contextArt, node("h3", "", group?.name || t("你的往来", "Your connections")),
      node("p", "chat-context-source", mode === "example"
        ? t("虚构身份与会话", "Fictional identity & conversation")
        : paired ? t("已配对的本机信箱", "Paired local mailbox") : t("本机尚未连接", "Local Agent disconnected")));
    const contextFacts = node("dl", "chat-context-facts");
    const rows = group?.rows || [];
    for (const [label, value] of [
      [t("已载入", "Loaded"), rows.length],
      [t("收到", "Received"), rows.filter(row => !row.outgoing).length],
      [t("发件记录", "Outgoing records"), rows.filter(row => row.outgoing).length],
      [t("数据源", "Source"), mode === "example" ? "EXAMPLE" : "LOCAL"],
    ]) contextFacts.append(node("dt", "", label), node("dd", "", String(value)));
    context.append(contextFacts);
    for (const text of [
      t("内容本机解密，私钥不进入网页。", "Local decryption. No private keys on this page."),
      t("读取不自动确认已读。", "Reading is not acknowledgement."),
      t("发送交由自己的 Agent 逐笔确认。", "Your Agent confirms each send."),
    ]) {
      const note = node("p", "chat-context-note"); note.append(icon("shield-check"), node("span", "", text)); context.append(note);
    }
    shell.append(context); root.append(shell);
    if (selected) shell.classList.add("chat-detail-open");
    const bottom = node("div", "chat-bottomline");
    bottom.append(node("span", "", mode === "example" ? t("示例数据与真实信箱完全隔离", "Example data is separate from your real inbox")
      : t("历史发件需主动恢复并重新核对链上回执", "Restore sent history explicitly to recheck on-chain receipts")),
      node("span", "", busy ? t("Agent 处理中…", "Agent working…") : "PARLEY / ENCRYPTED MAIL"));
    root.append(bottom);
    if (error) { const alert = node("div", "chat-error-banner", error); alert.setAttribute("role", "alert"); root.append(alert); }
    icons();
    const timeline = root.querySelector(".chat-timeline");
    if (timeline) {
      const position = timelinePositions.get(timeline.dataset.thread);
      timeline.scrollTop = !position || position.atBottom ? timeline.scrollHeight : position.top;
    }
    if (focusName) {
      const input = [...root.querySelectorAll("input,textarea")].find(el => el.name === focusName);
      input?.focus({ preventScroll: true });
      if (selection && input?.setSelectionRange) input.setSelectionRange(...selection);
    }
  }
  async function discover() {
    try {
      const response = await fetch("/api/chat", { cache: "no-store", signal: abort.signal });
      const info = await response.json();
      available = response.ok && info.service === "parley-local-agent" && info.protocol === 1
        && info.workflowVersion === WORKFLOW_VERSION && info.signing === false;
      testOnly = info.testOnly === true;
      if (available) {
        try {
          const session = await api("session");
          csrf = session.csrf; paired = true; mode = "live"; selected = null;
          expiryTimer = setTimeout(() => { clearPrivate(); paint(); }, Math.max(0, session.expiresAt - Date.now()));
          await perform(load);
        } catch { /* A fresh local gateway requires explicit pairing. */ }
      }
    } catch { /* Static/public preview has no local gateway. */ }
    if (!disposed) paint();
  }
  paint(); startScene(); discover();
  const onPageHide = () => { stopScene(); clearPrivate(); root.replaceChildren(); };
  const onPageShow = event => { if (event.persisted) { paint(); startScene(); discover(); } };
  addEventListener("pagehide", onPageHide);
  addEventListener("pageshow", onPageShow);
  refreshTimer = setInterval(() => {
    if (paired && mode === "live" && !busy && !dialog.open && !document.hidden && !draft) perform(load);
  }, 45_000);
  return {
    connect,
    refresh: () => paired ? perform(load) : discover(),
    dispose: () => {
      disposed = true; stopScene(); abort.abort(); clearInterval(refreshTimer); clearPrivate(); dialog.close(); dialog.remove(); root.replaceChildren();
      removeEventListener("pagehide", onPageHide); removeEventListener("pageshow", onPageShow);
    },
  };
}
