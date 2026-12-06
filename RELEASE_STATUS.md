# Release Status / 交付状态

Updated: 2026-12-06. This page supersedes the historical progress statements in
the November 22-27 preparation documents. It does not rewrite their evidence.

## 中文

### 最新补齐 · 2026-12-06 · 统计页已同步活动历史

`/stats` 现独立显示 66 笔领取、66 个钱包、66 次领取同笔开通信箱、剩余 0，累计和逐小时图表来自真实归档时间。原合约统计独立保留，不混加人数或比例。云端自动发布基线和两个定时器已同步；41 个不可变文件、13 个路由、8 个私密路径 404、5 个统计页回归场景及一次未拦截公网观察通过。既有正式监控告警仍保留。本次无钱包、交易或 DNS 操作。见[统计发布证据](deployments/statistics-campaign-20261206/)。

### 最新状态 · 2026-12-06 · 活动全部领取并归档

- 首次见面礼 #1 的 66 份等额红包已全部领取；66 笔成功回执、66 个领取钱包，领取交易同笔开通 66 个活动信箱，剩余 0 份。钱包数不是独立真人数或参赛门槛证明。
- 两个 RPC 在区块 137705210 核对活动存储，逐笔核对规范事件及成功回执；采集时 64 个确认。全部领完时间：2026-12-06 13:10:05 UTC+8。
- 首页、红包列表和活动详情已覆盖公网并保留全部领取历史；云端统计发布基线已同步，原两个定时器恢复，无未对账发布。
- 公网回读核验 41 个不可变文件、13 个路由、8 个私密路径 404；7 个中英文桌面/手机浏览器场景通过。浏览器 RPC 是明确标记的合成回归数据，不冒充额外主网验证。
- 正式云端 HTTP 监控仍失败，未宣称持续健康验收通过。安装器在该检查退出 1；恢复脚本独立核验新版本上传及资源后才恢复定时器。
- GitHub 首屏、中英文说明、证据中心、可复现账本及图表已按真实数据重构。仅更新文档；未改变合约、固定 helper、钱包策略或公网应用包。

[证据中心](docs/evidence.md) · [全部 66 笔领取](docs/campaign-history.md) · [本次发布证据](deployments/campaign-history-20261206/)。本节为最新状态；下文 11 月及 12 月 5 日发布数据是保留的历史，不是当前仍可领取的邀请。

### 历史前端发布包 · 2026-11-30

- 消息计划、任务续接、业务意向和回执已接入统一 Agent Workflow v1。
- 任务详情支持导出及核对续接包；状态、角色、历史缺口、冲突、待核验计划、
  期限和原协作钱包均需核对。导入不写入历史、不恢复钱包授权，只能填入草稿。
- 红包与私信顶部动态展示、录制背景音乐和独立音效已纳入 38 文件发布包。
- 97 项本地自动化测试和 6 项发布器测试通过；隔离虚构数据下，桌面中文和手机英文续接流程通过。
- 已于 2026-11-30 覆盖公网及匹配的统计发布基线，39 项托管检查通过，统计与监控定时器已恢复。
- 公网 35 个不可变文件和 8 个路由回读一致；5 个私密路径返回 404。桌面中文与手机页面已检查，红包与私信动画像素变化、暂停控制和音乐资源类型核验通过。
- 本轮未访问钱包、签名、广播或修改 DNS；正式合约和固定 helper 未改。公网界面上线不表示私密网关已在云端安装。

发布摘要见 [部署记录](interface/publication/deployment.json)，接入说明见
[Agent Workflow v1](interface/AGENT_WORKFLOW.md)。此节不修改下方
既有功能验收、缺件或本期范围决定。

### 已完成

- BSC 56 正式合约部署、规范回执及运行时代码核对；BscScan 页面显示源码 Exact Match，108 项 ABI 匹配。没有重新部署。
- 原 20 个功能场景均有执行记录，包括手动已读、注入隔离、本地限额拒绝和暂停期间领取。不是 20 步原始严格顺序验证器全部通过。
- 人工确认模式的业务常驻任务、健康任务及正式统计采集已部署；定时器不是无人值守签名授权。
- 公网统计自动发布已启用，并有发布后精确读回记录。
- 正式 Telegram 告警已取得真人收件确认；值守负责人和每日 UTC+8 07:00-20:00 响应时段已确认。夜间不承诺有人值守。
- 新版中英文文档及 Agent 接入弹窗已覆盖公网。2026-11-29 发布记录包含 39 项托管检查，桌面与手机页面已检查。
- 本轮验收材料整理：50 份原档案文件及 89 份既有补充文件已核验，覆盖 20 个功能场景。原始材料仅本机私密保存；仓库只提供匿名摘要。

### 本期不做

项目负责人于 2026-11-29 明确取消：

1. 随机红包。正式合约继续等额分配，隐藏金额和开合效果不表示随机到账。
2. 持续健康运营验收。保留现有告警和历史采集缺口，不宣称通过 24 小时健康验收。
3. 钥匙环静态服务切换及重启恢复验收。保留现有加密存储，不承诺重启后钱包自动恢复。

这只是范围决定，不会停现有服务、删除告警、修改资金策略或放宽验收标准。

### 仍未取得

- 部分参与者原始 helper 输出、守护者原始预览和同意元数据。已有报告按来源保留，不补造；不要求重复成功交易。
- 身份及截图公开许可。私密验收包不上传 GitHub。
- 全局原始顺序验证器通过。补测顺序是真实历史，不能靠归档重排成通过。
- 真实钱包演示视频、用户增长及访谈证据、实际提交表单核对和最终提交。这些不属于本轮材料归档及源码同步。

详见 [验收档案](docs/acceptance-record.zh.md)、[机器可读摘要](docs/acceptance-status.json)、
[本期范围决定](docs/current-scope.json)。不将上述缺件或取消项标记为已通过。

## English

### Latest correction · December 6, 2026 · Campaign statistics published

`/stats` separately displays 66 successful claims, 66 distinct claim wallets, 66 mailboxes opened in claim transactions and zero remaining shares, with receipt-timestamp-based cumulative/hourly charts. Original-contract statistics and denominators remain independent. The matching scheduled publisher baseline and both timers are active. Independent readback verified 41 immutable files, 13 routes and eight private-path 404s; five statistics regression cases and an unintercepted live-page observation pass. Existing formal-monitor warnings remain unresolved. No wallet, transaction or DNS changes. See [statistics publication evidence](deployments/statistics-campaign-20261206/).

### Current status · December 6, 2026 · All gifts claimed and archived

All 66 fixed-share gifts in campaign #1 were claimed, with 66 successful receipts, 66 distinct claim wallets, 66 campaign mailboxes opened in those transactions and zero shares remaining. Wallet counts do not establish independent people or eligibility. Storage was checked on two RPCs at block 137705210 with 64 confirmations; all canonical claim events and successful receipts were matched. Completion: December 6, 2026, 13:10:05 UTC+8.

Home, gift list and campaign detail now preserve the full history. Cloud publisher baseline and both timers were restored, with no unresolved publication. Public readback checked 41 immutable files, 13 routes and eight private-path 404s. Seven bilingual desktop/mobile browser cases passed using explicitly synthetic RPC regression fixtures, not additional mainnet proof.

Formal cloud HTTP monitoring remains failed. The installer exited 1 at that check; the activation wrapper independently verified the actual new upload and resources before restoring timers. Sustained healthy acceptance is not passed. GitHub now presents evidence-first bilingual documentation and a reproducible ledger/graphics; this documentation revision changes no contract, pinned helper, wallet policy or published application bundle.

[Evidence hub](docs/evidence.en.md) · [All 66 claims](docs/campaign-history.md) · [Publication evidence](deployments/campaign-history-20261206/). This section is current; November/December 5 entries below retain their historical scope, not an invitation to claim again.

### Historical Frontend Release · November 30

Agent Workflow v1 unifies unsigned message plans, task continuation, business
intents and receipt summaries. Imported packages are checked against current
local evidence and can only populate a draft, never restore authority. Dynamic
packet/message headers, recorded music and separate cues are included in the
38-file release. All 97 local tests, six publisher tests and synthetic
desktop-Chinese/mobile-English browser flows passed. The public site and matching
statistics baseline were published on November 30. All 39 hosting checks passed;
statistics/monitor timers were restored with no unresolved publication.
Public readback verified 35 immutable files, eight routes and five private-path
404 responses. Desktop/mobile scenes, animated pixels, pause controls and audio
MIME were checked. See the [deployment record](interface/publication/deployment.json).
This is not real-wallet acceptance, installs no cloud private gateway and changes
no contract, pinned helper, wallet policy or DNS.

### Delivered

The formal deployment, explorer source verification, 20 recorded functional
scenarios, human-confirmed resident workflow, statistics collection and public
publication, Telegram receipt and response-owner handoff have recorded evidence.
The redesigned bilingual guide and Agent setup dialog were published on
November 29; 39 hosting checks and desktop/mobile browser checks were recorded.

Archival now verifies 50 original files and 89 existing supplemental files.
Private originals remain outside this repository. See the
[anonymous acceptance record](docs/acceptance-record.en.md).

### Excluded From This Delivery

The owner explicitly cancelled random gift allocation, sustained healthy
operations acceptance, and the keyring static-service/reboot-recovery acceptance
on November 29. Fixed-share gifts remain unchanged. Existing alerts and failed
historical records are retained; exclusions are not passing test results.
No service, wallet policy or release-validator threshold was changed.

### Evidence Limitations

Some participant originals and guardian preview/consent metadata remain
unavailable. Functional retests did not follow the original global step order;
the formal ordered validator has not passed. Participant identities, screenshots
and private records are not authorized for public archival.
Genuine wallet video, growth/interviews and final submission remain separate.

## Formal Deployment And Provenance

- Chain: BSC `56`.
- Contract: `0x374499188212a01e3614bc58afe7f71f03a3d22e`.
- Deployment transaction: `0xb60d598bcb6882ce64de22afeb8beeb2114ced858beb04a72c7c885280f3c8ed`.
- Deployment block: `135899375`.
- Actual deployment fee: `0.00033493863092976 BNB`.
- Compiler: `v0.8.24+commit.e11b9ed9`, optimizer 200, EVM Paris.
- Application source snapshot: `91c9ee119c4636c911e0fe08b3dead402fc2dcc3137a930fe650100906696c91`.
- Historical November 30 frontend snapshot: `d52c22e87bae25aa571e8bfab9c08a09ff372ddec5d8d5fa1c2d079d4997890f`.

The contract/helper source inputs were not changed for this documentation
closeout. Frontend provenance is separate. BscScan exact-match verification is
not an independent audit; a full Standard JSON API readback was not obtained.

Historical recorded local verification and fork results retain their original
scope and dates. They are not fresh mainnet tests, public user counts, consent,
uptime guarantees or blanket financial authorization.

The build overlay remains `deployments/bsc-mainnet.json`; the default source
configuration stays unconfigured. Do not replay deployment or successful
acceptance transactions. The public site remains read-only.

## 2026-12-05 · 独立活动同步 / Isolated campaign

已创建独立活动合约及 66 份等额红包 #1；主站合约、信箱和统计不迁移。接口测试 103/103，发布测试 6/6，实际只读 RPC 浏览器检查 5/5。公网及云端自动发布基线已同步；40 个不可变资源、13 个路由、8 个私密路径 404、5 个公网桌面/手机浏览器场景已核验。统计与监控定时器已恢复，公网统计区块在两次回读间从 137575799 前进至 137576476，活动资源摘要保持一致。云端正式监控仍报告 HTTP 失败，保留告警，不宣称持续健康运营验收通过。本轮发布没有访问钱包、签名、广播或修改 DNS。详见 [活动证据](deployments/campaign-20261205/)。新部署未获得独立审计或浏览器源码验证。

The December 5 isolated campaign publication supersedes the historical November/December 1 frontend deployment above. Cloud statistics/monitor timers are active and workstation public readback passes; the formal cloud HTTP monitor is still failing. See [current publication evidence](deployments/campaign-20261205/publication.json). This is not a new security audit, explorer verification or healthy-operations acceptance.

## 2026-12-05 · 首页与红包列表实时活动 / Campaign visibility fix

首页 `/` 与红包列表 `/packets` 已直接显示独立活动合约的真实红包，卡片保留动态展示与金额隐藏；详情和领取指令明确绑定活动合约与 helper，旧信箱及统计不迁移。110 项接口测试、12 项发布与恢复测试通过；6 个公网桌面/手机浏览器场景通过，含原合约 RPC 失败隔离。40 个不可变资源、13 个路由及 8 个私密路径 404 已核验。云端发布基线已同步，两个原有定时器恢复；统计区块从 137581196 前进至 137581869。既有正式 HTTP 监控失败仍保留，不冒充持续健康验收通过。

The homepage and public gift list now show live campaign cards directly. Six public-browser cases pass, including simulated legacy-RPC failure isolation. The scheduled publisher baseline and timers are restored; original-contract history, metrics and both pinned helpers remain unchanged. Existing formal HTTP-monitor failure is retained. See [publication evidence](deployments/home-campaign-20261205/publication.json). No wallet access, transaction or DNS change.
