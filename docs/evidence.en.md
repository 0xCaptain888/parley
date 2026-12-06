# Outcomes first. Evidence one click away.

[Project](../README.en.md) · [中文](evidence.md) · [Documentation map](README.md)

![Real on-chain evidence summary](assets/parley-proof.en.svg)

## A three-minute review

1. **Explore** the [website](https://parley-staging.pages.dev/?lang=en) and [completed gift history](https://parley-staging.pages.dev/packets?lang=en#claim-history). No wallet connection needed.
2. **Check the facts**: [all 66 claims](campaign-history.md), each with a block and BscScan transaction link.
3. **Look beyond gifts**: [Agent Workflow v1](../interface/AGENT_WORKFLOW.md) covers identity-based addressing, structured tasks, state continuation and explicit financial approval.
4. **Inspect the limits**: [delivery status](../RELEASE_STATUS.md#english) and the provenance layers below keep demos, participant reports and independent chain checks distinct.

## Evidence layers

| Layer | Materials | Supports | Does not establish |
| :--- | :--- | :--- | :--- |
| **Campaign chain facts** | [Original archive](../interface/site/campaign/history.json), [ledger](campaign-history.md), [JSON summary](data/campaign-summary.json) | 66 successful claims, 66 distinct claim wallets, 66 campaign mailbox openings in claim transactions, zero remaining shares in packet #1 | Independent people, retention, interviews, later collaboration or competition eligibility |
| **Original-contract functional history** | [20 anonymous scenarios](acceptance-record.en.md), [provenance and gaps](acceptance-status.json) | Recorded messaging, postage, payments, exchange, local-limit rejection, injection isolation and guardian-pause scenarios | Complete originals, a passed strict original-order validator or a fresh retest of every feature |
| **Automated interface/protocol checks** | [Local browser cases](../deployments/campaign-history-20261206/local-browser.json), [public browser cases](../deployments/campaign-history-20261206/public-browser.json), [interface tests](../interface/campaign.test.mjs) | Bilingual desktop/mobile rendering, 66 links, history under RPC failure and malformed-archive rejection; workflow tests retain their own scope | Synthetic browser RPC fixtures are not additional mainnet proof or genuine participant financial acceptance |
| **Publication and deployment** | [Exact readback](../deployments/campaign-history-20261206/public-readback.json), [cloud receipt](../deployments/campaign-history-20261206/cloud-activation.json), [deployment record](../interface/publication/deployment.json) | 41 immutable files, 13 routes, eight private-path 404s; synchronized cloud baseline, restored timers and no unresolved publication | 24-hour health, green monitoring or an independent contract audit |

## Campaign methodology

- BSC mainnet `56`; campaign contract [`0x46e70f71565e7be50f7365c92288844990a22d3a`](https://bscscan.com/address/0x46e70f71565e7be50f7365c92288844990a22d3a#events), packet `#1`.
- Two RPC providers checked campaign storage at snapshot block `137705210`, with 64 confirmations at capture.
- All 66 `PacketClaimed` events match successful receipts and canonical block hashes, without duplicate claim transactions or wallets.
- Every `openedMailbox` flag is true: these are **campaign-contract mailboxes** opened during claims, not migrated or additional original-contract inboxes.
- First claim: **December 6, 2026, 10:49:13**. Completed: **13:10:05 UTC+8**. The first-to-last claim interval is **2h 20m 52s**, not total campaign duration since launch.
- Gift surfaces hide amounts. Distribution is fixed-share, not random.
- Public records exclude private identity mappings, message bodies, participant screenshots, sessions and keys.

[Collector](../interface/collect-campaign-history.mjs) · [Offline documentation generator](tools/build-evidence.mjs). The generator reads the existing verified archive; it does not query RPCs, wallets or cloud services.

```sh
# Repository root, Node.js 22+
node docs/tools/build-evidence.mjs --check
node --test docs/tools/public-docs.test.mjs
```

These commands verify documentation-to-archive consistency, **not fresh chain state or an audit**. Original archive SHA-256:

```text
525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea
```

## Current publication · December 6, 2026

Cloudflare deployment: `09cf335a-ae6b-4b04-b7a9-820a443f2ad1`. Home, gift list and campaign detail preserve the complete history. Publication accessed no wallet, signature, transaction or DNS change.

**Formal cloud HTTP monitoring remains failed.** The installer exited 1 at that check. A separate activation wrapper verified the new upload receipt, public files, archive and installed runtime before restoring timers, without changing the failed result. Successful exact public readback is not sustained operational-health acceptance.

## What is still missing

- Independent-person deduplication, non-incentivized retention, growth and interviews. This campaign establishes wallet-level interactions only.
- Genuine cross-Agent workflow video and appropriately scoped real-participant acceptance of the newer structured collaboration features.
- Some original functional-acceptance and guardian-consent metadata; a passed global original-order validator.
- Independent audit and BscScan Full Match of the campaign contract. It currently has Similar Match; support was contacted, and the owner reports a reply with manual handling pending. See [current status](bscscan-verification-status.md). Original-contract source matching does not cover this deployment.
- Sustained healthy operations, random allocation and keyring reboot-recovery acceptance, excluded from this delivery.

Do not repeat successful transactions merely to fill gaps or invent consent, identity or test results. Competition requirements and final submission still need separate verification.
