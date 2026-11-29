# Release Status / 交付状态

Updated: 2026-11-29. This page supersedes the historical progress statements in
the November 22-27 preparation documents. It does not rewrite their evidence.

## 中文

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
- Published frontend snapshot: `95d2cb49a2b324bdc771b86a1f943a4391e1807eca9d248735aa8bbb18ddab29`.

The contract/helper source inputs were not changed for this documentation
closeout. Frontend provenance is separate. BscScan exact-match verification is
not an independent audit; a full Standard JSON API readback was not obtained.

Historical recorded local verification and fork results retain their original
scope and dates. They are not fresh mainnet tests, public user counts, consent,
uptime guarantees or blanket financial authorization.

The build overlay remains `deployments/bsc-mainnet.json`; the default source
configuration stays unconfigured. Do not replay deployment or successful
acceptance transactions. The public site remains read-only.
