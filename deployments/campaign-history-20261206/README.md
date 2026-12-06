# Completed campaign history / 已完成活动历史

Status: **implemented and verified locally; not yet published**.

- Mainnet capture independently checked public campaign #1 storage on two BSC RPCs at block **137705210** (64 confirmations), then checked **66 canonical PacketClaimed events and 66 successful receipts**, with no duplicate claim wallets or transactions. Remaining balance and unclaimed shares are zero. Completed on **2026-12-06 13:10 UTC+8**.
- Public archive: `interface/site/campaign/history.json`. Claim transaction/block hashes and timestamps are public; no wallet sessions, participant-name mappings, private messages or mailbox keys are included. Monetary amounts remain hidden on gift surfaces.
- Home, `/packets` and `/campaign/p/1` independently load the historical evidence. A completed status, 66/66 progress, zero remaining gifts, completion time and all 66 BscScan receipt links remain available even if live RPC is down. No history claim button exists. Claims do not establish distinct-human counts or competition eligibility.
- Existing active-gift filters, legacy contract statistics, contract-bound helper prompts, animation, fictional-example separation and per-transaction human approval remain unchanged.
- Local regression: 112 interface tests; seven bilingual desktop/mobile, completion and RPC-outage browser cases, plus malformed evidence rejection. Browser RPC fixtures are explicitly synthetic and separate from the independently captured mainnet archive.
- Deployment must replace the cloud automatic-publisher baseline as well as Cloudflare so hourly statistics updates do not restore the old frontend. Existing unresolved publication state must be reconciled against provider history and exact readback first; no blind retries, pending-file deletion, monitor-status overrides or wallet operations.
- Previous formal HTTP/business-monitor warnings are not cleared by this UI change.
