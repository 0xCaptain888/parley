# 首页和红包列表活动接入 / Live campaign cards

Status: **prepared and locally verified; not yet published**. The current public deployment remains recorded in `interface/publication/deployment.json` until a new public readback succeeds.

- `/` and `/packets` now read both pinned deployments and display actual claimable campaign cards, not a static banner. Chinese/English and desktop/mobile are covered.
- Campaign cards retain dynamic envelopes and hide amounts. Their live share counts and expiry come from the campaign contract, not hardcoded promotional values. Fully claimed, expired, private and depleted packets are filtered out.
- Campaign `#1` details/claim prompts stay bound to `/campaign/p/1`, the pinned campaign helper digest and campaign contract. Legacy IDs, helper, mailbox and statistics remain unchanged.
- Independent source failures are disclosed without hiding successful records from the other contract. Home metrics remain explicitly labeled as original-contract metrics.
- 110 interface tests and 12 publication/recovery tests pass. Six isolated-browser cases pass using only read-only mainnet RPC; one deliberately blocks legacy RPC calls to verify fault isolation. No wallet session, signatures or transactions.
- [Prepared package](prepared-release.json) · [Browser checks](local-browser-tests.json) · [Previous release index](previous-release-index.json).
- Cloud formal HTTP monitor alerts from the previous publication remain unresolved. This fix does not clear them or claim sustained healthy-operations acceptance.
