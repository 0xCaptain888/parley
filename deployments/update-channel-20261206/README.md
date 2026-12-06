# 更新入口与验证披露 / Update channel and verification disclosure

**状态：发布包已准备，尚未声明公网切换完成。**

- 官网页头及页尾 X 链接改为 https://x.com/0xCaptain888 ，所有前端路由共用该外壳。
- GitHub 中英文首页、报名文案和短版填答同步新入口；原账号仅保留在迁移说明或历史证据中。
- [BscScan 当前进度](../../docs/bscscan-verification-status.md)：Similar Match，已发送支持申请；据项目负责人反馈已收到回复，等待人工处理，不代表归属、白名单或 Full Match 获批。
- 保留现有两份合约及全部 66 笔记录；不操作钱包、签名、交易或 DNS，不修改业务预算或告警结论。
- [发布索引](../../interface/publication/release.json)同步自动统计发布基线，避免下次统计更新还原旧 X 链接。入口以外静态资源不变。
- [prepared-release.json](prepared-release.json)与[旧索引](previous-release-index.json)记录精确文件摘要。

The package is prepared, not yet a publication receipt. Shared header/footer and current GitHub entry points target the new update account. Both helpers, all 66 archived claim records, deployment bindings, business logic, policies and existing monitor findings are unchanged. The owner-reported BscScan support reply is not verification approval. A digest-pinned activation installs the matching scheduled publisher baseline, verifies the actual published links and restores previously active timers only after exact readback.
