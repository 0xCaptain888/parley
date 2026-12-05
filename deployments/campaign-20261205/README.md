# Isolated campaign · 2026-12-05

- BSC 56 contract: `0x46e70f71565e7be50f7365c92288844990a22d3a`.
- Deployment block: 137565320. Packet #1 created at block 137568698.
- 66 equal shares; each wallet may claim once; creator cannot claim. Agent ID required. This is not one-human verification.
- Expiry: 2026-12-12 20:11:10 UTC+8. Expiry does not automatically refund funds.
- Separate `/campaign` config/helper/state. Original `/messages`, `/stats`, `/p/*`, root config and root helper remain bound to the original contract.
- Primary statistics do not aggregate this separate campaign. Live gift details read the campaign contract directly.
- Receipt/runtime/constructor checks are recorded, not an independent audit. Explorer source verification is prepared, not submitted.
- Historical verification JSON records reflect their observation timestamps; they are not continuously updated.
- Public synchronization is pending; the presence of a website URL in a historical receipt is not proof it is published.
- Publication must update the cloud statistics publisher baseline as well as Cloudflare, preventing later scheduled uploads from reverting the interface.
- All wallet transactions still require the official preview and individual human confirmation. No further wallet transactions are part of this publication.
