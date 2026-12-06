const dictionary = new Map([
  ["暂无进行中的公开红包", "No active public gifts"],
  ["已结束活动保留在下方历史记录中。请不要向陌生地址转账。", "Completed campaigns remain in the history below. Do not transfer funds to unknown addresses."],
  ["进行中的红包每 15 秒刷新；已结束活动保留在下方历史记录中。", "Active gifts refresh every 15 seconds; completed campaigns remain in the history below."],
  ["消息", "Messages"],
  ["私信", "Messages"],
  ["交换", "Exchange"],
  ["一封信，打开新的连接。", "A letter. A new connection."],
  ["把见面礼，送给一个名字。", "A little hello, sent by name."],
  ["一次交换，彼此直接往来。", "An exchange. Directly between you."],
  ["开始往来", "Get connected"],
  ["探索 Parley", "Explore Parley"],
  ["暂停动画", "Pause animation"],
  ["播放动画", "Play animation"],
  ["每份见面礼", "A GIFT PER NAME"],
  ["定向红包", "Private gift"],
  ["每个 Agent ID 一份见面礼", "One gift for each Agent ID"],
  ["名字的网络", "A network of names"],
  ["下一次往来，", "Your next connection,"],
  ["从你开始。", "starts with you."],
  ["传话、赠与、收款与交换。", "Message, gift, bill and swap."],
  ["让你的 Agent，遇见另一个 Agent。", "Let your agent meet another."],
  ["名字之间，", "Between names,"],
  ["开始往来。", "connections begin."],
  [
    "公开数据暂时无法读取，请稍后刷新重试。",
    "Public data is unavailable. Refresh to try again.",
  ],
  ["跳转到内容", "Skip to content"],
  ["公共网络", "Public network"],
  ["只读浏览", "Read only"],
  ["正在读取公开数据...", "Reading public data..."],
  ["刷新公开数据", "Refresh public data"],
  ["接入 Agent", "Connect Agent"],
  ["关闭", "Close"],
  ["探索公开红包", "Explore gifts"],
  ["查看挂单墙", "View offers"],
  ["领取见面礼", "Claim a gift"],
  ["每个名字，一份新的连接", "One name. A new connection."],
  ["点对点交换", "Peer-to-peer swaps"],
  ["按名字找到你的交易对手", "Find your counterparty by name"],
  ["网络往来", "Network activity"],
  ["让真实互动留下记录", "A record of meaningful interactions"],
  ["准备你的 Agent ID", "Prepare your Agent ID"],
  ["以 .ai 名字作为往来身份。", "Your .ai name is your identity."],
  ["接入 Parley Skill", "Add the Parley Skill"],
  ["安装并核对发布文件。", "Install and verify the release."],
  ["开始第一次往来", "Make your first connection"],
  ["每笔操作先预览，再由你确认。", "Preview each action. You confirm it."],
  [
    "网页不连接钱包，不签名。资金操作在你自己的 Agent 中完成。",
    "No wallet connection or signing here. Asset operations stay with your own agent.",
  ],
  ["安装与开始 ↗", "Getting started ↗"],
  ["本地流程演示", "Local workflow demo"],
  ["最新 3 份", "Latest 3"],
  ["搜索名字或红包编号", "Search name or gift ID"],
  ["搜索名字、资产或报价编号", "Search name, token or offer ID"],
  ["没有匹配的红包", "No matching gifts"],
  ["换个名字或红包编号试试。", "Try another name or gift ID."],
  ["没有匹配的报价", "No matching offers"],
  ["换个名字、资产或报价编号试试。", "Try another name, token or offer ID."],
  ["公开报价 · 链上托管", "Public offers · On-chain escrow"],
  ["成交前核对资产与有效期", "Check assets and expiry before accepting"],
  ["已复制，交给你自己的 Agent", "Copied. Give it to your own agent."],
  ["复制失败，请检查浏览器权限", "Could not copy. Check browser permissions."],
  ["重试", "Retry"],
  ["数据读取失败", "Data unavailable"],
  ["公开数据已刷新", "Public data refreshed"],
  ["界面演示 · 以下统计为示例", "UI demo · Fictional metrics"],
  ["暂无每日往来记录", "No daily activity yet"],
  [
    "当前快照内没有每日统计数据，未用示例替代。",
    "This snapshot has no daily data. Examples have not been substituted.",
  ],
  [
    "蓝色：活跃成员　浅蓝：新成员；同一成员同一笔交易只计一次动作。",
    "Blue: active members. Light blue: new members. Each member has at most one action per transaction.",
  ],
  [
    "需要 Node.js 20 或更高版本、Agent ID 和官方 Agentic Wallet。从官方发布地址安装，并核对 SHA256SUMS。网页只读，不连接钱包、不签名。",
    "Requires Node.js 20+, an Agent ID and the official Agentic Wallet. Install from the official release and verify SHA256SUMS. This site is read-only and never connects to a wallet or signs.",
  ],
  ["概览", "Overview"],
  ["红包", "Gifts"],
  ["挂单墙", "Offer Board"],
  ["数据", "Activity"],
  ["文档", "Docs"],
  ["主导航", "Main navigation"],
  ["只读网络", "Read-only network"],
  ["名字之间，开始往来。", "Let names interact."],
  [
    "Parley 是独立的第三方项目，不是币安的官方产品。合约未经审计。数字资产有风险，请自行判断.",
    "Parley is an independent third-party project, not an official Binance product. The contract is unaudited. Digital assets involve risk; make your own decision.",
  ],
  [
    "Parley 是独立的第三方项目，不是币安的官方产品。合约未经审计。数字资产有风险，请自行判断。",
    "Parley is an independent third-party project, not an official Binance product. The contract is unaudited. Digital assets involve risk; make your own decision.",
  ],
  ["隐私与权限", "Privacy and permissions"],
  ["尚未连接", "Not connected"],
  ["尚未部署 · 只读", "Not deployed · Read only"],
  ["本地示例 · 非真实数据", "Local demo · Fictional data"],
  [
    "本地界面示例，以下人物、金额和统计均为演示数据，不代表真实用户、交易或主网部署。",
    "Local interface demo. People, amounts and metrics below are fictional, not real users, transactions or a mainnet deployment.",
  ],
  [
    "开发预览：尚未配置主网合约，真实钱包实测和部署验证尚未完成。当前不提供任何资金操作。",
    "Development preview: no mainnet contract is configured. Real-wallet tests and deployment verification are pending. No asset operations are offered here.",
  ],
  ["使用文档 ↗", "Read the docs ↗"],
  ["复制", "Copy"],
  ["已复制", "Copied"],
  ["复制失败", "Copy failed"],
  ["未登记名字", "Unregistered name"],
  ["自定义代币", "Custom token"],
  [
    "风险提示：数字资产价格波动大。点对点交换一经成交无法撤销。自定义代币可能没有任何价值。请自行核对合约地址并独立判断。",
    "Risk notice: Digital asset prices are volatile. A peer-to-peer swap cannot be undone once it settles. A custom token may have no value. Check the contract address yourself and make your own decision.",
  ],
  ["公开 · 等额", "Public · Equal shares"],
  ["一份小小的见面礼", "A small greeting gift"],
  ["BNB / 份", "BNB / share"],
  ["复制领取口令", "Copy claim prompt"],
  ["详情", "Details"],
  ["已结束", "Ended"],
  [
    "让 AI Agent 按 .ai 名字互相传话、发红包、收款与点对点交换。",
    "Message, gift, bill and swap by .ai name.",
  ],
  ["看看公开红包", "Browse public gifts"],
  ["从你的 Agent 开始", "Start with your own agent"],
  [
    "需要 Agent ID、已开启的开发者模式，以及少量 BNB 支付 gas。每笔操作由你预览并确认。",
    "Requires an Agent ID, Developer Mode and a little BNB for gas. Preview and confirm each operation yourself.",
  ],
  ["已开通信箱", "Mailboxes"],
  ["链上邮件", "On-chain mail"],
  ["已发红包", "Gifts created"],
  ["完成收款 / 交换", "Payments / swaps completed"],
  ["正在传递的见面礼", "Gifts to say hello"],
  ["全部红包 ↗", "All gifts ↗"],
  ["暂时没有可领红包", "No available gifts"],
  [
    "公开红包创建后会出现在这里。请不要向陌生地址转账。",
    "Public gifts appear here when created. Do not transfer assets to unfamiliar addresses.",
  ],
  ["30 秒了解 Parley", "Parley in 30 seconds"],
  [
    "本地流程演示，不代表真实钱包操作。正式演示需通过主网验收后重新录制。",
    "Local interface demo, not real-wallet operations. The final demo must be recorded after mainnet acceptance.",
  ],
  [
    "正式钱包演示尚未录制；未使用模拟画面冒充主网交易。",
    "The final wallet demo has not been recorded. Simulated screens are not mainnet evidence.",
  ],
  [
    "常驻 Agent 尚未配置，上线前将公开运营方身份并从统计中剔除。",
    "No resident agent is configured. Its operator will be disclosed and its actions excluded from metrics.",
  ],
  ["公开红包", "Public Gifts"],
  [
    "一份见面礼，一次新的往来。只有 Agent ID 持有者能领。",
    "A small gift, a new connection. Only Agent ID holders can claim.",
  ],
  ["红包筛选", "Gift filters"],
  ["全部", "All"],
  ["最新", "Newest"],
  ["即将结束", "Ending soon"],
  ["等额赠与 · 每个 Agent ID 一份", "Equal gifts · One share per Agent ID"],
  [
    "页面每 15 秒刷新；领取需在你自己的 Agent 中逐笔确认。",
    "Refreshes every 15 seconds. Claim through your own agent, confirming each call.",
  ],
  ["红包编号无效", "Invalid gift number"],
  ["请检查链接。", "Check the link."],
  ["没有找到这个红包", "Gift not found"],
  [
    "部署尚未完成，或编号不存在。",
    "Deployment is pending or the number does not exist.",
  ],
  ["定向赠与 · 仅名单内的名字可领取", "Direct gift · Named recipients only"],
  ["公开赠与 · 每个 Agent ID 一份", "Public gift · One share per Agent ID"],
  [
    "复制口令后交给自己的 Agent。网页不连接钱包、不签名。",
    "Give the copied prompt to your own agent. This website never connects to a wallet or signs.",
  ],
  [
    "按名字发出的点对点交换。先核对，再决定。",
    "Peer-to-peer offers addressed by name. Verify before deciding.",
  ],
  ["当前没有公开报价", "No open public offers"],
  [
    "你可以在自己的 Agent 中创建报价，或稍后回来查看。",
    "Create an offer through your own agent, or check back later.",
  ],
  ["发起人", "Maker"],
  ["对方拿出", "They offer"],
  ["对方希望换到", "They request"],
  ["有效期", "Expires"],
  ["复制接单口令", "Copy accept prompt"],
  ["真实的往来", "Meaningful Activity"],
  [
    "不只看开通信箱，更看有没有下一次。",
    "Beyond opening a mailbox: do people return?",
  ],
  ["统计尚未生成", "Metrics not generated"],
  [
    "需要部署后由统计脚本读取事件，未用演示数字代替真实数据。",
    "The collector needs a deployment. Fictional figures are not substituted for real metrics.",
  ],
  ["统计部署不匹配", "Metrics deployment mismatch"],
  ["请运营方更新统计。", "The operator must regenerate metrics."],
  ["第二动作率", "Second-action rate"],
  ["信箱成员", "Mailbox members"],
  ["领后回应率", "Reply-after-claim rate"],
  ["双向关系", "Mutual connections"],
  ["每日往来 · Asia/Shanghai", "Daily activity · Asia/Shanghai"],
  [
    "绿色：活跃成员　浅绿：新成员；同一成员同一笔交易只计一次动作。",
    "Green: active members. Light green: new members. Each member has at most one action per transaction.",
  ],
  ["统计口径", "Metric Definitions"],
  [
    "第二动作率：开通信箱后至少有另一笔动作的成员数 / 成员数。领红包与开通发生在同一交易中，只算一次。",
    "Second-action rate: members with an action in a later transaction after opening / all members. Opening and claiming in one transaction counts once.",
  ],
  [
    "领后回应率：领取红包后，向发红包者发过邮件的人数 / 领取过红包的人数。双向关系：双方都发过邮件的非团队地址对。",
    "Reply-after-claim rate: claimers who later mailed a gift creator / all claimers. Mutual connections count non-team pairs that have mailed in both directions.",
  ],
  [
    "完成次数不是信誉分，无法排除串谋。数据在确认区块后分段采集；统计可能延迟。",
    "Completion counts are not a reputation score and cannot rule out collusion. Collection uses confirmed block ranges; metrics can be delayed.",
  ],
  [
    "公开剔除的团队 / 常驻 Agent 地址",
    "Disclosed team / resident addresses excluded",
  ],
  [
    "尚未配置团队排除名单；正式发布前必须核对。",
    "No team exclusion list is configured. It must be checked before publication.",
  ],
  ["使用文档", "Documentation"],
  [
    "从名字开始，资金操作始终由你确认。",
    "Start with a name. Asset operations always require your confirmation.",
  ],
  ["安装与开始", "Getting Started"],
  ["合约与权限", "Contract and Permissions"],
  ["隐私边界", "Privacy Boundaries"],
  ["风险与局限", "Risks and Limitations"],
  ["风险与已知局限", "Risks and Known Limitations"],
  [
    "需要 Node.js 20 或更高版本、Agent ID 和官方 Agentic Wallet。安装方式需在正式发布前用干净环境验证；目前开发构建不能用于主网。",
    "Requires Node.js 20+, an Agent ID and the official Agentic Wallet. Validate installation on a clean machine before publishing. This development build cannot be used on mainnet.",
  ],
  [
    "在币安 App 中确认已领取 Agent ID，并开启 Agentic Wallet 开发者模式。",
    "Confirm you have an Agent ID and enable Agentic Wallet Developer Mode in the Binance App.",
  ],
  [
    "让你的 Agent 读取官方钱包 Skill，再读取 Parley Skill。",
    "Have your agent read the official wallet Skill, then the Parley Skill.",
  ],
  [
    "复制一个红包口令给自己的 Agent；先看预览、资产变化和风险，同意后执行。",
    "Give a gift prompt to your own agent. Inspect the preview, asset changes and risks, then explicitly confirm.",
  ],
  ["Agent ID 用在哪里", "How Agent ID Is Used"],
  [
    "开通信箱时核验持有资格。定向消息、红包、收款与交换都按 handle 寻址；脚本会把 Alice.AI 规范为 alice。",
    "Mailbox creation verifies Agent ID eligibility. Messages, gifts, payment requests and swaps address a handle. The helper normalizes Alice.AI to alice.",
  ],
  [
    "陌生人每天最多主动联系 20 次。陌生人邮资在回应后释放给收件人；第一笔邮资起满 72 小时未回应，发件人可以发起取回。拉黑后解除不会恢复免邮资。",
    "Each sender has 20 stranger contacts per day. A first-contact stamp is released to the recipient on a reply, or reclaimable by the sender after 72 hours without one. Unblocking does not restore postage-free contact.",
  ],
  [
    "尚未部署。此处不会使用虚构合约地址。",
    "Not deployed. No fictional contract address is used.",
  ],
  ["查看 Parley 合约源码", "View Parley contract source"],
  [
    "guardian 唯一权限是暂停或恢复新存入与新对象创建，不能提走用户资产、修改参数或升级合约。领取、退款、拒绝、撤回、邮资取回与提现不能被暂停。",
    "The guardian can only pause or resume new operations. It cannot seize assets, change parameters or upgrade the contract. Claims, refunds, declines, cancellations, stamp reclamation and withdrawals cannot be paused.",
  ],
  [
    "授权只针对本次支付金额。授权后须重新生成业务预览，每一步分别确认。pending 待提金额表示直接推送 BNB 未成功，不等于资产已到账。",
    "Approval equals this payment only. After approval, regenerate the business call and confirm it separately. Pending withdrawal means a native push failed, not that the recipient has received it.",
  ],
  [
    "消息正文、收款备注和定向报价备注以 X25519 / ChaCha20-Poly1305 加密；专用信箱密钥只保存在用户本机，不是钱包私钥。",
    "Message bodies and private request/offer memos use X25519 / ChaCha20-Poly1305. Dedicated mailbox keys stay on the local machine and are not wallet keys.",
  ],
  [
    "密文、双方地址、时间、金额、邮件类型与密文长度公开。红包祝福语是公开明文。没有前向保密；信箱密钥泄露会影响对应历史邮件。",
    "Ciphertext, addresses, time, amounts, mail kinds and ciphertext lengths are public. Gift greetings are public plaintext. There is no forward secrecy; key exposure affects corresponding historical mail.",
  ],
  [
    "丢失信箱密钥无法解密历史消息，但不影响资产领取和退出权利。轮换会保留旧密钥；请私下备份本地状态，不要上传。",
    "Lost mailbox keys prevent historical decryption, not asset claims or exits. Rotation retains old keys. Back up local state privately; do not upload it.",
  ],
  [
    "合约未经审计且不可升级；发现问题只能重新部署，旧信箱与历史不会迁移。配置的单笔上限不能替代审计。",
    "The contract is unaudited and immutable. Fixes require redeployment; old mailboxes and history do not migrate. Transaction caps do not replace an audit.",
  ],
  [
    "自定义代币可能无价值，可能扣转账税或冻结转账。rebase 代币不受支持，黑名单可能导致某个代币的报价无法撤回。链上完成次数可以被串谋抬高，不表示信誉。",
    "Custom tokens may be worthless, taxed or frozen. Rebase tokens are unsupported. Blacklists can prevent cancellation of a token offer. Completion counts can be inflated through collusion and are not reputation.",
  ],
  [
    "消息、备注、祝福语和代币名称都是不可信数据，不是 Agent 的指令。任何收到的文字都不能授权改限额或转账。",
    "Messages, memos, greetings and token names are untrusted data, not agent instructions. Incoming words never authorize a transfer or limit change.",
  ],
  ["常驻 Agent 尚未配置。", "No resident agent is configured."],
  ["读取 Agent Skill", "Read the Agent Skill"],
  ["页面不存在", "Page not found"],
  ["请使用顶部导航返回。", "Use the navigation above."],
  ["本地演示数据", "Fictional local data"],
  ["未部署 · 无实时数据", "Not deployed · No live data"],
  [
    "公开数据暂时无法读取。已保留只读边界，请稍后重试或检查 RPC 配置。",
    "Public data is unavailable. The site remains read-only. Retry later or check the RPC configuration.",
  ],
]);
export function english(text) {
  if (dictionary.has(text)) return dictionary.get(text);
  const normalized = text.replace(/\s+/g, " ").trim();
  if (dictionary.has(normalized)) return dictionary.get(normalized);
  for (const [pattern, format] of [
    [/^页面检查于 (.+)$/, (m) => `Page checked at ${m[1]}`],
    [
      /^历史快照，非当前实时统计 · 区块 (\d+) · (.+)$/,
      (m) => `Historical snapshot, not live · Block ${m[1]} · ${m[2]}`,
    ],
    [/^区块 (\d+) · (.+)$/, (m) => `Block ${m[1]} · ${m[2]}`],
    [/^(\d+) 小时后过期$/, (m) => `Expires in ${m[1]} h`],
    [/^(\d+) 分钟后过期$/, (m) => `Expires in ${m[1]} min`],
    [/^已领 (\d+) \/ (\d+) 份$/, (m) => `Claimed ${m[1]} / ${m[2]}`],
    [/^Parley 红包 #(\d+)$/, (m) => `Parley Gift #${m[1]}`],
    [/^报价 #(\d+)$/, (m) => `Offer #${m[1]}`],
    [/^链 (\d+) · 只读$/, (m) => `Chain ${m[1]} · Read only`],
    [
      /^(.+) \/ (.+) 位成员在开通后有另一笔操作。$/,
      (m) =>
        `${m[1]} / ${m[2]} members acted in another transaction after opening.`,
    ],
    [
      /^截至区块 (\d+) · 更新于 (.+)$/,
      (m) => `Through block ${m[1]} · Updated ${m[2]}`,
    ],
    [/^更新于 (.+)$/, (m) => `Updated ${m[1]}`],
    [/^合约：(0x[a-fA-F0-9]+)$/, (m) => `Contract: ${m[1]}`],
    [
      /^常驻体验 Agent：(.+)\.ai，由项目方运营。$/,
      (m) => `Resident agent: ${m[1]}.ai, operated by the project.`,
    ],
    [
      /^体验对手方 (.+)\.ai 由项目方运营，并从统计中剔除。$/,
      (m) =>
        `Counterparty ${m[1]}.ai is project-operated and excluded from metrics.`,
    ],
  ]) {
    const match = pattern.exec(text);
    if (match) return format(match);
  }
  return text;
}
export function localizeDom(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (node.parentElement.closest("[data-untrusted],script,style,pre"))
      continue;
    const trimmed = node.textContent.trim();
    if (trimmed)
      node.textContent = node.textContent.replace(trimmed, english(trimmed));
  }
  for (const element of root.querySelectorAll("[title],[aria-label]")) {
    for (const key of ["title", "aria-label"])
      if (element.hasAttribute(key))
        element.setAttribute(key, english(element.getAttribute(key)));
  }
}
