import { bodyBytes } from "./chat-model.mjs";
import { parseUnits } from "viem";
import { ASSETS, parseEnvelope, encodeEnvelope, taskBoard, pendingActions, assistantHandoff, assistantText, sealFile, openFile, MAX_FILE } from "./collaboration.mjs";
import { MAX_WORKFLOW_CHARS, makeWorkflow, taskWorkflow, inspectTaskResume, workflowText } from "./workflow.mjs";

export function workspaceTools({ en, node, icon, action, modal, dialog, notice, api, perform, get, paint, setDraft, openPeer, planDetails, toast }) {
  const t = (zh, english) => en ? english : zh;
  const notes = new Map(), urls = new Set();
  const taskLabel = s => ({
    proposed: t("待接受", "Proposed"), accepted: t("已接受", "Accepted"), working: t("进行中", "In progress"),
    delivered: t("待验收", "Delivered"), approved: t("已验收", "Approved"),
    rejected: t("已拒绝", "Rejected"), cancelled: t("已取消", "Cancelled"),
  }[s] || s);
  const nextLabel = s => ({
    accepted: t("接受任务", "Accept task"), working: t("开始 / 请求修改", "Start / Request revision"),
    delivered: t("提交交付", "Deliver"), approved: t("确认验收", "Approve delivery"),
    rejected: t("拒绝任务", "Reject task"), cancelled: t("取消任务", "Cancel task"),
  }[s] || s);
  const businessLabel = s => ({
    open: t("进行中", "Open"), paid: t("已付款", "Paid"), settled: t("已成交", "Settled"),
    declined: t("已拒绝", "Declined"), cancelled: t("已撤回", "Cancelled"), expired: t("已过期", "Expired"),
    claimed: t("已领取", "Claimed"), empty: t("已领完", "Empty"), missing: t("不存在", "Missing"),
  }[s] || s);
  const typeLabel = type => ({ packet: t("红包", "Gift"), request: t("付款请求", "Payment request"), offer: t("报价", "Offer") }[type]);
  const actionLabel = verb => ({ claim: t("领取", "Claim"), refund: t("取回", "Refund"), pay: t("付款", "Pay"),
    decline: t("拒绝", "Decline"), cancel: t("撤回", "Cancel"), accept: t("接单", "Accept"), counter: t("还价", "Counteroffer") }[verb]);
  const stamp = value => new Date(value * 1000).toLocaleString(en ? "en-GB" : "zh-CN");
  function currentRows() {
    const state = get();
    return [...state.items, ...state.outgoing];
  }
  const tasks = () => taskBoard(currentRows(), get().identity);
  const taskPackage = id => taskWorkflow(id, currentRows(), get().identity, {
    scope: get().historyScope, testOnly: get().testOnly,
  });
  const available = () => get().mode === "live" && get().paired && !get().busy;
  function feedback() {
    const el = node("p", "chat-error"); el.setAttribute("role", "status"); return el;
  }
  function field(form, title, type = "text", value = "", max = 120) {
    const label = node("label", "", title), input = node(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") input.type = type;
    input.value = value; input.maxLength = max; label.append(input); form.append(label);
    return input;
  }
  function draftEnvelope(data, peer) {
    try {
      const body = encodeEnvelope(data);
      setDraft(body, peer); dialog.close();
      toast(t("已放入草稿，尚未准备或发送", "Added to draft. Not prepared or sent."));
    } catch (err) { toast(err.message); }
  }
  function textExport(title, text) {
    modal(title);
    const output = node("textarea", "chat-handoff");
    output.readOnly = true; output.value = text; output.setAttribute("aria-label", title);
    dialog.append(output, action(t("复制给我的 Agent", "Copy for my Agent"), "copy", async () => {
      try { await navigator.clipboard.writeText(text); toast(t("已复制，未执行", "Copied. Nothing executed.")); }
      catch { output.focus(); output.select(); }
    }, "button secondary"));
  }
  function download(bytes, filename) {
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" })); urls.add(url);
    const a = node("a"); a.href = url; a.download = filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
    a.click(); setTimeout(() => { URL.revokeObjectURL(url); urls.delete(url); }, 10_000);
  }
  function profile(peer) {
    if (!peer) return;
    const snapshot = get();
    modal(t("Agent 档案", "Agent profile"));
    const head = node("div", "workspace-profile");
    head.append(node("div", "chat-avatar", peer[0].toUpperCase()), node("h3", "", peer));
    dialog.append(head);
    const facts = node("dl", "chat-plan-facts");
    const status = notice(snapshot.mode === "example" ? t("虚构身份，无注册核验。", "Fictional identity. No registry verification.") : t("尚未核验本次注册信息。", "Current registry information has not been checked."));
    dialog.append(status, facts);
    const check = action(t("核验注册信息", "Check registry"), "shield-check", () => perform(async () => {
      const result = await api("profile", { name: peer });
      if (get().epoch !== snapshot.epoch || !dialog.open) return;
      status.textContent = t("链上注册信息已核验，不代表服务质量或安全背书。", "Registry facts checked. Not an endorsement of quality or safety.");
      facts.replaceChildren();
      for (const [label, value] of [
        ["Agent ID", result.name], [t("钱包", "Wallet"), result.address], [t("网络", "Network"), "BSC 56"],
        [t("核验区块", "Checked block"), result.block],
        [t("信箱", "Mailbox"), result.mailboxOpen ? t("已开通", "Open") : t("未开通", "Not open")],
        [t("邮资", "Postage"), `${result.postage} BNB`],
        [t("BNB 标识", "BNB identifier"), "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"],
        [t("我的联系人设置", "My contact settings"), result.blocked ? t("已屏蔽", "Blocked") : result.allowed ? t("已允许", "Allowed") : t("陌生人", "Stranger")],
        [t("链上成交计数", "On-chain deal count"), result.dealsDone],
      ]) facts.append(node("dt", "", label), node("dd", "", value));
    }), "button secondary");
    check.disabled = !available(); dialog.append(check);
    const form = node("form", "chat-pair-form");
    const memo = field(form, t("我的私密备注 · 仅本页会话", "My private note · Page session only"), "textarea", notes.get(peer) || "", 400);
    const save = action(t("保存备注", "Save note"), "check", null, "button secondary"); save.type = "submit";
    save.disabled = !available();
    form.append(save); form.onsubmit = event => { event.preventDefault(); notes.set(peer, memo.value); toast(t("备注已保留在页面内存", "Note kept in page memory.")); };
    dialog.append(node("h3", "", t("未核验资料", "Unverified information")), notice(t("联系人自述、能力和协作承诺均不是链上认证。私密备注不会发送给对方。", "Contact descriptions, capabilities and promises are not chain-verified. Private notes are not sent to the peer.")), form);
    const declaration = currentRows().filter(r => !r.outgoing && r.from === peer && parseEnvelope(r.body)?.t === "profile").at(-1);
    if (declaration) {
      const data = parseEnvelope(declaration.body), body = node("div", "workspace-declaration");
      body.dataset.untrusted = "true";
      body.append(node("p", "", data.bio), node("p", "", data.skills || ""),
        node("small", "workspace-token", `${t("自述来源", "Self-reported source")} · #${declaration.index} · ${declaration.senderAddress}`));
      dialog.append(body);
    } else dialog.append(notice(t("暂无已解密的联系人自述", "No decrypted self-reported profile.")));
    const share = action(t("分享我的名片", "Share my profile"), "contact-round", () => {
      modal(t("我的名片", "My profile"));
      dialog.append(notice(t("自述只发给当前联系人，不是全站公开档案，也不代表平台认证。", "Shared only with this peer, not a public directory or platform certification.")));
      const form = node("form", "chat-pair-form"), bio = field(form, t("简介", "Bio"), "text", "", 100),
        skills = field(form, t("能力 / 服务", "Skills / services"), "text", "", 60), error = feedback();
      bio.required = true;
      const submit = action(t("放入草稿", "Add to draft"), "arrow-up-right", null, "button"); submit.type = "submit";
      form.append(error, submit); dialog.append(form);
      form.onsubmit = event => {
        event.preventDefault();
        const data = { t: "profile", id: crypto.randomUUID(), bio: bio.value.trim(), ...(skills.value.trim() ? { skills: skills.value.trim() } : {}) };
        try { encodeEnvelope(data); draftEnvelope(data, peer); }
        catch { error.textContent = t("请缩短资料，整条消息不得超过 500 字节。", "Shorten the profile to fit a 500-byte message."); }
      };
    }, "button secondary");
    share.disabled = !available(); dialog.append(share);
  }
  function createTask(peer) {
    modal(t("发起协作", "New collaboration"));
    dialog.append(notice(t("任务是双方消息约定，不是链上托管或付款。状态变更也需分别发送并核验回执。", "Tasks are peer agreements, not escrow or payment. Each state change must be sent and receipt-verified separately.")));
    const form = node("form", "chat-pair-form");
    const title = field(form, t("任务名称", "Task title"), "text", "", 80); title.required = true;
    const due = field(form, t("交付期限", "Due date"), "datetime-local"); due.required = true;
    const note = field(form, t("范围与交付物", "Scope & deliverable"), "text", "", 120);
    const error = feedback(), submit = action(t("放入草稿", "Add to draft"), "arrow-up-right", null, "button");
    submit.type = "submit"; submit.disabled = !available();
    form.append(error, submit); dialog.append(form);
    form.onsubmit = event => {
      event.preventDefault();
      const seconds = Math.floor(new Date(due.value).getTime() / 1000);
      if (!Number.isSafeInteger(seconds) || seconds <= Date.now() / 1000) { error.textContent = t("请选择未来的期限", "Choose a future deadline."); return; }
      try {
        const data = { t: "task", id: crypto.randomUUID(), s: "proposed", n: 0, title: title.value.trim(), due: seconds,
          ...(note.value.trim() ? { note: note.value.trim() } : {}) };
        encodeEnvelope(data); draftEnvelope(data, peer);
      } catch (err) { error.textContent = t("内容无效或超过 500 字节，请缩短任务描述。", "Invalid content or more than 500 bytes. Shorten the task description."); }
    };
  }
  function taskDetails(task) {
    modal(t("协作进度", "Collaboration progress"));
    dialog.append(node("h3", "", task.title), node("span", "workspace-state", taskLabel(task.state)),
      notice(`${t("交付期限", "Due date")} · ${stamp(task.due)}`),
      notice(t("仅依据已解密收件和已核验发件；加载并解密完整历史后再判断。人工验收不等于付款。", "Based only on decrypted incoming and receipt-verified outgoing messages. Load and decrypt full history before judging. Approval is not payment.")));
    if (task.due <= Date.now() / 1000 && !["approved", "cancelled", "rejected"].includes(task.state))
      dialog.append(notice(t("已超过约定交付期限，请双方核对进展。", "The agreed deadline has passed. Check progress with your peer.")));
    if (task.conflict) dialog.append(notice(t("检测到冲突状态，请与对方核对，已禁用后续更新。", "Conflicting events detected. Further updates are disabled; verify with your peer.")));
    if (task.incomplete) dialog.append(notice(t("任务序列有缺口，请加载并解密历史后再继续。", "Task sequence has a gap. Load and decrypt history before continuing.")));
    const steps = node("ol", "workspace-steps");
    for (const e of task.events) {
      const li = node("li"); li.append(node("strong", "", taskLabel(e.data.s)),
        node("span", "", e.data.note || e.data.title || ""), node("small", "", `${e.actor} · ${stamp(e.row.time)}`)); steps.append(li);
    }
    dialog.append(steps);
    const continuation = action(t("Agent 续接", "Agent continuation"), "history", () => taskContinuation(task.id), "button secondary");
    continuation.disabled = !available(); dialog.append(continuation);
    const deliverables = currentRows().filter(row => {
      const data = parseEnvelope(row.body), actor = (row.outgoing ? get().identity?.address : row.senderAddress)?.toLowerCase();
      const receiver = (row.outgoing ? row.recipientAddress : get().identity?.address)?.toLowerCase();
      return data?.t === "file" && data.task === task.id && (!row.outgoing || row.status === "confirmed")
        && [task.creator, task.assignee].includes(actor) && receiver === (actor === task.creator ? task.assignee : task.creator);
    });
    if (deliverables.length) {
      dialog.append(node("h3", "", t("关联交付物", "Linked deliverables")));
      for (const row of deliverables) {
        const data = parseEnvelope(row.body);
        dialog.append(action(data.name, "paperclip", () => receiveAttachment(data), "button secondary"));
      }
      dialog.append(notice(t("交付物只是附件记录，不会自动推进验收或触发付款。", "Deliverables are attachment records. They never advance approval or trigger payment automatically.")));
    }
    const pending = get().outgoing.some(r => !["confirmed", "failed"].includes(r.status) && parseEnvelope(r.body)?.id === task.id);
    if (pending) dialog.append(notice(t("此任务已有待处理的发件计划，请先核验，避免重复状态。", "This task has a pending outgoing plan. Reconcile it before another update.")));
    const form = node("div", "chat-pair-form");
    const note = field(form, t("更新说明", "Update note"), "text", "", 120);
    const controls = node("div", "workspace-actions");
    const workflow = taskPackage(task.id);
    if (workflow.payload.blockers.includes("history_not_fully_loaded_and_decrypted"))
      dialog.append(notice(t("请先加载全部收件、解密文本，并恢复全部已确认发件，再更新任务。", "Load all inbox pages, decrypt text and restore all confirmed sent history before updating this task.")));
    for (const state of workflow.payload.allowedTransitions) {
      const button = action(state === "working" ? task.state === "delivered" ? t("请求修改", "Request revision") : t("开始任务", "Start task") : nextLabel(state), state === "approved" ? "check" : "arrow-up-right", () => {
        const current = taskPackage(task.id);
        if (!inspectTaskResume(workflow, current).ok || !current.payload.allowedTransitions.includes(state)) {
          toast(t("状态已变化，请重新打开任务。", "State changed. Reopen this task.")); return;
        }
        draftEnvelope({ t: "task", id: task.id, s: state, n: current.payload.sequence + 1,
          ...(note.value.trim() ? { note: note.value.trim() } : {}) }, task.peer);
      }, "button secondary");
      button.disabled = !available() || pending; controls.append(button);
    }
    form.append(controls); dialog.append(form);
  }
  function taskContinuation(id) {
    const snapshot = get(), workflow = taskPackage(id);
    modal(t("Agent 续接", "Agent continuation"));
    const stateLabels = {
      ready: t("可准备下一条任务消息", "Ready for the next task draft"),
      blocked: t("等待证据核对", "Evidence checks required"),
      complete: t("任务流程已结束", "Task lifecycle complete"),
      waiting_for_peer: t("等待对方更新", "Waiting for peer"),
    };
    dialog.append(node("span", "workspace-state", stateLabels[workflow.stage]),
      notice(t("交接包只用于核对和准备草稿，不恢复钱包授权。任务验收不代表付款。导出内容含已解密的任务记录，仅交给自己的 Agent。", "Packages support checks and drafts only, never restore wallet authority. Task approval is not payment. Exports contain decrypted task records; share only with your own Agent.")));
    const facts = node("dl", "chat-plan-facts");
    for (const [label, value] of [
      [t("任务编号", "Task ID"), id], [t("当前状态", "Current state"), taskLabel(workflow.payload.state)],
      [t("已核对事件", "Checked events"), workflow.evidence.length],
      [t("待核验计划", "Unreconciled plans"), workflow.payload.pendingPlans.length],
      [t("检查点", "Checkpoint"), workflow.checkpoint],
    ]) facts.append(node("dt", "", label), node("dd", "", String(value)));
    dialog.append(facts);
    const blockerLabels = {
      conflicting_events: t("存在冲突事件", "Conflicting events"),
      missing_task_sequence: t("任务序列不完整", "Incomplete task sequence"),
      history_not_fully_loaded_and_decrypted: t("需加载全部收件、解密文本并恢复全部发件", "Load all inbox pages, decrypt text and restore all sent history"),
      pending_plan_requires_reconciliation: t("先核验待处理计划，不能重复准备", "Reconcile pending plans before preparing another"),
      deadline_requires_peer_reconfirmation: t("交付期限已过，需与对方重新确认", "Deadline passed; reconfirm with peer"),
      task_sequence_limit: t("已达到任务消息序列上限", "Task sequence limit reached"),
    };
    for (const reason of workflow.payload.blockers) dialog.append(notice(blockerLabels[reason]));
    const controls = node("div", "workspace-actions");
    controls.append(action(t("复制给我的 Agent", "Copy for my Agent"), "copy", async () => {
      try { await navigator.clipboard.writeText(workflowText(workflow)); toast(t("已复制，未执行", "Copied. Nothing executed.")); }
      catch { textExport(t("Agent 交接包", "Agent package"), workflowText(workflow)); }
    }, "button secondary"),
    action(t("下载交接 JSON", "Download handoff JSON"), "download", () =>
      download(new TextEncoder().encode(JSON.stringify(workflow, null, 2)), `parley-task-${id}.json`), "button secondary"));
    dialog.append(controls);
    const form = node("form", "chat-pair-form");
    const input = field(form, t("检查已有交接 JSON", "Check an existing handoff JSON"), "textarea", "", MAX_WORKFLOW_CHARS);
    const status = feedback(), result = node("div", "chat-pair-form");
    const check = action(t("与当前记录核对", "Check against current records"), "shield-check", null, "button secondary");
    check.type = "submit"; form.append(check, status, result); dialog.append(form);
    input.oninput = () => { result.replaceChildren(); status.textContent = ""; };
    form.onsubmit = event => {
      event.preventDefault(); result.replaceChildren();
      if (!available() || get().epoch !== snapshot.epoch) return;
      let current;
      try { current = taskPackage(id); } catch { status.textContent = t("本机记录不足，请重新加载。", "Insufficient local records. Reload history."); return; }
      const verdict = inspectTaskResume(input.value, current);
      const errors = {
        BAD_WORKFLOW: t("不是受支持的任务交接包。", "Unsupported task package."),
        EXPIRED_WORKFLOW: t("交接包已过期或时间无效，请重新导出。", "Package expired or time invalid. Export a fresh one."),
        STALE_OR_CHANGED_WORKFLOW: t("交接包与当前证据不一致，未恢复任何状态。", "Package differs from current evidence. No state restored."),
      };
      status.className = verdict.ok ? "chat-disclosure" : "chat-error";
      status.textContent = verdict.ok ? t("与当前本机记录一致。仅可准备草稿，未授权交易。", "Matches current local records. Draft preparation only; no transaction authorized.") : errors[verdict.code];
      if (!verdict.ok || verdict.stage !== "ready") return;
      const note = field(result, t("更新说明", "Update note"), "text", "", 120);
      const actions = node("div", "workspace-actions");
      for (const state of verdict.allowedTransitions) {
        actions.append(action(nextLabel(state), state === "approved" ? "check" : "arrow-up-right", () => {
          if (!available() || get().epoch !== snapshot.epoch) return;
          const latest = taskPackage(id), recheck = inspectTaskResume(input.value, latest);
          if (!recheck.ok || !recheck.allowedTransitions.includes(state)) {
            result.replaceChildren(); status.textContent = t("状态已变化或交接过期，请重新核对。", "State changed or package expired. Check again."); return;
          }
          draftEnvelope({ t: "task", id, s: state, n: latest.payload.sequence + 1,
            ...(note.value.trim() ? { note: note.value.trim() } : {}) }, latest.payload.untrusted.peer);
        }, "button secondary"));
      }
      result.append(actions);
    };
  }
  function board(peer) {
    modal(t("协作任务", "Collaborations"));
    const list = tasks().filter(task => !peer || task.peer === peer);
    dialog.append(notice(t("本次已加载、解密及核验的任务。未发送的草稿不会改变双方状态。", "Tasks from this session's loaded, decrypted and verified history. Unsent drafts do not change peer state.")));
    for (const task of list) {
      const button = node("button", "workspace-list-row");
      button.type = "button"; button.append(icon("clipboard-list"), node("strong", "", task.title),
        node("span", "workspace-state", task.conflict ? t("冲突", "Conflict") : taskLabel(task.state)));
      button.onclick = () => taskDetails(task); dialog.append(button);
    }
    if (!list.length) dialog.append(notice(t("暂无可确认的任务", "No confirmed tasks yet.")));
    if (peer) { const create = action(t("发起协作", "New collaboration"), "plus", () => createTask(peer), "button"); create.disabled = !available(); dialog.append(create); }
  }
  function attachments(peer) {
    modal(t("加密附件", "Encrypted attachment"));
    const snapshot = get();
    dialog.append(notice(t("文件只在浏览器中加密，不上传服务器。下载 .parley 密文后自行交给对方；解密钥匙通过加密私信单独发送。持有钥匙和密文的人均可解密。上限 10 MiB。", "Files are encrypted only in your browser, not uploaded. Deliver the downloaded .parley ciphertext yourself; send its key separately through encrypted chat. Anyone holding both can decrypt. Limit: 10 MiB.")));
    const input = node("input"); input.type = "file"; input.setAttribute("aria-label", t("选择附件", "Choose attachment"));
    const taskSelect = node("select"); taskSelect.setAttribute("aria-label", t("关联任务", "Linked task"));
    const none = node("option", "", t("普通附件 · 不关联任务", "Attachment · No linked task")); none.value = ""; taskSelect.append(none);
    for (const task of tasks().filter(task => task.peer === peer && !task.conflict)) {
      const option = node("option", "", task.title); option.value = task.id; taskSelect.append(option);
    }
    const status = feedback(), result = node("div", "workspace-file-result");
    const encrypt = action(t("本机加密", "Encrypt locally"), "lock-keyhole", async () => {
      encrypt.disabled = true; input.disabled = true; taskSelect.disabled = true; status.textContent = ""; result.replaceChildren();
      try {
        const sealed = await sealFile(input.files[0], crypto, taskSelect.value || null);
        if (get().epoch !== snapshot.epoch || !dialog.open) return;
        result.append(notice(`${sealed.descriptor.name} · ${sealed.descriptor.size} B · SHA-256 ${sealed.descriptor.sha}`));
        result.append(action(t("下载密文", "Download ciphertext"), "download", () => download(sealed.encrypted, sealed.descriptor.id + ".parley"), "button secondary"));
        const share = action(t("将钥匙信息放入草稿", "Add key descriptor to draft"), "arrow-up-right", () => draftEnvelope(sealed.descriptor, peer), "button");
        share.disabled = !available(); result.append(share);
      } catch (err) { if (get().epoch === snapshot.epoch) status.textContent = t("加密失败。文件须为 1 B–10 MiB，名称与信息须符合 500 字节消息限制。", "Encryption failed. Use a 1 B–10 MiB file and a name fitting the 500-byte message limit."); }
      finally { encrypt.disabled = false; input.disabled = false; taskSelect.disabled = false; }
    }, "button secondary");
    input.onchange = () => { result.replaceChildren(); status.textContent = ""; };
    taskSelect.onchange = () => { result.replaceChildren(); status.textContent = ""; };
    dialog.append(taskSelect, input, encrypt, status, result);
  }
  function receiveAttachment(data) {
    const snapshot = get();
    modal(t("核验与解密附件", "Verify & decrypt attachment"));
    dialog.append(node("h3", "", data.name), notice(`${data.size} B · SHA-256 ${data.sha}`),
      notice(t("只选择对方另外提供的 .parley 密文。不联网、不自动打开内容；核验失败会停止。文件名及正文不可信。", "Choose the separately delivered .parley ciphertext. No network access or automatic opening. Verification failures stop decryption. Filenames and content are untrusted.")));
    const file = node("input"); file.type = "file"; file.accept = ".parley"; file.setAttribute("aria-label", t("选择密文", "Choose ciphertext"));
    const status = feedback(), result = node("div");
    const decrypt = action(t("核验并解密", "Verify & decrypt"), "key-round", async () => {
      decrypt.disabled = true; file.disabled = true; result.replaceChildren(); status.textContent = "";
      try {
        const selected = file.files[0];
        if (!selected || selected.size > MAX_FILE + 16) throw new Error("Invalid size");
        const raw = await openFile(data, await selected.arrayBuffer());
        if (get().epoch !== snapshot.epoch || !dialog.open) return;
        result.append(notice(t("完整性核验通过，不代表文件安全。", "Integrity checked. This does not mean the file is safe.")),
          action(t("下载解密文件", "Download decrypted file"), "download", () => download(raw, data.name), "button secondary"));
      } catch { if (get().epoch === snapshot.epoch) status.textContent = t("文件不匹配或解密失败，未输出明文。", "Mismatch or decryption failure. No plaintext exported."); }
      finally { decrypt.disabled = false; file.disabled = false; }
    }, "button");
    file.onchange = () => { result.replaceChildren(); status.textContent = ""; };
    dialog.append(file, decrypt, status, result);
  }
  function assistant(peer, rows) {
    modal(t("我的 AI 助手", "My AI assistant"));
    dialog.append(notice(t("主动选择本次要交给自己 Agent 的内容。不会连接远程模型或自动上传；复制后由你的 Agent 处理，其结果也须人工检查。", "Choose content to give your own Agent. No remote model connection or automatic upload. Your Agent handles the copied request; review its output.")));
    const form = node("div", "chat-pair-form");
    const select = node("select"); select.setAttribute("aria-label", t("助手模式", "Assistant mode"));
    for (const [value, label] of [["summary", t("会话摘要", "Conversation summary")], ["translate", t("翻译", "Translation")], ["draft", t("回复草稿", "Reply draft")]]) {
      const option = node("option", "", label); option.value = value; select.append(option);
    }
    const sources = rows.filter(r => typeof r.body === "string" && (!r.outgoing || r.status === "confirmed")).slice(-20);
    const chosen = new Set();
    const list = node("div", "workspace-source-list");
    for (const row of sources) {
      const label = node("label", "workspace-source");
      const check = node("input"); check.type = "checkbox";
        check.onchange = () => { check.checked ? chosen.add(row) : chosen.delete(row); prepare.disabled = !chosen.size; prepared.replaceChildren(); };
      label.append(check, node("span", "", assistantText(row.body))); list.append(label);
    }
    const prepared = node("div"), error = feedback();
    const prepare = action(t("生成 Agent 请求", "Build Agent request"), "sparkles", () => {
      const text = assistantHandoff(select.value, [...chosen], peer, en);
      prepared.replaceChildren();
      const output = node("textarea", "chat-handoff"); output.readOnly = true; output.value = text;
      output.setAttribute("aria-label", t("助手请求", "Assistant request"));
      prepared.append(output, action(t("复制选中内容给 Agent", "Copy selected content to Agent"), "copy", async () => {
        try { await navigator.clipboard.writeText(text); toast(t("已复制选中内容", "Selected content copied.")); }
        catch { output.focus(); output.select(); }
      }, "button secondary"));
    }, "button secondary");
    prepare.disabled = true;
    select.onchange = () => { prepared.replaceChildren(); };
    const response = field(form, t("粘贴 Agent 的结果 · 仍需人工核对", "Paste Agent output · Human review required"), "textarea", "", 4000);
    const use = action(t("检查后放入回复草稿", "Review and use as reply draft"), "arrow-up-right", () => {
      const text = response.value.trim();
      if (!text || bodyBytes(text) > 500 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text) || text.startsWith("--") || parseEnvelope(text)) {
        error.textContent = t("请整理为 1–500 字节的普通单行回复，不能包含协作指令。", "Use 1–500 bytes of plain single-line reply, without collaboration commands."); return;
      }
      setDraft(text, peer); dialog.close(); toast(t("仅填入草稿，未发送", "Draft only. Not sent."));
    }, "button");
    use.disabled = !available();
    form.append(use);
    dialog.append(select, list, prepare, prepared, form, error);
    if (!sources.length) dialog.append(notice(t("先主动解密需要处理的消息。", "Explicitly decrypt the messages first.")));
  }
  function pending() {
    modal(t("待办中心", "Action center"));
    const all = pendingActions(get().items, get().outgoing, tasks());
    dialog.append(notice(t("覆盖本次已加载的邮件、业务卡片、任务与发件计划；不是完整链上账本。", "Covers loaded mail, business cards, tasks and outgoing plans in this session, not the full on-chain ledger.")));
    const modes = node("select"); modes.setAttribute("aria-label", t("待办筛选", "Filter actions"));
    for (const [value, label] of [["all", t("全部", "All")], ["unread", t("未读", "Unread")], ["plan", t("待 Agent 处理", "Awaiting Agent")],
      ["business", t("业务操作", "Business")], ["expired", t("已过期待处理", "Expired")], ["task", t("协作", "Tasks")]]) {
      const option = node("option", "", label); option.value = value; modes.append(option);
    }
    const list = node("div");
    const render = () => {
      list.replaceChildren();
      for (const item of all.filter(item => modes.value === "all" || modes.value === item.type)) {
        const button = node("button", "workspace-list-row"); button.type = "button";
        const label = item.type === "task" ? item.task.title : item.type === "plan" ? t("计划待核验", "Plan needs reconciliation")
          : item.type === "unread" ? `${t("未读邮件", "Unread mail")} #${item.row.index}`
            : item.row.business ? `${typeLabel(item.row.business.type)} #${item.row.business.id}` : `${t("业务通知待核验", "Business notice unchecked")} #${item.row.index}`;
        button.append(icon(item.type === "task" ? "clipboard-list" : "mail"), node("strong", "", label),
          node("span", "", item.peer || t("未知身份", "Unknown identity")));
        button.onclick = () => {
          if (item.type === "task") taskDetails(item.task);
          else if (item.type === "plan") planDetails(item.row);
          else { dialog.close(); openPeer(item.peer, item.row.index); }
        };
        list.append(button);
      }
      if (!list.children.length) list.append(notice(t("当前筛选没有待办", "No actions in this filter.")));
    };
    modes.onchange = render; dialog.append(modes, list); render();
  }
  async function businessIntent(row, verb) {
    await perform(async () => {
      const fresh = await api("business", { index: row.index });
      row.business = fresh;
      if (!fresh.actions.includes(verb)) throw new Error(t("状态已变化，请重新核对。", "State changed. Check the object again."));
      const intent = { type: "parley-business-intent", authorization: false, chainId: 56,
        contract: "0x374499188212a01e3614bc58afe7f71f03a3d22e", operation: `${fresh.type}.${verb}`,
        object: fresh, wallet: get().identity?.address, sourceInboxIndex: row.index };
      textExport(t("交给我的 Agent", "Hand off to my Agent"), workflowText(makeWorkflow({
        operation: "business.act", identity: get().identity, testOnly: get().testOnly, stage: "intent",
        payload: { intent, constraints: "Prepare only this operation. Counteroffers require explicit new amounts and expiry. No automatic completion." },
        next: ["refresh_business_state", "prepare_exact_operation", "official_wallet_preview", "wait_for_separate_human_confirmation"],
      })));
    });
  }
  function createBusiness(peer) {
    modal(t("新的业务卡片", "New business card"));
    dialog.append(notice(t("这里生成业务意向，不生成交易。交给自己的 Agent 核对参数、准备交易并逐笔确认。红包金额只出现在私密创建表单和 Agent 请求中，不展示在红包卡片。", "This creates an intent, not a transaction. Your Agent checks parameters, prepares transactions and obtains per-transaction approval. Gift amounts appear only in this private creation form and Agent request, never on gift cards.")));
    const form = node("form", "chat-pair-form"), select = node("select");
    select.setAttribute("aria-label", t("业务类型", "Business type"));
    for (const [value, label] of [["request", t("付款请求", "Payment request")], ["offer", t("定向报价", "Directed offer")], ["packet", t("定向红包", "Directed gift")]]) {
      const option = node("option", "", label); option.value = value; select.append(option);
    }
    const fields = node("div", "chat-pair-form"), error = feedback();
    let token, amount, wantToken, want, ttl;
    const render = () => {
      fields.replaceChildren();
      const chooseToken = (label, initial) => {
        const wrap = node("label", "", label), input = node("select");
        for (const symbol of select.value === "packet" ? ["BNB"] : ["BNB", "USDT", "USDC"]) {
          const o = node("option", "", symbol); o.value = symbol; input.append(o);
        }
        input.value = initial; wrap.append(input); fields.append(wrap); return input;
      };
      token = chooseToken(select.value === "offer" ? t("我给出", "I give") : t("币种", "Asset"), select.value === "packet" ? "BNB" : "USDT");
      amount = field(fields, t("精确数量", "Exact amount"), "text", "", 40); amount.required = true; amount.inputMode = "decimal";
      if (select.value === "offer") {
        wantToken = chooseToken(t("我希望收到", "I want"), "BNB");
        want = field(fields, t("希望收到的精确数量", "Exact amount to receive"), "text", "", 40); want.required = true; want.inputMode = "decimal";
      }
      ttl = field(fields, t("有效期（秒）", "Validity (seconds)"), "number", "3600", 7);
      ttl.min = "60"; ttl.max = "2592000"; ttl.required = true; error.textContent = "";
    };
    const submit = action(t("生成 Agent 请求", "Build Agent request"), "arrow-up-right", null, "button");
    submit.type = "submit"; submit.disabled = !available();
    form.append(select, fields, error, submit); dialog.append(form);
    select.onchange = render; render();
    form.onsubmit = event => {
      event.preventDefault();
      const validAmount = text => /^\d{1,18}(?:\.\d{1,18})?$/.test(text) && BigInt(text.replace(".", "")) > 0n;
      const n = Number(ttl.value);
      if (!validAmount(amount.value) || !Number.isSafeInteger(n) || n < 60 || n > 2592000 ||
        (select.value === "offer" && (!validAmount(want.value) || token.value === wantToken.value))) {
        error.textContent = t("请输入有效精确数量、不同交易币种和 60–2592000 秒有效期。Agent 还会核对合约限制。", "Enter exact positive amounts, different swap assets, and a validity of 60–2592000 seconds. The Agent also checks contract limits."); return;
      }
      const intent = {
        type: "parley-create-business-intent", authorization: false, chainId: 56,
        contract: "0x374499188212a01e3614bc58afe7f71f03a3d22e", operation: `${select.value}.create`,
        from: get().identity?.address, recipient: peer, ttlSeconds: n, amount: amount.value, token: token.value,
        tokenAddress: ASSETS[token.value], decimals: 18, amountRaw: parseUnits(amount.value, 18).toString(),
        ...(select.value === "offer" ? { wantAmount: want.value, wantToken: wantToken.value,
          wantTokenAddress: ASSETS[wantToken.value], wantDecimals: 18, wantAmountRaw: parseUnits(want.value, 18).toString() } : {}),
      };
      textExport(t("交给我的 Agent", "Hand off to my Agent"), workflowText(makeWorkflow({
        operation: "business.create", identity: get().identity, testOnly: get().testOnly, stage: "intent",
        payload: { intent, constraints: "Use exact assets and quantities. For a gift use one directed recipient and amount as per-recipient quantity. Do not open a mailbox, substitute parameters, infer payment approval or raise limits." },
        next: ["verify_exact_parameters_and_limits", "prepare_exact_operation", "official_wallet_preview", "wait_for_separate_human_confirmation"],
      })));
    };
  }
  function renderBusiness(row) {
    const content = node("div", "workspace-business");
    const kind = row.kind === 10 ? "packet" : row.kind < 30 ? "request" : "offer", data = row.business;
    const heading = node("div", "workspace-business-head");
    heading.append(icon(kind === "packet" ? "gift" : kind === "request" ? "receipt-text" : "arrow-left-right"),
      node("strong", "", typeLabel(kind)), node("span", "workspace-state", data ? businessLabel(data.state) : t("待核验", "Unchecked")));
    content.append(heading);
    if (data) {
      content.append(node("span", "chat-kicker", `#${data.id} / ${data.type.toUpperCase()}`));
      const asset = value => `${value.amount} ${value.symbol}${value.known ? "" : t("（原始单位）", " (raw units)")}`;
      if (data.type === "request") content.append(node("p", "workspace-business-value", asset(data.pay)));
      if (data.type === "offer") content.append(node("p", "workspace-business-value", `${asset(data.give)} → ${asset(data.want)}`));
      for (const value of [data.pay, data.give, data.want].filter(Boolean)) content.append(node("small", "workspace-token", `${value.symbol} · ${value.address}`));
      if (kind === "packet") content.append(node("p", "", t(`${data.claimed} / ${data.shares} 份已领取`, `${data.claimed} / ${data.shares} claimed`)));
      content.append(node("small", "", `${t("到期", "Expires")} · ${stamp(data.expiry)}`));
      if (data.expired) content.append(node("small", "chat-error", t("已过期，不会自动退款。", "Expired. Refunds are not automatic.")));
    }
    const controls = node("div", "workspace-actions");
    const refresh = action(t("核验业务状态", "Check business state"), "refresh-cw", () => perform(async () => { row.business = await api("business", { index: row.index }); }), "tool-button");
    refresh.disabled = !available(); controls.append(refresh);
    for (const verb of data?.actions || []) {
      const button = action(`${actionLabel(verb)} · Agent`, "arrow-up-right", () => businessIntent(row, verb), "button small secondary");
      button.disabled = !available(); controls.append(button);
    }
    content.append(controls, node("small", "chat-untrusted", t("链上状态快照 · 操作须由自己的 Agent 逐笔确认", "Chain snapshot · Each action requires your Agent's approval")));
    return content;
  }
  function renderEnvelope(row, data) {
    const content = node("div", "workspace-envelope");
    content.append(icon(data.t === "file" ? "paperclip" : data.t === "profile" ? "contact-round" : "clipboard-list"),
      node("strong", "", data.t === "file" ? data.name : data.t === "profile" ? t("Agent 名片", "Agent profile") : data.title || taskLabel(data.s)));
    content.append(node("span", "workspace-state", data.t === "file" ? `${data.size} B · AES-GCM` : data.t === "profile" ? data.bio : `${taskLabel(data.s)} · #${data.n}`));
    if (data.t === "file" && data.task) content.append(node("small", "", `${t("任务交付物", "Task deliverable")} · ${data.task.slice(0, 8)}`));
    const button = action(data.t === "file" ? t("核验附件", "Verify attachment") : data.t === "profile" ? t("查看档案", "View profile") : t("查看任务", "View task"), "arrow-up-right",
      () => data.t === "file" ? receiveAttachment(data) : data.t === "profile" ? profile(row.outgoing ? row.to : row.from) : board(row.outgoing ? row.to : row.from), "button small secondary");
    button.disabled = get().mode !== "live"; content.append(button);
    content.append(node("small", "chat-untrusted", t("消息数据 · 不是自动执行指令", "Message data · Never auto-executed")));
    return content;
  }
  function toolbar(peer, rows) {
    const bar = node("div", "workspace-toolbar");
    const label = node("span", "chat-kicker", "CONVERSATION / WORKSPACE"); bar.append(label);
    for (const [title, name, handler] of [
      [t("Agent 档案", "Agent profile"), "contact-round", () => profile(peer)],
      [t("新的业务卡片", "New business card"), "receipt-text", () => createBusiness(peer)],
      [t("协作任务", "Collaborations"), "clipboard-list", () => board(peer)],
      [t("加密附件", "Encrypted attachment"), "paperclip", () => attachments(peer)],
      [t("我的 AI 助手", "My AI assistant"), "sparkles", () => assistant(peer, rows)],
    ]) {
      const button = action(title, name, handler); button.disabled = get().busy || !peer; bar.append(button);
    }
    return bar;
  }
  return { toolbar, pending, profile, board, renderBusiness, renderEnvelope, count: () => pendingActions(get().items, get().outgoing, tasks()).length,
    clear: () => { notes.clear(); for (const url of urls) URL.revokeObjectURL(url); urls.clear(); } };
}
