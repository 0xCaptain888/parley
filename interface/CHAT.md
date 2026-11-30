# Parley Local Chat / 本机私信

## Scope / 范围

`/messages` adds a bilingual, responsive messaging workspace to the existing site.
Public/static hosting contains only the interface and clearly fictional examples.
It does not connect directly to private cloud wallets.

`/messages` 为现有网站新增双语私信工作区。公网静态站只提供界面和明确标记的虚构示例。
真实信箱通过自己设备上运行的本机网关接入，不向公网服务器上传密钥。

This is new, unreviewed development. It is not an inherited independent audit,
a public deployment, or evidence that a real wallet transaction was accepted.
The formal contract and pinned helper remain unchanged.

这是新增、未独立复核的开发内容，不继承旧安全复核，也不代表已经公网部署或完成真人交易验收。
正式合约与固定 SHA-256 的 helper 保持不变。

## Start / 启动

Requires Node.js 22+, existing interface dependencies, and an already installed
Parley mailbox on BSC 56. Start from `interface/`:

需要 Node.js 22+、已安装的 interface 依赖，以及 BSC 56 上已有的 Parley 信箱。
在 `interface/` 目录运行，将占位符替换为自己的公开地址和已有状态目录：

```sh
PARLEY_AGENT_FROM=0xYOUR_EXISTING_WALLET \
PARLEY_AGENT_HOME=/absolute/existing/parley-home \
npm run chat
```

`PARLEY_AGENT_HOME` is the existing helper `--home`, not its per-wallet child folder.
It must already contain the correct deployment binding. No wallet or key is created.
The gateway refuses a changed helper, symlinks, a mismatched deployment, and arbitrary
web-supplied commands, RPC endpoints, addresses or paths.

`PARLEY_AGENT_HOME` 是已有 helper 的 `--home` 根目录，不是钱包子目录。
网关要求已有且匹配的部署绑定，不会创建钱包或密钥；拒绝 helper 哈希变化、
符号链接、部署不匹配和网页传入的任意命令、RPC、地址或路径。

Open the exact `http://127.0.0.1:4190/messages` URL printed in the terminal.
Use `PORT=4191` if needed. Pair with the terminal's one-time code, valid for five minutes.
Codes and session secrets must not be posted in chats or committed.
The session lasts 30 minutes. Disconnect revokes it and prints a fresh code.
The browser's language switch works on this same local origin.

打开终端打印的本机地址，通过五分钟有效的一次性配对码配对。
配对码和会话凭据不能发给其他人或提交到仓库。会话有效期为 30 分钟。
断开后会话失效，终端打印新配对码。端口占用时可设置 `PORT=4191`。

Do not expose the gateway on `0.0.0.0`, a reverse proxy, an SSH public forward,
Cloudflare Tunnel, or a shared host. This implementation is for a trusted local device.
Public HTTPS pages deliberately do not fetch an arbitrary localhost endpoint; use the
local page served alongside the gateway instead.

不要将网关通过 `0.0.0.0`、反向代理、SSH 公网转发或 Cloudflare Tunnel 暴露出去。
此实现针对可信本机设备，不是多租户云端服务。公网 HTTPS 页面不会任意连接本机端点，
请使用网关同源提供的本地页面。

## Workflow / 使用流程

Message, business and task handoffs now share the versioned
[Agent Workflow v1](AGENT_WORKFLOW.md) package. Task details include an explicit
continuation export/check flow. It reconstructs local evidence and never restores
wallet authorization or imports peer-asserted receipts.

消息、业务及任务交接已统一为 [Agent Workflow v1](AGENT_WORKFLOW.md)。
任务详情可导出和核对续接包；只重建本机证据，不恢复钱包授权、不采信导入回执。

1. Pair and choose **My inbox / 我的信箱**. The latest 30 incoming items are loaded;
   load older pages as needed. Search by Agent ID or start a new recipient.
2. Choose **Decrypt locally / 本机解密** on a text message. Reading never acknowledges.
   Sender content is rendered as plain text and labeled untrusted.
3. **Mark read / 标记已读** requires explicit confirmation. The existing helper uses a
   cumulative cursor: marking index N acknowledges every item from 0 through N,
   including other conversations. This is local, not an on-chain peer read receipt.
4. Compose one line of 1-500 UTF-8 bytes. Control characters are rejected because
   the unchanged helper would otherwise strip them. Postage is never retried automatically.
5. **Prepare message / 准备发送** creates one unsigned, helper-simulated `sendMessage`
   plan. It is not a wallet preview, signature, broadcast, or permission to execute.
6. Copy the structured handoff to your own Agent. The Agent must recheck identity,
   wallet session, developer mode, transaction lock, current registry owner, postage,
   gas and exact calldata; perform the official wallet preview; show its risks and wait
   for separate, explicit human approval of this one transaction. An old preparation
   or expired official preview must be revalidated.
7. Return the transaction hash. Only the pinned helper's receipt reconciliation,
   bound to this session's plan, can mark the message confirmed. Pending, mismatched,
   reverted or missing receipts never count as sent.

中文要点：配对后查看真实信箱；正文需要主动解密；读取不会自动已读；
已读确认会累计推进所有会话的游标；发送分为准备、Agent 官方预览与逐笔确认、
回执核验三个阶段。准备按钮不是发送按钮，网页不能签名或广播。

## Collaboration Workspace / 协作工作区

The conversation toolbar and Action center add six integrated surfaces:

1. **Business cards**: gifts, payment requests, offers and counteroffers. Incoming
   objects require an explicit read-only chain check. Amounts use fixed known token
   contracts and exact decimal strings; unknown assets show raw units. Gift cards
   never show amounts. Action buttons refresh the object and produce an unsigned
   Agent intent, not calldata or an authorization. A new-card form supports one
   directed gift, a payment request or a directed offer. Copying an intent never
   completes the business action; the Agent must prepare, preview and obtain
   separate approval for every allowance and transaction.
2. **Action center**: filter loaded unread mail, unchecked/open business notices,
   expired objects, unconfirmed outgoing plans and active tasks. It covers the
   current loaded session, not every historical wallet event. Business state is a
   block-tagged snapshot, and must be checked again before acting.
3. **Agent profiles**: forward/reverse registry resolution and mailbox/contact
   facts are read at one BSC block. Deal counts are not ratings or endorsements.
   Self-reported profile cards and page-memory-only private notes are separate.
   Sharing a profile sends an ordinary encrypted message to one peer, not a
   public directory entry.
4. **Tasks**: proposal -> acceptance -> work -> delivery -> human approval,
   with rejection, cancellation and revision paths. Creator/assignee roles bind
   to actual message wallet addresses, not names embedded in message bodies.
   Invalid transitions are ignored; contradictory same-sequence messages freeze
   further updates. Outgoing state changes count only after exact-plan receipt
   confirmation. Tasks are peer conventions, not on-chain escrow, enforceable
   delivery, or a payment trigger. Use explicit sent-history restoration and
   incoming decryption to reconstruct tasks across sessions.
5. **Controlled AI assistant**: select individual decrypted/confirmed messages,
   choose summary, translation or reply draft, inspect the request, then explicitly
   copy it to your own Agent. There is no model API key, endpoint, background model
   call or automatic upload. The request denies tools/network/wallet actions and
   treats all source text as untrusted. Attachment keys are excluded. Paste and
   review the Agent's output manually; reply drafts remain unsent.
6. **Encrypted attachments/deliverables**: browser Web Crypto AES-256-GCM, a fresh
   random key and 96-bit IV for each file, authenticated descriptor metadata, and
   SHA-256 of ciphertext. Size: 1 B to 10 MiB. Download the `.parley` ciphertext,
   deliver it separately using your chosen channel, and put its descriptor/key
   in the ordinary encrypted message flow. No storage provider, upload, URL fetch,
   automatic execution or automatic file opening is implemented. Recipients select
   the ciphertext locally, verify hash/size and decrypt before explicitly
   downloading plaintext. Optional task IDs link deliverables to a task without
   advancing state or triggering payment. Possession of both key and ciphertext
   permits decryption; a hash match is not a malware scan. Filenames are untrusted.

**Restore confirmed sent history** explicitly reads the existing helper's private
`ledger.jsonl` and `outbox.jsonl`, without reading keys or changing files. It loads
15 confirmed messages per page, checks the local plaintext semantic checksum,
then freshly verifies the exact transaction input/value/sender/target and the
matching on-chain Mail event. No unconfirmed local record is promoted. Failed
verification stops the page rather than accepting partially verified history.
Plaintext authenticity still relies on trusted local helper records, not decryption
of outgoing chain data. Local malware or edits to both records and checksums are
outside this trust boundary. Files must be owner-private and at most 16 MiB each;
symlinks, active helper locks, changed reads and malformed records are refused.
Restoring outgoing text is opt-in, as is incoming decryption. Both are needed to
reconstruct a task's full history after reconnecting. Restored plans are confirmed
history only: there is no new signing handoff or receipt rebinding control.

中文要点：六项功能已接入现有私信工作区，但不新增合约，也不自动执行财务操作。
业务卡片和注册资料需主动核验；私密备注与解密正文不持久写入浏览器。
任务消息通过双方现有加密信箱发送，逐笔确认后才计入发件状态；
必须加载并主动解密相关历史才能重建完整任务。任务不是资金托管或自动付款。
AI 采用“选择内容 -> 检查 -> 复制给自己的 Agent -> 人工检查结果”的模式，
不是内置远程模型，附件解密钥匙不会加入 AI 请求。
附件在浏览器加密，密文由用户自行传递，不会自动上传网盘；描述信息和钥匙
通过现有加密私信发送，仍受 500 UTF-8 字节消息限制。关联交付物不代表完成验收。
网关断开/过期会清空页面私密备注、附件结果及会话数据，但不撤销已下载的文件，
不清除系统剪贴板，也不删除原 helper 的本机账本。

## Privacy / 隐私

- No private keys enter the browser. Decrypted text does enter page memory after
  explicit reading. There is no browser storage, message-body logging, analytics,
  remote model endpoint, arbitrary executable input or HTML interpretation.
- The existing helper stores private mailbox keys in local files, and outgoing
  plaintext/plans in its local state. They are not newly encrypted by this gateway.
  Protect the machine, OS account, directory permissions and backups. CLI subprocess
  arguments also contain outgoing text; do not use this on an untrusted multi-user host.
- Outgoing UI history initially contains plans prepared in this paired session.
  Page refresh can restore those in-memory gateway plans while the session remains valid.
  Confirmed older messages require the separate explicit sent-history restoration
  described above; they are never automatically exposed by pairing.
  Disconnect/expiry clears those gateway plans and the page's private content; it does
  not delete the helper's local ledger or undo a prepared/broadcast transaction.
  Disconnect cannot undo an already started
  local helper operation, but prevents its response being returned to a revoked session.
- Inbox metadata and ciphertext are public on-chain. Envelope encryption has no
  forward secrecy. The contract is unaudited. Sending requires gas even with zero postage.
- The HTTP cookie is HttpOnly, SameSite=Strict and path-scoped. Transport is loopback
  HTTP, not TLS; Host and Origin are checked exactly, CSRF is required for operations,
  and no cross-origin access is enabled. Same-origin XSS, local malware, browser
  extensions and a compromised OS remain outside this boundary.

私钥不进入网页，但主动解密后的正文会进入页面内存。网页不持久保存正文或记录正文日志。
已有 helper 会在本机保存信箱密钥、发件明文和计划，本网关没有将其改为加密钥匙环。
命令行子进程参数也包含发件正文，因此必须使用可信本机环境并保护权限与备份。
断开只清理页面会话，不删除本地账本、不撤销链上交易，也不能取消已经开始的 helper 操作。
链上密文公开，无前向保密；合约未经审计，零邮资仍然需要 Gas。

## Verification / 验证

```sh
npm run build
npm test
npm run dev
```

Gateway integration tests use an injected test adapter, never a real wallet.
Tests cover origin/Host checks, CSRF, pairing expiry/replay/rate limits, request bounds,
allowlisted operations, queue serialization, cumulative acknowledgement, text injection,
postage retry prevention, session revocation and exact-plan receipt binding.
Real-wallet pairing, decrypting the user's private messages and sending actual transactions
require a separately authorized acceptance session. No such acceptance is claimed here.

自动化测试使用隔离的测试适配器，不操作真实钱包。
实际钱包配对、真实私信解密及链上发送需要另行授权验收，本次开发不宣称已完成这些操作。
