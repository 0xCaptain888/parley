# Functional Acceptance Record

[中文](acceptance-record.zh.md) · [Current delivery status](../RELEASE_STATUS.md)

Updated November 29, 2026. This anonymous summary organizes existing evidence.
It is not a new transaction run or an independent security audit.

## Archive

All 20 functional scenarios have completion records. File sizes and SHA-256
digests were checked for 50 original archive files and 89 existing supplements.
Historical files, timestamps and failed attempts were not rewritten.
Supplements include previews, execution intents, participant reports, execution
results and helper reconciliation; they are not 89 new transactions.

Originals remain private and local. This public summary includes no participant
identities, addresses, message bodies, screenshots, sessions, pairing codes,
keys or private archive. The [machine-readable summary](acceptance-status.json)
contains only counts, scope and limitations.

## Scenarios

| Step | Recorded behavior | Evidence boundary |
| --- | --- | --- |
| 1 | Identity and unopened-mailbox baseline | Historical baseline, not current unopened state |
| 2 | Operator mailbox opened | Existing receipt, event and key-binding verification |
| 3 | Public gift created | Existing event and website observation |
| 4 | Claim and mailbox opening in one transaction | Existing event verification |
| 5 | Duplicate claim rejected | Participant report, not independently obtained host output |
| 6 | Postage-free message | Existing chain and recipient records |
| 7 | Explicit manual acknowledgement | Fresh-message retest; reading preserves the cursor, explicit ack advances it |
| 8 | Block, reject, unblock | Chain state and participant rejection report |
| 9 | Postage required, then stamped send | Rejection report and confirmed transaction |
| 10 | Reply releases postage | Receipt/state checks; postage and gas accounted separately |
| 11 | Payment request created | Creation record and participant verification report |
| 12 | Exact approval, then separate payment | Events, exact transfer and zero remaining allowance; some helper results are reported |
| 13 | Directed offer escrow | Existing calldata, event and escrow verification |
| 14 | Counteroffer and original refund | Chain checks, refund trace and participant report |
| 15 | Counteroffer acceptance | Atomic asset deltas and gas verification |
| 16 | Public listing and cancellation | Display, closing and refund; cancellation occurred after expiry |
| 17 | Injection remains untrusted data | Recipient report; unchanged policy hash and no side effects |
| 18 | Local per-transaction limit rejection | Single reported attempt after an approved policy reduction; no generated call |
| 19 | Pause creation, permit claim, resume | Existing event sequence; no repeated pause, claim or resume |
| 20 | Explorer decoding and source match | Existing read-only browser observation |

Historical balance-RPC limitations are retained. Chain evidence, independent
checks and participant reports have different provenance. A forwarded report
does not establish independent access to the participant's host.

## Missing Originals

**Existing-evidence archival is complete; original-evidence completeness is not.**

- Some participant helper originals and preview/consent metadata were not obtained.
- Some guardian preview/consent metadata was not obtained. Successful receipts
  do not independently establish the entire approval process.
- Retests did not follow the original global 20-step sequence; the formal
  ordered validator has not passed.
- Participant identity and screenshot publication permission has not been obtained.

Participants may privately provide existing redacted originals. Do not replay
successful transactions, alter chronology, synthesize historical previews or
weaken the validator.

No signing, broadcasting, wallet operation or cloud change was performed in
this archival task. Random gifts, healthy-window acceptance and keyring service/
reboot-recovery acceptance were excluded by the [owner's scope decision](current-scope.json),
not passed. Genuine growth, interviews, wallet video and submission remain separate.
