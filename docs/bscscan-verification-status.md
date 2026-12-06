# BscScan 验证进度 / Verification status

**更新：2026-12-06 · 活动合约为 Similar Match；已联系官方，等待人工处理。不是 Full Match，也不是独立安全审计。**

## 两份部署分别说明

| 部署 | 地址 | 当前证据 |
| :-- | :-- | :-- |
| 原业务合约 | [`0x374499188212a01e3614bc58afe7f71f03a3d22e`](https://bscscan.com/address/0x374499188212a01e3614bc58afe7f71f03a3d22e#code) | 已有[正式源码验证记录](../deployments/source-verification.json) |
| 66 份红包活动 | [`0x46e70f71565e7be50f7365c92288844990a22d3a`](https://bscscan.com/address/0x46e70f71565e7be50f7365c92288844990a22d3a#code) | 当前为 **Similar Match**，完整重验证入口受限；不能用原合约验证记录代替 |

## 已完成

1. 公开完整 Solidity 编译输入和构造参数，使用 solc `0.8.24+commit.e11b9ed9`、optimizer 200、EVM Paris 重新编译。
2. 两个独立公开 RPC 核对活动部署的运行代码、创建输入、构造参数及 CREATE2 地址，结果一致。见[源码一致性报告](../deployments/submission-20261206/source-consistency.json)。这是可复现的代码核对，**不等于 BscScan Full Match**。
3. 登录 BscScan 检查归属入口。入口识别部署者，但要求 EIP-191 `personal_sign`；部署者使用的 Agentic Wallet 支持 EIP-712，官方维护者明确表示不支持 EIP-191。不能换守护者或任意钱包代签，不能把 EIP-712 当作同一种签名。见[官方问题记录](https://github.com/binance/binance-skills-hub/issues/394)及[本次调查边界](../deployments/submission-20261206/signing-compatibility.json)。本次没有提交归属签名。
4. 已向 BscScan 官方发送邮件/客服申请，请求可接受的替代归属证明和 Similar Match 重验证授权；页面有[发送成功回执](../deployments/submission-20261206/support-request-receipt.json)。
5. **据项目负责人在本会话的直接反馈，官方已回复，当前等待人工处理。** 本轮未独立读取邮件正文，不公开邮箱或私人邮件，也不把收到回复当作归属、白名单或完整验证获批。
6. [报名文案](submission.md)和[短版填答](submission-fields.md)均明确披露当前 **Similar Match** 状态，不冒充已获 Full Match 或主办方接受。

## 保留什么、不做什么

**保留现有活动合约及全部 66 笔领取记录。** 不为验证重新部署，不把旧记录迁到新地址，不把两份部署的统计相加。活动账本为[66 笔成功领取、66 个不同领取钱包、剩余 0 份](campaign-history.md)；不是 66 名已独立核实真人或自然留存。

原始活动归档 SHA-256：`525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea`。

## 仍在等待

- BscScan 人工处理及接受的归属证明路径。
- 账号/合约重验证白名单批准，随后才可进行完整源码重验证。
- 重验证成功后独立读回 Full Match 与构造参数。
- 主办方确认当前验证状态是否符合赛事要求；**报名尚未提交，资格和获奖均未确认**。

[Etherscan 官方白名单说明](https://info.etherscan.com/update-on-similar-match-contract-verification/)将归属证明、申请白名单和重验证列为不同步骤。因此客服回复不等于 Full Match，代码核对也不代替平台批准。报名准备与人工处理并行，不隐瞒状态。

## English summary

The original business contract has a formal source-verification record. The separate campaign contract currently has **BscScan Similar Match, not Full Match**, and re-verification is restricted. Full Standard JSON input and constructor arguments are public. A local compiler and two public RPC providers match the campaign runtime, creation input, constructor parameters and CREATE2 address; this is not explorer approval or a security audit.

The creator's Agentic Wallet does not support the EIP-191 signature requested by the explorer. Another wallet, guardian address or EIP-712 signature cannot substitute. A support/email request was successfully sent to BscScan. The project owner reports receiving a reply and awaiting manual handling; the email itself has not been independently inspected or published. No ownership approval, whitelist approval or Full Match is claimed.

Submission copy explicitly discloses Similar Match. The existing campaign address and all **66 successful claim records** are retained without redeployment, migration or merging the original-contract metrics. Those records establish 66 distinct claim wallets, not independently verified people or retention. Submission and organizer acceptance remain pending.

Project updates: [X / @0xCaptain888](https://x.com/0xCaptain888). The previous `@Parley_agent` account is suspended and is no longer the update channel.
