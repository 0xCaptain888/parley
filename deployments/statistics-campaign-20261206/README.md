# Campaign statistics visibility correction / 活动统计补齐

Status: **published and independently read back**, December 6, 2026. Deployment `4c832fb6-b0a5-4b2d-a092-961d1d64f661`; source commit `f53c20afb722a47deb3bdcb3659259ac3bb87633`.

## Root cause

The mutable public `stats.json` is actively updated by the original-contract collector. It is correctly bound to `0x374499188212a01e3614bc58afe7f71f03a3d22e`, with team/resident exclusions. The statistics route did not load the isolated campaign archive at `0x46e70f71565e7be50f7365c92288844990a22d3a`; adding 66 to original-contract membership or retention would misrepresent the data.

## Fix

- A separate verified campaign section shows 66 successful claim transactions, 66 distinct claim wallets, 66 mailboxes opened in claim transactions, and zero remaining shares.
- A cumulative step curve uses the actual timestamps of all 66 receipts; hourly buckets are exact, not synthetic trends. The capture block/time is labeled as an archived completed campaign, not a live snapshot.
- Original-contract metrics remain separate, with explicit exclusions and per-contract rates. No cross-contract unique-person count, retention or sum is invented.
- Both JSON reads bypass cache, reject redirects and use bounded timeouts. Failures are independent; invalid archives are refused. Existing refresh remains, with an additional visible refresh control on mobile/desktop.
- Homepage/gift history, existing motion/controls, both pinned helpers, original collector and wallet/transaction boundaries are unchanged.

## Verification

See `local-browser.json` for bilingual desktop/mobile, source-failure, malformed-history and wrong-original-contract browser scenarios. Original statistics are explicitly **synthetic fixtures** for regression; campaign data comes from the existing independently checked archive. These are not new mainnet or financial acceptance tests.

The fixed release inventory and runtime replacement must be installed together so the scheduled publisher cannot revert the UI. Activation must stop on existing unresolved publication, verify exact new upload/runtime/public hashes, then restore the original timer state. Existing formal monitor failures remain failed, never marked passed by this fix. No wallet, signing, transaction, DNS or funding-policy operation is included.

## Publication evidence

- `cloud-activation.json`: authenticated cloud command/report and provider deployment receipt; both original timers active, no unresolved publication or lock. The installer HTTP-monitor failure remains explicit.
- `public-readback.json`: independent workstation readback of 41 immutable files, 13 routes and eight private-path 404s; original statistics block 137715438, age 193 seconds.
- `public-browser.json` and `stats-0.png` through `stats-4.png`: five public-origin bilingual/responsive/error-isolation regression cases; original statistics are explicitly synthetic fixtures.
- `local-browser.json` and `local-stats-0.png` through `local-stats-4.png`: preserved pre-publication regression output.
- `public-live-observation.json`: separate, unintercepted CUA inspection of actual public values.
- `previous-deployment.json`, `previous-release-index.json` and `prepared-release.json`: unchanged historical preparation/baseline evidence, not a claim that the new release remains pending.

117 interface tests, six publisher tests, ten activation/recovery tests and seven documentation tests pass. No financial operation or new mainnet acceptance transaction was performed. This publication does not pass or suppress existing operations alerts.
