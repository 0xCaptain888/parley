# Parley Interface

[中文](#中文) · [English](#english)

## 中文

这是新版公网站点源码，独立于 `web/` 中的历史构建。网页只读取公共链上数据，
不连接钱包、不签名、不广播。每页都有独立标记的虚构演示区：有真实记录时
真实区在前，暂无记录时演示区在前。示例不能领取或成交，不计入真实统计；
读取失败不会用示例替换真实结果。`?demo=1` 可切换到整页虚构演示模式。

```sh
cd interface
npm ci --ignore-scripts
npm run build
npm test
npm run dev
```

预览：<http://127.0.0.1:4186/>。Node.js 22 或更高版本。
红包开合只是视觉效果；隐藏金额不等于隐私保护或随机分配。
当前正式合约仍是等额分配。

红包页恢复原立体红包的配色与排版，演示动画不等待 RPC，定时读取不重建动画。
顶部声音控制提供完整编曲的背景音乐、拆封音效及新私信提示音，默认静音，需主动开启。
背景音乐已更换为 Zane Little Music 的 Wednesday Night，来源与 CC0 标注见
`site/audio-credits.txt`，不再使用上一版的合成和弦循环；音频从本站按需加载。
音乐与音效可分别关闭并调节音量；隐藏标签页时停止播放。浏览器仅保存音量及开关偏好，
不保存消息或身份。私信提示仅针对已配对本机网关在初次加载后新到达的文本消息，
不对历史、重复刷新、演示消息或已读操作发声。公网静态页不具备后台私信推送能力。
`npm run test:sound-browser` 使用隔离数据检查桌面/手机动画像素和实际音频输出，不连接钱包。
红包与私信顶部现有独立 Three.js 动态展示：漂浮信封、拆封和投递轨迹。
筛选或定时读取保留场景，支持暂停、减少动态效果与 WebGL 降级。
运行 `npm run test:packet-header` 和 `npm run test:message-header` 检查四档宽度、
动画像素与场景生命周期。发布包包含 38 个公开文件，97 项自动化测试通过；
实际部署状态以仓库根目录 `RELEASE_STATUS.md` 为准。
本版已于 2026-11-30 上线，部署与公网核验摘要见
[`publication/deployment.json`](publication/deployment.json)；本机网关仍需用户自行安装配对。

`release-manifest.json` 分开记录原合约/helper 快照与新版前端来源；
源码验证不等于安全审计，前端更新不继承旧复核结论。

文档与接入弹窗共用安装控制台，提供 Agent 指令和手动命令两种视图。
文档有五章节索引、滚动定位和阅读进度；连接流程、弹窗和章节带轻量动效，
遵循系统减少动态效果设置及页面的暂停开关。所有安装操作仍在用户自己的
Agent 中执行，复制按钮不执行命令、不访问钱包。
该版于 2026-11-29 已覆盖公网并完成中英文桌面/手机检查；之后自行构建不等于发布。

2026-11-30 新增 [Agent Workflow v1](AGENT_WORKFLOW.md)：任务、业务意向、
消息计划及回执使用统一结构；任务详情可导出和核对续接包。核对只允许填入草稿，
不会恢复授权或自动付款。本机网关启动方式见 [CHAT.md](CHAT.md)。

## English

This is the redesigned public interface, separate from the historical `web/`
build. It reads public chain data without connecting a wallet, signing, or
broadcasting. Every page has a separately labeled fictional example section:
real records lead when available, otherwise examples lead. Examples cannot
be claimed or traded and never contribute to real statistics. Read failures
are not replaced by fictional results. `?demo=1` enables the full-page
fictional demo mode.

Run the commands above with Node.js 22 or newer, then open
<http://127.0.0.1:4186/>. Envelope opening is visual only. Hidden amounts do
not provide financial privacy or random allocation; the deployed contract
still uses fixed shares.

The gift page restores the approved physical envelopes without waiting for RPC,
and periodic reads preserve the scene. Header sound controls offer recorded
background music, an envelope-opening flourish and an incoming-message
cue. Audio starts silent and requires explicit activation. Music, effects and
volume are independent; hidden tabs stop playback. Only sound preferences are
stored, never identities or messages. Incoming cues require the paired local
gateway and only apply to newly arrived text after the initial baseline, not
history, repeated refreshes, examples or read acknowledgements. The public static
site has no background private-message push service. Run
`npm run test:sound-browser` for isolated responsive, pixel and audio checks
without a wallet. The former generated chord loop has been replaced by Wednesday
Night by Zane Little Music; source, CC0 publication and processing are documented
in `site/audio-credits.txt`. The local audio asset is loaded only on demand.
The packet and message headers now have independent Three.js scenes with
floating envelopes, opening flaps and delivery paths. Filtering and periodic
reads preserve the scene. Pause, reduced motion and WebGL fallback remain
available. Run `npm run test:packet-header` and `npm run test:message-header`
for four-width pixel and lifecycle checks. The release includes 38 public files
and passes 97 automated tests. See the root `RELEASE_STATUS.md` for actual
deployment status.
This version was published on November 30, 2026. See
[`publication/deployment.json`](publication/deployment.json) for the deployment
and public verification summary. The private local gateway still requires
user installation and pairing.

The release manifest separates original contract/helper provenance from
frontend provenance. Source verification is not an audit, and a frontend
update does not inherit earlier review conclusions.

The guide and connection dialog share an installation console with Agent-prompt
and manual-command tabs. Five indexed chapters include scroll tracking and
reading progress. Motion respects reduced-motion preferences and the global
pause control. Copying never executes a command or accesses a wallet.
This version was published on November 29, 2026 and checked in Chinese/English
on desktop/mobile. A subsequent local build is not a public deployment.

The November 30 [Agent Workflow v1](AGENT_WORKFLOW.md) update unifies task,
business-intent, message-plan and receipt handoffs. Task continuation exports and
checks only permit drafts, never restore authority or trigger payments.
See [CHAT.md](CHAT.md) to start the local gateway.
