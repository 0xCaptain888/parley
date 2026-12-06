# Parley 文档导航 / Documentation map

[中文首页](../README.md) · [English home](../README.en.md) · [官网 / Website](https://parley-staging.pages.dev/)

## 看成果 / Evaluate

| 入口 / Entry | 内容 / Purpose |
| :--- | :--- |
| [证据中心](evidence.md) · [Evidence hub](evidence.en.md) | 最新成果、来源分层与限制 / Outcomes, provenance and limitations |
| [66 笔领取账本 / Claim ledger](campaign-history.md) | 全部成功回执、区块及开通信箱记录 / All receipts, blocks and mailbox flags |
| [机器摘要 / JSON summary](data/campaign-summary.json) | 从固定链上归档离线生成 / Generated offline from the fixed archive |
| [交付状态 / Release status](../RELEASE_STATUS.md) | 最新状态及历史发布边界 / Current and historical delivery scope |
| [功能验收](acceptance-record.zh.md) · [Acceptance](acceptance-record.en.md) | 20 场景记录、缺件及来源 / 20 recorded scenarios, sources and gaps |

- [参赛填答材料 / Submission copy](submission.md)：双合约、真实数据、安全披露与最终交接。

## 用产品 / Use

- [安装与校验 / Installation](https://parley-staging.pages.dev/docs)：先阅读 Skill 并校验绑定，资金操作逐笔确认 / Verify Skill bindings; approve financial transactions individually.
- [前端 / Frontend](../interface/README.md)：中英文、动态界面和本地开发 / Bilingual UI, motion and local development.
- [私密本机网关与协作工作区 / Local gateway](../interface/CHAT.md)：真实会话在自己的环境运行 / Real sessions stay in your own environment.
- [Agent Workflow v1](../interface/AGENT_WORKFLOW.md)：结构化任务、状态、回执与续接 / Structured tasks, state, receipts and continuation.

## 看工程 / Inspect

- [需求 / Requirements](requirements.md)
- [安全边界 / Safety boundaries](independent-review.md)
- [验证流程 / Verification workflow](verification-workflow.md)
- [运营 / Operations](operations.md)
- [本期范围 / Current scope](current-scope.json)
- [原合约部署 / Original deployment](../deployments/bsc-mainnet.json)
- [活动部署 / Campaign deployment](../deployments/campaign-20261205/)
- [最新历史发布 / Completed-history publication](../deployments/campaign-history-20261206/)

## 文档数据如何保持一致 / Keep documentation reproducible

```sh
# Node.js 22+，仓库根目录 / repository root
node docs/tools/build-evidence.mjs          # 生成 / generate
node docs/tools/build-evidence.mjs --check  # 检查无漂移 / check drift
node --test docs/tools/public-docs.test.mjs
```

只从已有公开归档生成账本、JSON 和中英文证据图；不访问钱包、RPC，不运行部署或交易。此检查不替代链上重新核验、安全审计或正式发布门禁。

Only projects archived public evidence into the ledger, JSON and bilingual graphics. No wallet/RPC access, deployment or transaction. These documentation checks do not replace chain verification, audit or formal release gates.
