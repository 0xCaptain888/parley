# 先看结果，再核对证据

[返回项目](../README.md) · [English](evidence.en.md) · [文档导航](README.md)

![真实链上记录摘要](assets/parley-proof.zh.svg)

## 三分钟了解现在的 Parley

1. **看产品**：[公网首页](https://parley-staging.pages.dev/)与[红包历史](https://parley-staging.pages.dev/packets#claim-history)。不需要连接钱包。
2. **核对事实**：[全部 66 笔领取](campaign-history.md)，每笔都有区块和 BscScan 回执链接。
3. **看产品不止于红包**：[Agent Workflow v1](../interface/AGENT_WORKFLOW.md)，了解名字寻址、结构化任务、状态接续及逐笔人工资金确认。
4. **看边界**：[交付状态](../RELEASE_STATUS.md)和下方证据分层，不把演示、参与者转述与链上独立核验混写。

## 证据分层

| 层级 | 已有材料 | 能说明什么 | 不能说明什么 |
| :--- | :--- | :--- | :--- |
| **活动链上事实** | [原始归档](../interface/site/campaign/history.json)、[生成账本](campaign-history.md)、[摘要 JSON](data/campaign-summary.json) | 活动 #1 的 66 次成功领取、66 个领取钱包、66 次领取同笔开通活动信箱、0 份剩余 | 独立真人数量、留存、访谈、后续真实协作或参赛门槛 |
| **原合约功能记录** | [匿名 20 场景档案](acceptance-record.zh.md)、[来源与缺件摘要](acceptance-status.json) | 消息、邮资、付款、交换、限额拒绝、注入隔离及守护者暂停等已有记录 | 完整原始证据齐备、严格原顺序验证器通过、当前全部功能重新实测 |
| **自动化界面与协议检查** | [本地浏览器场景](../deployments/campaign-history-20261206/local-browser.json)、[公网浏览器场景](../deployments/campaign-history-20261206/public-browser.json)、[接口测试](../interface/campaign.test.mjs) | 中英文、桌面/手机、66 行链接、RPC 故障下保留历史、错误归档拒绝；结构化流程按各自测试范围验证 | 浏览器场景中的合成 RPC 不是新的主网证据；不等于真人资金操作验收 |
| **公网与部署** | [精确读回](../deployments/campaign-history-20261206/public-readback.json)、[云端回执](../deployments/campaign-history-20261206/cloud-activation.json)、[发布记录](../interface/publication/deployment.json) | 41 个不可变文件、13 个路由、8 个私密路径 404；云端基线同步、两个定时器恢复、无未对账发布 | 24 小时健康运营、监控全绿、合约独立审计 |

## 活动核验口径

- 网络：BSC 主网 `56`。活动合约：[`0x46e70f71565e7be50f7365c92288844990a22d3a`](https://bscscan.com/address/0x46e70f71565e7be50f7365c92288844990a22d3a#events)，红包 `#1`。
- 双 RPC 在快照区块 `137705210` 核对活动存储；采集时保留 64 个确认。
- 66 个 `PacketClaimed` 事件与 66 笔成功回执匹配，核对规范区块哈希；无重复领取交易或领取钱包。
- 全部 `openedMailbox` 标记为真，表示在领取交易中开通**活动合约信箱**，不迁移或增加原合约信箱数。
- 首笔领取 **2026-12-06 10:49:13**，全部领完 **13:10:05（UTC+8）**；从首笔到末笔为 **2 小时 20 分 52 秒**，不是从活动发布到结束的总时长。
- 金额不上礼物展示面板；活动为等额分配，不是随机红包。
- 公开文件不包含参与者姓名与地址映射、私信正文、截图许可材料、会话或密钥。

采集器：[collect-campaign-history.mjs](../interface/collect-campaign-history.mjs)。离线文档生成器：[build-evidence.mjs](tools/build-evidence.mjs)。生成器只读取已核验归档，不访问 RPC、钱包或云端。

```sh
# 在仓库根目录，Node.js 22+
node docs/tools/build-evidence.mjs --check
node --test docs/tools/public-docs.test.mjs
```

这两个命令验证文档与归档是否一致，**不是重新验证链上状态或安全审计**。原始归档 SHA-256：

```text
525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea
```

## 当前发布状态 · 2026-12-06

Cloudflare 发布编号：`09cf335a-ae6b-4b04-b7a9-820a443f2ad1`。首页、红包列表及活动详情已保留完整历史。部署时未访问钱包、签名、发送交易或修改 DNS。

**正式云端 HTTP 监控仍报告失败。** 安装器在该检查退出 1；发布恢复脚本在独立核对新版本的上传收据、公开资源、归档与运行文件后恢复定时器，没有把失败改为通过。当前精确公网读回成功与持续运营健康是两类不同结论。

## 还缺什么

- 独立真人身份去重、非激励留存、真实增长与访谈结果；这次活动只提供钱包级交互证据。
- 新版结构化任务的真实跨 Agent 演示视频与明确范围的真人验收。
- 部分既有功能验收原件及守护者同意元数据、全局严格顺序验证器通过。
- 活动合约的独立安全审计及 BscScan Full Match；目前为 Similar Match，官方已收到支持申请，负责人报告已回复并等待人工处理。参见[当前进度](bscscan-verification-status.md)。原合约源码匹配记录不能覆盖新活动合约。
- 本期范围之外的持续健康、随机分配与钥匙环重启恢复验收。

不要求为补材料而重复成功交易，不补造授权、身份或验收结论。最终参赛条件与提交结果仍需另行核对。
