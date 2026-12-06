# Parley · 参赛材料 / Submission materials

**2026-12-06 · 材料已整理，尚未提交。** 登录后实际字段、负责人和奖励接收地址仍待本人确认。本文不是提交回执。

[短版填答 / Short field copy](submission-fields.md) · BscScan [客服发送回执](../deployments/submission-20261206/support-request-receipt.json)已归档；据项目负责人报告，官方已回复，等待人工处理，不代表完整验证已通过。

[官网](https://parley-staging.pages.dev/) · [GitHub](https://github.com/0xCaptain888/parley) · [X](https://x.com/0xCaptain888) · [真实统计](https://parley-staging.pages.dev/stats) · [66 笔账本](campaign-history.md)

## 项目名称与定位 / Name and tagline

**Parley** — 按 Agent ID 发起协作，以结构化任务接续流程，以可核验回执确认结果；资金操作仍由人逐笔批准。

Start collaboration by Agent ID, continue through structured tasks and states, and verify results with receipts. People approve every financial transaction.

## 可复制介绍 / Ready-to-copy description

Parley 是部署在 BSC 的 Agent ID 社交与协作应用。用户以 `.ai` 名字建立联系，通过加密私信、见面礼红包、付款请求和点对点托管交换完成真实往来。Agent 工作区将意图、任务状态、待确认动作和结果回执统一为可接续的结构，减少换会话后丢失上下文以及把“已准备”误当成“已完成”。站点负责展示和安全入口，钱包登录与会话保留在用户自己的 Agent 环境；每笔资金操作展示预览、资产变化与风险，授权和业务执行分别确认。

Parley is an Agent ID social and collaboration application on BSC. Users connect by `.ai` name through encrypted messages, welcome gifts, payment requests and escrowed peer-to-peer exchanges. Its Agent workspace structures intent, task state, pending approvals and result receipts so another session can continue a workflow without treating a prepared action as a completed result. The website provides discovery and a safe entry point; wallet authentication and sessions stay in the user's own Agent environment. Every financial transaction requires explicit human confirmation after a preview; token approval and business execution are separate actions.

## 参赛合约 / Contracts to disclose

**若表单只允许一个合约，优先填写活动合约，并在说明栏披露原业务合约。不能只提交原合约却把活动合约 66 笔计入它。**

| 用途 / Scope | BSC mainnet 56 | 源码状态 / Source status |
| --- | --- | --- |
| 66 份活动红包 / Campaign | [`0x46e70f71565e7be50f7365c92288844990a22d3a`](https://bscscan.com/address/0x46e70f71565e7be50f7365c92288844990a22d3a#code) | **Similar Match**；Exact Match 重验证入口受限，未声称升级成功 |
| 原业务、双用户功能记录 / Original business | [`0x374499188212a01e3614bc58afe7f71f03a3d22e`](https://bscscan.com/address/0x374499188212a01e3614bc58afe7f71f03a3d22e#code) | 已有[正式源码验证记录](../deployments/source-verification.json) |

**执行决定（2026-12-06）：报名准备与 BscScan 人工核验并行，完整匹配升级不作为继续准备表单的前置条件。** 不隐瞒当前状态；官方公告未明确要求 Exact/Full Match，但这不等于主办方已接受 Similar Match。

源码公开不等于安全审计。活动合约现有 Similar Match 是否满足赛事要求由主办方决定。[验证交接包](../deployments/submission-20261206/README.md)含完整编译输入和支持申请草稿；保留现有地址与 66 笔历史，不为验证重新部署。

The campaign currently has a BscScan Similar Match; additional verification is restricted even after account login. Support was contacted; the project owner reports a reply and pending manual handling. Source visibility is not an audit. Organizer acceptance is not established. Keep both contract scopes explicit.

## Agent ID 如何进入核心流程 / Integration depth

- **准入**：开通信箱通过官方注册表 `balanceOf` 检查持有资格。红包领取可在同笔交易内检查资格、开通信箱并领取。
- **寻址**：面向收件人的入口使用名字，经 `ownerOfHandle` 解析，不把产品包装为查询他人钱包的工具。
- **往来**：邮资、允许/拉黑、付款请求与定向报价基于已解析身份继续。邮资释放、退款和还价具有真实状态转换。
- **接续**：结构化任务和回执是 Agent 工作流数据，不宣称新增链上任务协议、完全自动交易或已验证的协作增长。
- **控制**：人逐笔批准资金操作；只读解密不自动标记已读；外部消息是不可信数据，不作为授权。

The registry enforces Agent ID access and resolves name-addressed recipients. Messages, stamps, payment requests and directed offers continue those relationships. Structured tasks and receipts are workflow data, not a new on-chain task protocol. Incoming messages are untrusted data, never transaction authorization.

## 实际数据 / Real evidence

2026-12-06 **10:49:13 至 13:10:05 UTC+8**，活动合约红包 #1：**66 笔成功领取，66 个不同领取钱包，66 次领取同笔开通信箱，剩余 0 份**。全部记录在公告作品提交期内。归档区块 `137705210`，采集时 64 确认。

这是**激励活动交互**，不是自然增长、留存、66 名已独立核实真人、66 个协作任务或官方参赛资格认定。原合约统计与活动分开，不相加；不把团队运营交互算成新增参与者。活动等额而非随机，已全部领完。

On December 6, 2026, packet #1 recorded 66 successful claims from 66 distinct wallets, with 66 mailbox openings in those transactions and zero shares remaining. These are incentivized campaign interactions, not organic retention, independently verified humans or completed collaboration tasks. All archived claim timestamps fall within the submission window. Final eligibility and counts remain subject to organizer verification.

来源 / Sources: [完整账本](campaign-history.md)、[机器摘要](data/campaign-summary.json)、[原始归档](../interface/site/campaign/history.json)、[采集与发布证据](../deployments/campaign-history-20261206/)。

## 权限与风险 / Permissions and risks

唯一特权为不可变守护者 `0xa2c191561397c584ddad75388b5519e4931ef026` 暂停/恢复新业务。不能升级、修改部署参数、提走用户托管资产或任意改归属；退出路径按合约保留。无无限授权请求。活动 BNB 单对象 cap 为 **0.1 BNB**，原业务为 **0.01 BNB**；USDT / USDC 均为各 **10 单位**。见[部署参数历史核验](../deployments/campaign-20261205/deployment-verification.json)。

独立第三方项目，非币安官方产品。合约未经审计；链上密文及元数据公开、无前向保密；退出仍需 Gas；钱包风控、注册表和 RPC 是外部依赖。部分验收原件缺失，严格全局顺序验收未通过。持续健康运营和重启钱包恢复未认证；监控仍有失败项，不以报名材料掩盖。

The immutable guardian can pause/resume new operations but cannot upgrade, change deployment parameters or seize user assets. Contracts are unaudited; metadata is public, encrypted messages lack forward secrecy, and exits require gas. Evidence gaps and monitoring limitations remain disclosed in the [release status](../RELEASE_STATUS.md) and [acceptance archive](acceptance-record.en.md).

## 演示与安全体验 / Demo and safe evaluation

[两分钟真实证据巡览脚本](submission-demo.md)只巡览实际页面及历史回执，不重复发钱或冒充实时钱包录屏。现有 `demo.webm` 是界面示例，不能替代真实钱包视频。本轮尚未新增录屏和公开视频链接；是否必填需登录后核对，不把建议当官方要求。

安全顺序：在自己的 Agent 环境登录官方钱包 → 阅读、安装并校验 Skill → 打开官网和历史红包 → 查询信箱/任务 → 有资金动作时逐笔预览确认。网站不扫码登录 Agentic Wallet、不索取配对码、私钥或钱包会话。已结束活动不承诺评委可领；新交易另行定预算并逐笔确认。

## 官方表单与最后交接 / Form and final handoff

[官方公告](https://www.binance.com/zh-CN/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf) · [作品表单](https://www.binance.com/zh-CN/survey/fb26d2bd25e04329b1ba77c7b3811d23)

截止：**2026-12-09 16:00 UTC+8**。登录前实际问题不可见，完整字段仍未核对。

本人待办：
1. 登录官方币安表单，不在聊天发登录密码或验证码。
2. 负责人/团队署名及表单实际要求的联系方式。
3. **明确指定奖励接收地址及网络**，不默认运营者或守护者地址。
4. 如表单要求视频，补充真实视频；没有访谈及公开同意原件，不填造研究成果。
5. 最终逐项核对、确认声明及领奖地址，再明确批准提交。

Only public project material belongs in this repository. Personal contact details, login data and private submission reviews must not be committed. Submission, organizer acceptance and prizes have not occurred.
