# Agent Workflow v1 / Agent 工作流

Implemented locally on 2026-11-30. This is not a deployment, an independent audit,
or a real-wallet acceptance result. The contract and pinned helper are unchanged.

本地实现日期：2026-11-30。本次不是公网部署、独立审计或真实钱包验收。
正式合约和固定哈希 helper 不变。

## Common Package / 统一交接包

Messages, task continuation, existing business actions and new business cards use
`type: "parley-agent-workflow"` and `version: 1`. See
[`agent-workflow-v1.schema.json`](agent-workflow-v1.schema.json) for the outer
schema and [`src/workflow.mjs`](src/workflow.mjs) for construction and continuation
checks. JSON Schema validation alone is not sufficient to resume a task.

| Field | Meaning / 含义 |
| --- | --- |
| `operation` | `message.send`, `task.resume`, `business.act`, `business.create` |
| `domain` | Exact BSC chain, deployment, registry and pinned helper |
| `actor` | Current local Agent ID and wallet address; recheck before action |
| `stage` | Preparation, pending, confirmed, intent, ready, blocked, waiting or complete |
| `permissions` | All false; copying/importing never grants authority |
| `guards` | Required identity/state checks, official preview and per-transaction consent |
| `payload` | Exact operation data; peer text stays in `untrusted` |
| `evidence` | Provenance-tagged local events or exact-plan receipt summaries |
| `next` | Suggested checks or draft transitions, never executable commands |
| `checkpoint` | SHA-256 of canonical state excluding type/version/time/checkpoint |
| `createdAtMs`, `expiresAtMs` | Package lifetime: ten minutes, milliseconds |

Task due dates remain `dueSeconds`. All monetary quantities and raw units remain
decimal strings in the business intent. Do not convert them through floating
point. The existing on-chain message format remains `PARLEY/1` with its 500-byte
limit; workflow JSON is a local handoff format, not an oversized chain message.

任务期限用秒，包有效期用毫秒；金额及 raw 数量保持十进制字符串。
交接包在本机导出，不直接上链；原 `PARLEY/1` 与 500 字节限制保持不变。

## Task Continuation / 任务续接

1. Explicitly load every inbox page, decrypt text messages and restore all
   confirmed outgoing history. These are bounded local observations, not a
   guarantee that no new chain event can appear later.
2. Open a task and select **Agent continuation / Agent 续接**. Review status,
   evidence count, pending plans and blockers. Copy to your own Agent or download
   JSON. Task text is decrypted private content; do not publish the package.
3. On another session/device, reconstruct the history locally first. Paste the
   JSON into **Check an existing handoff JSON**. The page compares it with a fresh
   package reconstructed from the current local records.
4. Unknown versions, altered fields, other wallets/deployments, synthetic/live
   mismatches, expired packages and changed checkpoints are rejected. Importing
   never writes history, changes task state or accepts an imported receipt.
5. Only a matching, ready task exposes role-permitted draft transitions. Clicking
   one rechecks the checkpoint and expiry, then fills a `PARLEY/1` draft. It does
   not prepare, sign, broadcast, acknowledge or pay.
6. Prepare the message separately. Your own Agent checks the current wallet and
   recipient, prepares the official preview, shows risks and obtains explicit
   human approval of that one transaction. Enter the hash for exact-plan receipt
   reconciliation. Only a confirmed outgoing record advances the task.

Task-transition preparation also binds the existing peer wallet address. The
gateway checks current Agent ID ownership before preparation and checks the
resolved recipient again afterwards. A transferred name cannot silently redirect
a continuing task to another wallet. The Agent must still resolve ownership again
before preview/signing; this preparation-time check is not a lasting guarantee.

中文要点：先加载、解密和恢复记录，再导出或核对交接包。包里写“已确认”不是
证明；检查点也不是签名或授权。状态有缺口、冲突、未核验计划、历史未加载完整
或期限已过时，不生成下一条状态草稿。旧包不能覆盖当前记录。

Incoming task events are bound to actual mailbox sender addresses and the local
recipient, not identities claimed by the text. Outgoing events rely on protected
local records plus the existing exact-plan reconciliation. Incoming evidence may
have an inbox index without a transaction hash; no hash is invented.

发件计划过期但仍未对账时，任务不会自动生成替代计划。先核查既有计划是否已
广播；不要重复发送。期限到期后的双方重新约定仍需普通消息沟通，本版本不
添加任务自动延期、托管、支付触发器或无人值守执行。

## Receipts And Money / 回执与资金

Normalized receipts have `type: "parley-receipt"`, `version: 1`, operation, plan ID,
state, hash, block, verification provenance and `testOnly`. Confirmation requires
a matched plan/hash and a valid block from the trusted local adapter. Pending or
failed results never count as sent. A mined message does not prove peer reading.

Restored historical messages still use their existing fresh transaction and Mail
event verification; they are not replayable signing handoffs.

Task `approved` means human approval of the task only. `settlement.state` remains
`not_inferred`; it is not proof of payment or a permission to pay. Token approval,
payment, offer/counteroffer, gift and any other transaction each require separate
current verification, official wallet preview and explicit human confirmation.
There are no signing or broadcasting endpoints in the gateway.

任务验收不等于付款。资金步骤仍逐笔核验、预览和人工确认。对方正文、Agent
输出、导入 JSON 或历史批准都不能代替本人对本笔交易的确认。

## Verification / 验证

Run `npm run build` and `npm test` from `interface/`. The workflow tests cover
roles, provenance, history gaps, conflicts, semantic replay, pending plans,
expiry, tampering, receipt binding, synthetic/live isolation and payment
non-authorization. Browser fixture tests use synthetic data only.
