# 参赛前源码验证交接 / Pre-submission verification handoff

2026-12-06。本包只有公开源码、构造参数、只读证据与提交文案；不含钱包会话、配对码、密钥和联系人资料。**未提交报名、未提交支持工单、未获得重验证白名单。**

## 已实做

- 从已有公开验证 bundle 导出 [standard-input.json](standard-input.json)（14 个源码）及 [constructor-arguments.txt](constructor-arguments.txt)（无 `0x` 前缀，完整 ABI 编码）。原 bundle 保留不改写。
- 使用本机 Solidity **0.8.24+commit.e11b9ed9** 重新编译，optimizer **200**、EVM **Paris**、MIT（BscScan license 3），目标 **contracts/Parley.sol:Parley**。
- 根据这次活动部署的构造参数回填五个 immutable 字段；核对代码哈希、创建输入及 CREATE2 地址，结果见 [source-consistency.json](source-consistency.json)。`rpcChecks` 为空仅代表离线归档比对；有两个成功条目才代表本轮双 RPC 只读核对。
- 66 笔归档领取时间均位于作品提交窗口；这不是对独立真人、留存或官方资格的认证。
- [参赛填答文案](../../docs/submission.md)、[演示脚本](../../docs/submission-demo.md)已整理；未录制或上传视频。

## 当前阻塞是浏览器权限状态，不是源代码无法编译

活动地址：[0x46e70f71565e7be50f7365c92288844990a22d3a](https://bscscan.com/address/0x46e70f71565e7be50f7365c92288844990a22d3a#code)。

2026-12-06 浏览器代码页显示 **Similar Match**，指向原业务合约；构造参数有警告。标准验证页明确提示额外验证暂不可用，地址及编译选项被禁用。完整转录见 [explorer-observation.json](explorer-observation.json)。不解除 disabled、不绕过账号权限、不重部署。

[Etherscan 官方说明](https://info.etherscan.com/update-on-similar-match-contract-verification/)要求作者验证账号合约所有权并申请 Similar Match 重验证白名单。本合约通过 CREATE2 工厂创建；应请 BscScan 明确这种部署的作者归属证明路径，不能假设工厂私钥存在或任意地址签名有效。

下一步：本人登录 BscScan → 按其当前 UI/客服要求确认归属 → 明确批准发送[支持申请](bscscan-support-draft.md) → 等待白名单 → 使用本包完整重验证 → 独立读回状态与构造参数。若要求签名，先展示确切消息、域名及作用，再单独确认；不申请转账和代币授权。

## 重现

仓库根目录，Node.js 22+、本地可信 solc 0.8.24：

```sh
node docs/tools/verify-submission-source.mjs --compiler /absolute/path/to/solc-0.8.24
# 可选，只读访问两个公开 RPC；不会操作钱包
node docs/tools/verify-submission-source.mjs --compiler /absolute/path/to/solc-0.8.24 --rpc
node --test docs/tools/submission.test.mjs docs/tools/public-docs.test.mjs
```

脚本离线模式会把 `source-consistency.json` 更新为离线结果。各字段只描述实际执行的核验。正式报名仍需本人登录币安、提供署名/实际表单要求的联系方式和奖励接收地址，并批准最终提交；见 [submission-status.json](submission-status.json)。
