# 首页和红包列表活动接入 / Live campaign cards

Status: **published and public-readback verified** on December 5, 2026. Current public deployment: [publication.json](publication.json). The preceding release is preserved in [previous-publication.json](previous-publication.json).

- `/` and `/packets` now read both pinned deployments and display actual claimable campaign cards, not a static banner. Chinese/English and desktop/mobile are covered.
- Campaign cards retain dynamic envelopes and hide amounts. Their live share counts and expiry come from the campaign contract, not hardcoded promotional values. Fully claimed, expired, private and depleted packets are filtered out.
- Campaign `#1` details/claim prompts stay bound to `/campaign/p/1`, the pinned campaign helper digest and campaign contract. Legacy IDs, helper, mailbox and statistics remain unchanged.
- Independent source failures are disclosed without hiding successful records from the other contract. Home metrics remain explicitly labeled as original-contract metrics.
- 110 interface tests and 12 publication/recovery tests pass. Six isolated-browser cases pass using only read-only mainnet RPC; one deliberately blocks legacy RPC calls to verify fault isolation. No wallet session, signatures or transactions.
- [Prepared package](prepared-release.json) · [Browser checks](local-browser-tests.json) · [Previous release index](previous-release-index.json).
- Cloud formal HTTP monitor alerts from the previous publication remain unresolved. This fix does not clear them or claim sustained healthy-operations acceptance.

## Public verification

- 40 immutable resources, 13 routes and eight private-path 404 responses verified. Six desktop/mobile and source-failure browser cases passed against the public site. [HTTP readback](public-readback.json) · [Browser evidence](public-browser-tests.json).
- Installed publisher baseline matches the release digest. Both timers restored active; statistics advanced from block 137581196 at upload to 137581869 at independent readback. [Cloud observation](cloud-restoration.json).
- Installer status is not concealed: upload and public readback succeeded, but the later formal cloud HTTP monitor check failed. Timers were restored only after exact installed-file and successful-publisher-receipt checks; no duplicate upload was sent. Formal HTTP alerts remain unresolved.
