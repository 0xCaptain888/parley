# 更新入口与验证披露 / Update channel and verification disclosure

**状态：2026-12-06 17:28（UTC+8）已发布，公网独立读回通过，原统计及监控定时器已恢复。**

- 官网页头及页尾 X 链接改为 https://x.com/0xCaptain888 ，所有前端路由共用该外壳。
- GitHub 中英文首页、报名文案和短版填答同步新入口；原账号仅保留在迁移说明或历史证据中。
- [BscScan 当前进度](../../docs/bscscan-verification-status.md)：Similar Match，已发送支持申请；据项目负责人反馈已收到回复，等待人工处理，不代表归属、白名单或 Full Match 获批。
- 保留现有两份合约及全部 66 笔记录；不操作钱包、签名、交易或 DNS，不修改业务预算或告警结论。
- [发布索引](../../interface/publication/release.json)同步自动统计发布基线，避免下次统计更新还原旧 X 链接。入口以外静态资源不变。
- [prepared-release.json](prepared-release.json)与[旧索引](previous-release-index.json)记录精确文件摘要。

## 发布证据与边界

- [cloud-activation.json](cloud-activation.json)：云端命令 `t-jpn75982tc0qwow` 于 17:27:36–17:28:03 执行，最终退出码 0。发布基线与新 X 链接已独立核验。
- [reconciliation.json](reconciliation.json)：先用 Cloudflare 成功部署记录、不可变部署网址及现有免费地址，精确核对旧统计候选；保留候选及归档 pending 原件，不重复上传旧候选。
- [public-readback.json](public-readback.json)：工作站独立核验 41 个静态文件、13 条路由及 8 条私密路径的 404 隔离；统计区块 `137738408`，核验时快照年龄 346 秒。
- [browser-observation.json](browser-observation.json)：实际浏览器确认页头/页尾均指向新 X 入口，首页仍显示 66 笔成功领取、66 个领取钱包和剩余 0。
- [cloud-final-state.json](cloud-final-state.json)：17:31:57 再次只读确认无 pending、无 publisher lock，两个定时器均 active/waiting，发布成功摘要及历史文件摘要匹配。

两次对账尝试均在修改发布记录前停止：严格请求 `/index.html` 遇到 Cloudflare 规范路径重定向。随后将只读核验地址改为 `/`，补充回归测试，保留禁止任意重定向及精确字节校验，未改变网站包、合约或钱包范围。

**没有把监控失败写成通过。** 安装器因既有音乐资源 HTTP 检查失败而返回 1；激活脚本随后单独核验实际成功上传、完整安装摘要、公网文件、新链接与 66 笔历史。最终命令成功并恢复原定时器，但正式 hosting monitor 仍保留 `/assets/parley-bgm-wednesday-night.mp3` 失败和原业务告警。本机独立完整文件读回通过，并不取代云端持续健康验收；`continuousHealthyAcceptancePassed` 保持 false。

Published and independently read back on 2026-12-06. Shared header/footer and current GitHub entry points target the new update account. The matching scheduled publisher baseline is installed, so statistics updates do not revert the links. Both helpers, all 66 archived claim records, deployment bindings, business logic and policies remain unchanged. The owner-reported BscScan support reply is not verification approval. The existing music-resource monitor failure and business findings remain disclosed; this publication is not a continuous-operations pass.
