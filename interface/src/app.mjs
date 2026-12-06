import {
  createPublicClient,
  http,
  fallback,
  formatUnits,
  parseAbi,
} from "viem";
import {
  createIcons,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  Copy,
  Check,
  Gift,
  CircleHelp,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Inbox,
  FileText,
  LayoutDashboard,
  ChartNoAxesCombined,
  BookOpen,
  Terminal,
  X,
  Search,
  Mail,
  Users,
  CirclePlay,
  Clock3,
  CircleDollarSign,
  ArrowDown,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Github,
} from "lucide";
import abi from "./abi.json";
import { english, localizeDom } from "./i18n.mjs";
import { sourceOrder, pageKind, exampleGifts, exampleOffers, exampleActivity } from "./presentation.mjs";
import { guideChapters, installationCommands, onboardingPrompt } from "./guide.mjs";
import { mountChat } from "./chat.mjs";
import { surfaceHeader, packetMasthead, offerTicket, activityPanel, networkSummary } from "./surfaces.mjs";
import { mountSoundControls } from "./sound-controls.mjs";
import campaignBinding from "./campaign-binding.json";
import { deploymentScope, assertCampaignBinding, validateCampaignConfig, scopedHref, campaignPrompt } from "./deployment-scope.mjs";

import { readCampaignPackets, collectPacketFeeds, campaignCardAction } from "./campaign-feed.mjs";
import { campaignHistoryRegion } from "./campaign-history.mjs";
import { readStatisticsJson, campaignStatisticsPanel, validateOriginalStatistics } from "./statistics-evidence.mjs";

const app = document.querySelector("#app");
let scope, config;
try {
  scope = deploymentScope(location.pathname);
  // Fail closed before reading a campaign or generating any action prompt.
  if (scope.campaign) assertCampaignBinding(campaignBinding);
  const response = await fetch(scope.configUrl, { cache: "no-store" });
  if (!response.ok) throw new Error("Deployment configuration unavailable");
  config = await response.json();
  if (scope.campaign) validateCampaignConfig(config, campaignBinding);
} catch (error) {
  app.textContent = error.message;
  throw error;
}
const demo = new URLSearchParams(location.search).get("demo") === "1";
const en = new URLSearchParams(location.search).get("lang") === "en";
const route = scope.route;
document.body.classList.toggle("home-page", route === "/");
document.body.classList.toggle("guide-page", route === "/docs");
document.body.classList.toggle("chat-page", route === "/messages");
document.body.classList.toggle("surface-page", ["/board", "/messages", "/stats"].includes(route));
document.body.classList.toggle("board-page", route === "/board");
document.body.classList.toggle("stats-page", route === "/stats");
document.body.classList.toggle("packets-page", route === "/packets");
const visibility = () => document.body.classList.toggle("page-inactive", document.hidden);
document.addEventListener("visibilitychange", visibility);
visibility();
const query = new URLSearchParams({
  ...(demo ? { demo: "1" } : {}),
  ...(en ? { lang: "en" } : {}),
});
const suffix = query.size ? `?${query}` : "";
document.documentElement.lang = en ? "en" : "zh-CN";
if (en) document.title = "Parley · Let names interact.";
const language = document.querySelector("#language"),
  languageUrl = new URL(location.href);
if (en) languageUrl.searchParams.delete("lang");
else languageUrl.searchParams.set("lang", "en");
language.href = languageUrl.pathname + languageUrl.search;
language.textContent = en ? "中文" : "EN";
const ZERO = `0x${"0".repeat(40)}`;
const registryAbi = parseAbi([
  "function handleOf(address) view returns (string)",
]);
const tokenAbi = parseAbi(["function decimals() view returns(uint8)"]);
const clean = (s) =>
  String(s || "").replace(
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,
    ""
  );
const icons = () =>
  createIcons({
    attrs: { class: "icon" },
    icons: {
      ArrowUpRight,
      ArrowRight,
      ArrowLeftRight,
      Copy,
      Check,
      Gift,
      CircleHelp,
      RefreshCw,
      ShieldCheck,
      TriangleAlert,
      Inbox,
      FileText,
      LayoutDashboard,
      ChartNoAxesCombined,
      BookOpen,
      Terminal,
      X,
      Search,
      Mail,
      Users,
      CirclePlay,
      Clock3,
      CircleDollarSign,
      ArrowDown,
      Pause,
      Play,
      Plus,
      SlidersHorizontal,
      Github,
    },
  });
const icon = (name) => `<i data-lucide="${name}" class="icon"></i>`;
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const fmt = (n, d = 18) => formatUnits(BigInt(n), d);
const time = (t) => {
  const diff = Math.max(0, t - Math.floor(Date.now() / 1000));
  return diff > 3600
    ? `${Math.ceil(diff / 3600)} 小时后过期`
    : `${Math.ceil(diff / 60)} 分钟后过期`;
};
const actionPrompt = (text) =>
  demo
    ? en
      ? `Parley UI demo only. Explain this fictional example: ${text}. Do not prepare, sign or broadcast a transaction.`
      : `Parley 界面演示：仅解释虚构示例「${text}」，不要生成、签名或广播交易。`
    : scope.campaign ? campaignPrompt(text, config, en) : text;
let toastTimer;
function toast(message) {
  const t = document.querySelector("#toast");
  t.textContent = en ? english(message) : message;
  t.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("visible"), 2400);
}
const sound = mountSoundControls(document.querySelector(".topbar-actions"), { en, toast });
function button(text, data, variant = "", ico = "copy") {
  const b = el("button", `button ${variant}`);
  b.type = "button";
  b.innerHTML = icon(ico);
  b.append(el("span", "", text));
  b.title = text;
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(data);
      toast("已复制，交给你自己的 Agent");
      b.querySelector("span").textContent = en ? "Copied" : "已复制";
      b.querySelector("i,svg")?.remove();
      b.insertAdjacentHTML("afterbegin", icon("check"));
      icons();
      setTimeout(() => {
        b.querySelector("span").textContent = en ? english(text) : text;
        b.querySelector("i,svg")?.remove();
        b.insertAdjacentHTML("afterbegin", icon(ico));
        icons();
      }, 1800);
    } catch {
      toast("复制失败，请检查浏览器权限");
    }
  });
  return b;
}
function navigateLink(text, href, cls = "") {
  const a = el("a", cls, text);
  a.href = scopedHref(href, scope) + suffix;
  return a;
}
document.querySelectorAll("nav a").forEach((a) => {
  const base = a.getAttribute("href");
  if (route === base || (base === "/packets" && route.startsWith("/p/"))) {
    a.classList.add("active");
    a.setAttribute("aria-current", "page");
    document.querySelector("#page-name").textContent = a.textContent;
  }
  a.href = scopedHref(base, scope) + suffix;
});
document
  .querySelectorAll(
    '.brand,.footer-brand,.mobile-brand,.dialog-docs,.footer-links a[href="/docs"]'
  )
  .forEach((a) => (a.href = a.getAttribute("href") + suffix));
const network = document.querySelector("#network");
network.classList.toggle("offline", !config.contract);
network.append(
  document.createTextNode(
    demo
      ? "本地示例 · 非真实数据"
      : config.contract
      ? `链 ${config.chainId} · 只读`
      : "尚未部署 · 只读"
  )
);
network.childNodes[1]?.remove();
if (demo)
  document.querySelector("#notice").textContent =
    "本地界面示例，以下人物、金额和统计均为演示数据，不代表真实用户、交易或主网部署。";
else if (!config.contract)
  document.querySelector("#notice").textContent =
    "开发预览：尚未配置主网合约，真实钱包实测和部署验证尚未完成。当前不提供任何资金操作。";
else if (scope.campaign)
  document.querySelector("#notice").textContent = en
    ? "Independent campaign contract. The original mailbox and history remain unchanged. One claim per wallet, not a guarantee of one human."
    : "独立活动合约：原信箱与历史记录不变。每地址限领一次，不保证同一真人无法使用多个地址。";
const chain = {
  id: config.chainId,
  name: "BSC",
  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
  rpcUrls: { default: { http: config.rpcs } },
  ...(config.multicall
    ? { contracts: { multicall3: { address: config.multicall } } }
    : {}),
};
const client = createPublicClient({
  chain,
  transport: fallback(
    config.rpcs.map((u) => http(u, { timeout: 6000, retryCount: 0 })),
    { retryCount: 0 }
  ),
});
const read = (functionName, args = []) =>
  client.readContract({ address: config.contract, abi, functionName, args });
async function batch(names) {
  if (config.multicall) {
    try {
      return await client.multicall({
        contracts: names.map(([functionName, args = []]) => ({
          address: config.contract,
          abi,
          functionName,
          args,
        })),
        allowFailure: false,
      });
    } catch {
      /* Read individual storage values when Multicall3 is unavailable. */
    }
  }
  const out = [];
  for (let i = 0; i < names.length; i += 12)
    out.push(
      ...(await Promise.all(names.slice(i, i + 12).map(([n, a]) => read(n, a))))
    );
  return out;
}
async function name(a) {
  const h = await client.readContract({
    address: config.registry,
    abi: registryAbi,
    functionName: "handleOf",
    args: [a],
  });
  return /^[a-z0-9]{1,64}$/.test(h) ? `${h}.ai` : "未登记名字";
}
async function token(a, n) {
  if (a.toLowerCase() === ZERO) return { symbol: "BNB", amount: fmt(n) };
  const listed = Object.entries(config.tokens).find(
    ([, b]) => b.toLowerCase() === a.toLowerCase()
  );
  const d = await client.readContract({
    address: a,
    abi: tokenAbi,
    functionName: "decimals",
  });
  return {
    symbol: listed?.[0] || "自定义代币",
    amount: fmt(n, Number(d)),
    ...(listed ? {} : { contract: a }),
  };
}
function head(title, desc, eyebrow = "PARLEY / PUBLIC NETWORK") {
  const h = el("div", "page-head");
  h.innerHTML = `<div><p class="eyebrow"></p><h1></h1><p class="description"></p></div>`;
  h.querySelector(".eyebrow").textContent = eyebrow;
  h.querySelector("h1").textContent = title;
  h.querySelector(".description").textContent = desc;
  const a = navigateLink("使用文档 ↗", "/docs", "head-link");
  h.append(a);
  app.append(h);
}
function strip(metrics) {
  const s = el("div", "summary-strip");
  for (const [index, [label, value, unit]] of metrics.entries()) {
    const e = el("div"),
      name = el("div", "metric-name");
    name.innerHTML = icon(
      ["users", "mail", "gift", "arrow-left-right"][index % 4]
    );
    name.append(el("span", "", label));
    e.append(name);
    const v = el("div", "metric-value", value);
    if (unit) v.append(el("span", "metric-unit", unit));
    e.append(v);
    s.append(e);
  }
  return s;
}
function empty(title, message) {
  const box = el("div", "empty");
  box.innerHTML = icon("inbox");
  box.append(el("h2", "", title), el("p", "", message));
  return box;
}
function codebox(text) {
  const c = el("div", "codebox");
  c.append(el("pre", "", text));
  c.append(button("复制", text, "icon-only"));
  return c;
}
function risk() {
  const r = el("div", "risk");
  r.innerHTML = icon("triangle-alert");
  r.append(
    el(
      "span",
      "",
      "风险提示：数字资产价格波动大。点对点交换一经成交无法撤销。自定义代币可能没有任何价值。请自行核对合约地址并独立判断。"
    )
  );
  return r;
}
function packetCard(p, { example = demo } = {}) {
  const c = el("article", "packet");
  const completed = !example && p.claimed >= p.shares;
  c.dataset.source = example ? "example" : "live";
  if (!example) c.dataset.deployment = p.campaignConfig ? "campaign" : scope.campaign ? "campaign" : "legacy";
  const top = el("div", "packet-top");
  top.append(el("div", "avatar", p.from.slice(0, 1).toUpperCase()));
  const identity = el("div");
  identity.append(
    el("div", "packet-name", p.from),
    el("div", "packet-id", example ? `EXAMPLE ${String(p.id).padStart(2, "0")}` : p.campaignConfig ? `${en ? "CAMPAIGN" : "活动红包"} #${p.id}` : `PARLEY #${p.id}`)
  );
  top.append(identity);
  top.append(el("span", "tag", example ? (en ? "Fictional gift" : "虚构红包") : p.direct ? "定向红包" : "公开红包"));
  c.append(top);
  const face = el("div", "gift-face");
  const visual = el("button", "packet-visual");
  visual.type = "button";
  visual.dataset.open = "false";
  visual.setAttribute("aria-expanded", "false");
  const updateVisualLabel = () => {
    const open = visual.dataset.open === "true";
    visual.setAttribute(
      "aria-label",
      en
        ? open
          ? "Close gift envelope"
          : "Open gift envelope"
        : open
        ? "收起红包"
        : "展开红包"
    );
    visual.title = visual.getAttribute("aria-label");
  };
  updateVisualLabel();
  visual.innerHTML =
    '<span class="packet-fallback" aria-hidden="true"><span class="packet-paper">hello.</span><span class="packet-pocket"></span><span class="packet-flap"></span><span class="packet-seal">p.</span></span>';
  visual.addEventListener("click", () => {
    visual.dataset.open = String(visual.dataset.open !== "true");
    visual.setAttribute("aria-expanded", visual.dataset.open);
    updateVisualLabel();
    if (visual.dataset.open === "true") sound.effect("gift");
  });
  const words = el("div", "packet-words");
  words.append(el("div", "packet-kicker", "A LITTLE SURPRISE"));
  const invitation = el("h3", "packet-invitation");
  invitation.append(
    el("span", "", en ? "A little" : "一份心意，"),
    el("span", "", completed ? (en ? "delivered." : "全部送达。") : (en ? "surprise." : "等你开启。"))
  );
  words.append(invitation);
  const greeting = el(
    "div",
    "memo",
    clean(p.memo) || (en ? "A small greeting gift" : "一份小小的见面礼")
  );
  greeting.dataset.untrusted = "";
  words.append(greeting);
  const edition = el(
    "div",
    "packet-edition",
    `${example ? "EXAMPLE" : "GIFT NO."} ${String(p.id).padStart(3, "0")}`
  );
  words.append(edition);
  face.append(visual, words);
  c.append(face);
  const bottom = el("div", "packet-bottom"),
    progress = el("div", "progress"),
    fill = el("span");
  fill.style.width = `${Math.min(
    100,
    Math.max(0, (p.claimed / p.shares) * 100)
  )}%`;
  progress.append(fill);
  const meta = el("div", "packet-meta");
  const remaining = el("span", "packet-remaining");
  remaining.append(
    el("strong", "", String(Math.max(0, p.shares - p.claimed))),
    el("span", "", en ? ` / ${p.shares} left` : ` / ${p.shares} 份待领取`)
  );
  remaining.title = en
    ? `Claimed ${p.claimed} / ${p.shares}`
    : `已领 ${p.claimed} / ${p.shares} 份`;
  const expiry = el("span", "packet-expiry");
  expiry.innerHTML = icon("clock-3");
  expiry.append(el("span", "", time(p.expiry)));
  meta.append(remaining, expiry);
  const actions = el("div", "packet-actions");
  if (example) actions.append(el("span", "example-note",
    en ? "Fictional example · Not claimable" : "虚构示例 · 不可领取"));
  else {
    const action = p.campaignConfig ? campaignCardAction(p, campaignBinding, en) : null;
    actions.append(
      button("复制领取口令", action?.prompt || actionPrompt(en ? `Claim Parley #${p.id}` : `领 Parley 红包 #${p.id}`), "red"),
      navigateLink("详情", action?.href || `/p/${p.id}`, "button secondary")
    );
  }
  bottom.append(meta, progress, actions);
  c.append(bottom);
  return c;
}
let historyRecordCount = 0;
let sourceState = { count: 0, status: "empty" };
function setSource(count, status = count > 0 ? "available" : "empty") {
  sourceState = { count: count + historyRecordCount, status: historyRecordCount && status === "empty" ? "available" : status };
}
function appendCampaignHistory(host, compact = false) {
  if (demo) return;
  const { region, loaded } = campaignHistoryRegion({ binding: campaignBinding, en, compact, onLoaded: record => {
    historyRecordCount = record.claimed;
    if (!sourceState.count) setSource(0, sourceState.status);
    if (app.querySelector(":scope > .live-region")) mountPresentation();
  } });
  host.append(region);
  return loaded;
}
function exampleThread() {
  const thread = el("div", "example-thread");
  for (const [ico, from, text] of [
    ["mail", "hello.ai → atlas.ai", en ? "A hello, sent by name." : "你好，很高兴在这里遇见你。"],
    ["gift", "atlas.ai → hello.ai", en ? "A little gift for our first connection." : "一份小小见面礼，送给新的连接。"],
    ["check", "hello.ai → atlas.ai", en ? "Received. Let us keep in touch." : "收到了，下次继续聊。"],
  ]) {
    const row = el("div", "example-message");
    row.innerHTML = icon(ico);
    row.append(el("small", "", from), el("p", "", text));
    thread.append(row);
  }
  return thread;
}
function exampleExchange() {
  const rows = el("div", "offer-grid");
  for (const offer of exampleOffers) {
    const parse = value => {
      const [amount, symbol] = value.split(" ");
      return { amount, symbol };
    };
    rows.append(offerTicket({ ...offer, give: parse(offer.give), want: parse(offer.want) }, { en, example: true }));
  }
  return rows;
}
function exampleChart() {
  const fragment = el("div", "example-activity");
  const snapshot = {
    members: exampleActivity.members, pairs: 9,
    retention: { secondAction: 0.444, secondActionMembers: 16, claimers: 30, repliedAfterClaim: 0.333 },
    requests: { paid: 5 }, offers: { settled: 7 },
    daily: exampleActivity.days.map(day => ({ date: day.label, activeMembers: day.active, newMembers: day.joined })),
  };
  fragment.append(networkSummary(snapshot, { en, example: true }), activityPanel(snapshot, { en, example: true }));
  return fragment;
}
function createShowcase() {
  const kind = pageKind(route);
  const titles = {
    overview: ["一段往来，三种可能。", "One connection. Many possibilities."],
    gifts: ["一份心意，等你开启。", "A little hello. Ready to unfold."],
    gift: ["从一份见面礼开始。", "A connection begins with a gift."],
    offers: ["一次交换，两边心意。", "An exchange. Two sides of a connection."],
    activity: ["往来，慢慢有了形状。", "See a network take shape."],
    guide: ["从第一声你好开始。", "Start with a simple hello."],
  };
  const box = el("section", "source-region showcase");
  box.dataset.showcase = kind;
  box.dataset.source = "example";
  box.setAttribute("aria-label", en ? "Fictional examples" : "虚构演示区");
  const heading = el("div", "showcase-heading");
  const title = el("div");
  const kicker = el("p", "showcase-kicker");
  kicker.innerHTML = icon("circle-play");
  kicker.append(document.createTextNode("PARLEY / EXAMPLE EDITION"));
  title.append(kicker, el("h2", "", titles[kind][en ? 1 : 0]));
  const badge = el("span", "source-badge");
  badge.innerHTML = icon("circle-play");
  badge.append(el("span", "", en ? "DEMO · FICTIONAL DATA" : "演示区 · 虚构数据"));
  heading.append(title, badge);
  box.append(heading);
  if (kind === "gifts") {
    const grid = el("div", "packet-grid");
    exampleGifts(undefined, en).forEach(p => grid.append(packetCard(p, { example: true })));
    box.append(grid);
  } else if (kind === "offers") box.append(exampleExchange());
  else if (kind === "activity") box.append(exampleChart());
  else {
    const journey = el("div", "example-journey");
    journey.append(packetCard(exampleGifts(undefined, en)[0], { example: true }), exampleThread());
    box.append(journey);
  }
  box.append(el("p", "showcase-disclosure", en
    ? "Names, records and metrics in this section are fictional. They are not real users, on-chain activity or available offers."
    : "本区名字、记录和统计均为虚构示例，不代表真实用户、链上活动或可领取、可成交的对象。"));
  return box;
}
function mountPresentation() {
  if (demo) return;
  const hero = app.querySelector(":scope > .experience");
  const head = app.querySelector(":scope > .page-head, :scope > .surface-masthead");
  const signoff = app.querySelector(":scope > .postscript");
  const toolbar = route === "/packets" ? app.querySelector(":scope > .toolbar") : null;
  let live = app.querySelector(":scope > .live-region");
  if (!live) {
    live = el("section", "source-region live-region");
    live.dataset.source = "live";
    const contents = [...app.children].filter(node => ![hero, head, signoff, toolbar].includes(node));
    live.append(...contents);
  }
  live.dataset.status = sourceState.status;
  const oldHeading = live.querySelector(":scope > .source-heading");
  oldHeading?.remove();
  const label = el("div", "source-heading");
  const name = el("strong");
  name.innerHTML = icon(route === "/docs" ? "book-open" : "shield-check");
  name.append(el("span", "", en ? (route === "/docs" ? "PROJECT DOCUMENTATION" : "ON-CHAIN DATA") : (route === "/docs" ? "项目文档" : "真实链上数据")));
  label.append(name, el("span", "", en
    ? ({ loading: "Reading live records", empty: "No records available", unavailable: historyRecordCount ? "Some live data unavailable · Verified history retained" : "Read unavailable · Not replaced by examples", available: "Independent of fictional examples", reference: "Published project information" }[sourceState.status])
    : ({ loading: "正在读取真实记录", empty: "暂无可展示记录", unavailable: historyRecordCount ? "部分实时数据不可用 · 已保留核验历史" : "读取失败 · 未用示例替代", available: "与虚构示例独立展示", reference: "公开项目信息" }[sourceState.status])));
  live.prepend(label);
  let example = app.querySelector(":scope > .showcase");
  if (!example) example = createShowcase();
  const ordered = sourceOrder(sourceState).map(source => source === "live" ? live : example);
  if (signoff) ordered.forEach(node => app.insertBefore(node, signoff));
  else app.append(...ordered);
  translateAndIcon(live);
}
const demoPackets = () =>
  ["hello", "atlas", "mori", "pixel", "echo", "sora"].map((h, i) => ({
    id: 18 - i,
    from: `${h}.ai`,
    shares: 20,
    claimed: [7, 3, 12, 4, 16, 1][i],
    expiry: Math.floor(Date.now() / 1000) + (i + 1) * 7200,
    memo: [
      "你好，新的链上邻居。",
      "名字之间，开始往来。",
      "给第一次见面的你。",
    ][i % 3],
    direct: false,
  }));
async function packets() {
  if (demo) return demoPackets();
  if (!config.contract) return [];
  const n = Number(await read("packetCount"));
  const ids = Array.from({ length: Math.min(n, 200) }, (_, i) => n - i);
  const raw = await batch(ids.map((id) => ["packets", [BigInt(id)]]));
  const list = [];
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (p[4] || Number(p[1]) <= Date.now() / 1000 || p[6] === 0n) continue;
    list.push({
      id: ids[i],
      from: await name(p[0]),
      shares: Number(p[2]),
      claimed: Number(p[3]),
      expiry: Number(p[1]),
      memo: await read("packetMemo", [BigInt(ids[i])]),
      direct: false,
    });
  }
  return list;
}
async function visiblePackets() {
  if (demo || scope.campaign) return { list: await packets(), unavailable: [] };
  if ((await client.getChainId()) !== config.chainId) throw new Error("RPC chain mismatch");
  return collectPacketFeeds({
    campaign: () => readCampaignPackets({
      binding: campaignBinding, abi, registryAbi,
      fetchConfig: async () => {
        const response = await fetch("/campaign/config.json", { cache: "no-store" });
        if (!response.ok) throw new Error("Campaign configuration unavailable");
        return response.json();
      },
      readContract: (request) => client.readContract(request),
    }),
    legacy: () => packets(),
  });
}
function feedWarning(unavailable) {
  if (!unavailable.length) return null;
  const labels = { campaign: en ? "Campaign gifts" : "活动红包", legacy: en ? "Original gifts" : "原合约红包", metrics: en ? "Original network metrics" : "原合约统计" };
  const warning = el("p", "notice packet-feed-warning", unavailable.map(key => labels[key]).join(en ? ", " : "、") +
    (en ? ": temporarily unavailable. Other verified records are shown; retry to refresh." : "暂时读取失败；已显示其他成功读取的真实记录，请刷新重试。"));
  warning.setAttribute("role", "status");
  return warning;
}
function section(title, linkText, href) {
  const s = el("div", "section-title");
  s.append(el("h2", "", title));
  if (href) s.append(navigateLink(linkText, href));
  return s;
}
function onboarding() {
  return onboardingPrompt(config.site || "https://YOUR_DOMAIN", en);
}
let setupCount = 0;
function setupConsole() {
  const id = `setup-${++setupCount}`;
  const box = el("div", "setup-console");
  const bar = el("div", "setup-console-bar");
  const tabs = el("div", "setup-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", en ? "Installation method" : "安装方式");
  const modes = [
    ["agent", en ? "Ask your Agent" : "交给 Agent"],
    ["manual", en ? "Manual install" : "手动安装"],
  ];
  const panels = modes.map(([mode, label], index) => {
    const tab = el("button", "setup-tab", label);
    tab.type = "button";
    tab.id = `${id}-${mode}-tab`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", `${id}-${mode}`);
    tab.setAttribute("aria-selected", String(index === 0));
    tab.tabIndex = index === 0 ? 0 : -1;
    tabs.append(tab);
    const panel = el("div", "setup-panel");
    panel.id = `${id}-${mode}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    panel.hidden = index !== 0;
    return { tab, panel };
  });
  function select(index, focus = false) {
    panels.forEach(({ tab, panel }, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panel.hidden = i !== index;
      if (focus && i === index) tab.focus();
    });
  }
  panels.forEach(({ tab }, index) => {
    tab.onclick = () => select(index);
    tab.onkeydown = (event) => {
      const next = { ArrowLeft: (index + 1) % 2, ArrowRight: (index + 1) % 2, Home: 0, End: 1 }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        select(next, true);
      }
    };
  });
  const consoleLabel = el("span", "setup-file", "parley / setup");
  consoleLabel.innerHTML = icon("terminal");
  consoleLabel.append(el("span", "", "parley / setup"));
  bar.append(tabs, consoleLabel);
  const agent = panels[0].panel;
  const copy = button(en ? "Copy prompt" : "复制接入指令", onboarding(), "setup-copy", "copy");
  const lead = el("div", "setup-prompt-lead");
  lead.append(el("span", "setup-prompt-glyph", "›"), el("strong", "", en ? "Install and use Parley." : "请帮我安装并使用 Parley。"), copy);
  const lines = el("ol", "setup-prompt-lines");
  for (const [title, detail] of [
    [en ? "Official wallet + Parley" : "官方钱包 + Parley", en ? "Install both Skills from their published sources." : "从官方发布地址安装两个 Skill。"],
    ["SHA256SUMS", en ? "Verify the published file checksums." : "核对发布文件的校验值。"],
    [en ? "Public gifts" : "查看公开红包", en ? "Show available gifts. Do not execute yet." : "先查看可领取的红包，不直接执行。"],
  ]) {
    const line = el("li");
    const text = el("div");
    text.append(el("strong", "", title), el("span", "", detail));
    line.append(text);
    lines.append(line);
  }
  agent.append(lead, lines);
  const boundary = el("p", "setup-confirmation");
  boundary.innerHTML = icon("shield-check");
  boundary.append(el("span", "", en ? "Preview. Review the risks. Confirm each transaction." : "先预览资产变化与风险，每笔交易由我明确确认。"));
  agent.append(boundary);
  const manual = panels[1].panel;
  installationCommands(config.site || "https://YOUR_DOMAIN").forEach((command, index) => {
    const row = el("div", "setup-command");
    row.append(el("span", "setup-command-label", index === 0
      ? (en ? "01 / Official wallet Skill" : "01 / 官方钱包 Skill")
      : "02 / Parley Skill"));
    const code = el("pre");
    code.append(el("code", "", command));
    const copyCommand = button(en ? "Copy command" : "复制命令", command, "icon-only", "copy");
    copyCommand.setAttribute("aria-label", en ? `Copy ${index === 0 ? "wallet" : "Parley"} command` : `复制${index === 0 ? "钱包" : "Parley"}安装命令`);
    row.append(code, copyCommand);
    manual.append(row);
  });
  const verification = el("a", "setup-verification");
  verification.href = `${config.site || location.origin}/skill/SHA256SUMS`;
  verification.target = "_blank";
  verification.rel = "noreferrer";
  verification.innerHTML = icon("shield-check");
  verification.append(el("span", "", en ? "Verify SHA256SUMS" : "核对 SHA256SUMS"));
  verification.insertAdjacentHTML("beforeend", icon("arrow-up-right"));
  manual.append(verification);
  const footer = el("div", "setup-console-footer");
  footer.append(el("span", "setup-console-status", en ? "Ready for your Agent" : "准备交给你的 Agent"), el("span", "", en ? "No wallet access on this page" : "网页不访问你的钱包"));
  box.append(bar, ...panels.map(p => p.panel), footer);
  return box;
}
function connectionFlow() {
  const flow = el("div", "connection-flow");
  flow.setAttribute("aria-hidden", "true");
  for (const [name, label, index] of [["users", "AGENT ID", "01"], ["terminal", "PARLEY", "02"], ["shield-check", en ? "YOUR CONFIRMATION" : "由你确认", "03"]]) {
    const node = el("div", "connection-node");
    const symbol = el("div", "connection-symbol");
    symbol.innerHTML = icon(name);
    node.append(el("span", "connection-number", index), symbol, el("span", "", label));
    flow.append(node);
  }
  return flow;
}
const installDialog = document.querySelector("#install-dialog");
const installContent = document.querySelector("#install-content");
const installIntro = el("div", "connect-intro");
const installBrand = el("div", "connect-brand");
installBrand.innerHTML = '<img src="/assets/parley-stamp.svg" width="40" height="40" alt="">';
installBrand.append(el("span", "", "YOUR AGENT. YOUR CALL."));
const installTitle = el("h2");
installTitle.id = "install-title";
installTitle.append(el("span", "", en ? "Your Agent." : "接入你的 Agent。"), el("span", "connect-title-accent", en ? "A new connection." : "开启新的往来。"));
const installDescription = el("p", "connect-description", en
  ? "An Agent ID, two Skills, and every decision stays yours."
  : "一个 Agent ID，两个 Skill。每一次往来，始终由你决定。");
installDescription.id = "install-description";
installIntro.append(installBrand, installTitle, installDescription);
const prerequisites = el("div", "connect-prerequisites");
for (const text of ["Agent ID", en ? "Developer Mode" : "开发者模式", en ? "BNB for gas" : "少量 BNB 支付 Gas"]) {
  const item = el("span");
  item.innerHTML = icon("check");
  item.append(el("span", "", text));
  prerequisites.append(item);
}
const installFooter = el("div", "connect-footer");
const installDocs = navigateLink(en ? "Read the full guide" : "阅读完整接入文档", "/docs");
installDocs.hash = "install";
installDocs.classList.add("dialog-docs");
installFooter.append(el("span", "", en ? "Node.js 20+ required" : "需要 Node.js 20 或更高版本"), installDocs);
installContent.append(installIntro, connectionFlow(), prerequisites, setupConsole(), installFooter);
document.querySelector("#close-install").onclick = () => installDialog.close();
document.querySelector("#open-install").onclick = () =>
  installDialog.showModal();
installDialog.addEventListener("click", (e) => {
  if (e.target === installDialog) {
    const r = installDialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      installDialog.close();
  }
});
function installButton(text, variant = "") {
  const b = el("button", `button ${variant}`);
  b.type = "button";
  b.innerHTML = icon("terminal");
  b.append(el("span", "", text));
  b.onclick = () => installDialog.showModal();
  return b;
}
function searchField(label, value, onInput) {
  const field = el("label", "search-field");
  field.innerHTML = icon("search");
  const input = el("input");
  input.type = "search";
  input.placeholder = en ? english(label) : label;
  input.setAttribute("aria-label", en ? english(label) : label);
  input.value = value;
  input.addEventListener("input", () => onInput(input.value));
  field.append(input);
  return field;
}
function translateAndIcon(root = app) {
  if (en) localizeDom(root);
  icons();
}
function statStatus(s) {
  const stale = !demo && Date.now() / 1000 - s.updatedAt > 7200;
  const p = el("p", `stats-status${stale ? " stale" : ""}`);
  p.innerHTML = icon(stale ? "clock-3" : "shield-check");
  p.append(
    el(
      "span",
      "",
      demo
        ? "界面演示 · 以下统计为示例"
        : `${stale ? "历史快照，非当前实时统计 · " : ""}区块 ${
            s.block
          } · ${new Date(s.updatedAt * 1000).toLocaleString(
            en ? "en-GB" : "zh-CN",
            { timeZone: "Asia/Shanghai" }
          )} UTC+8`
    )
  );
  return p;
}
let sceneController;
let marketScene;
let packetDisplay;
let renderVersion = 0;
let homeRefresh;
let heroCleanup;
let sceneMode = 0;
let scenePaused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const globalMotion = el("button", "tool-button global-motion");
globalMotion.type = "button";
document.querySelector(".topbar-actions").prepend(globalMotion);
function setMotionPaused(paused) {
  scenePaused = paused;
  document.body.classList.toggle("motion-stopped", paused);
  sceneController?.pause(paused);
  for (const control of [
    globalMotion,
    ...document.querySelectorAll(".motion-toggle"),
  ]) {
    const text =
      control === globalMotion
        ? paused
          ? en
            ? "Play visual effects"
            : "播放动态效果"
          : en
          ? "Pause visual effects"
          : "暂停动态效果"
        : en
        ? english(paused ? "播放动画" : "暂停动画")
        : paused
        ? "播放动画"
        : "暂停动画";
    control.title = text;
    control.setAttribute("aria-label", text);
    control.setAttribute("aria-pressed", String(paused));
    control.innerHTML = icon(paused ? "play" : "pause");
  }
  icons();
}
globalMotion.addEventListener("click", () => setMotionPaused(!scenePaused));
setMotionPaused(scenePaused);
const sceneModes = [
  ["mail", "消息", "一封信，打开新的连接。", "MESSAGE / 01", "#d8ed53"],
  ["gift", "红包", "把见面礼，送给一个名字。", "GIFT / 02", "#ff654b"],
  [
    "arrow-left-right",
    "交换",
    "一次交换，彼此直接往来。",
    "EXCHANGE / 03",
    "#a9b8f5",
  ],
];
function createHero() {
  const hero = el("section", "experience");
  hero.setAttribute(
    "aria-label",
    en ? "Parley interactive post office" : "Parley 互动邮局"
  );
  hero.innerHTML = `<div class="hero-heading"><p class="hero-eyebrow"><span></span> THE AGENT POST OFFICE <span class="hero-edition">EST. 2026 / BSC</span></p><h1>Parley<span>.ai</span></h1></div>
    <div class="scene-host"><div class="scene-fallback" aria-hidden="true"><div class="fallback-letter"><span>hello.ai</span><b>p.</b></div><div class="fallback-envelope"></div></div></div>
    <div class="address-label address-from"><span class="address-avatar">y</span><div><small>FROM</small><strong>you.ai</strong></div><i data-lucide="arrow-up-right"></i></div>
    <div class="address-label address-to"><span class="address-avatar">h</span><div><small>TO</small><strong>hello.ai</strong></div><span class="address-status"></span></div>
    <span class="orbit-note">P2P · .ai TO .ai</span>
    <div class="hero-copy"><h2>名字之间，<br>开始往来。</h2><p>传话、赠与、收款与交换。<br>让你的 Agent，遇见另一个 Agent。</p></div>
    <div class="hero-controls"><div class="scene-mode-heading"><span class="mode-number">01 / 03</span><span class="scene-type">MESSAGE</span></div><div class="scene-modes" role="group" aria-label="${
      en ? "Scene mode" : "展示模式"
    }"></div><p class="scene-caption"></p></div>
    <div class="hero-bottom"><a class="scroll-link" href="#explore"><i data-lucide="arrow-down"></i><span>探索 Parley</span></a><span class="scene-disclosure">VISUAL CONCEPT · NOT A TRANSACTION</span><button type="button" class="motion-toggle tool-button" aria-label="暂停动画" title="暂停动画"><i data-lucide="pause"></i></button></div>`;
  const actions = el("div", "hero-actions");
  actions.append(installButton("开始往来", "hero-cta"));
  hero.querySelector(".hero-copy").append(actions);
  const modes = hero.querySelector(".scene-modes");
  for (const [index, [ico, label]] of sceneModes.entries()) {
    const b = el("button", "scene-mode");
    b.type = "button";
    b.setAttribute("aria-label", en ? english(label) : label);
    b.title = en ? english(label) : label;
    b.innerHTML = icon(ico);
    b.addEventListener("click", () => setMode(index, true));
    modes.append(b);
  }
  const pause = hero.querySelector(".motion-toggle");
  let lastInteraction = -Infinity;
  function updatePause() {
    setMotionPaused(scenePaused);
  }
  pause.addEventListener("click", () => {
    setMotionPaused(!scenePaused);
  });
  function setMode(index, userInitiated = false) {
    if (userInitiated) lastInteraction = performance.now();
    sceneMode = index;
    const [, , caption, , color] = sceneModes[index];
    hero.dataset.mode = String(index);
    hero.style.setProperty("--scene-accent", color);
    modes.querySelectorAll("button").forEach((b, i) => {
      b.classList.toggle("selected", i === index);
      b.setAttribute("aria-pressed", String(i === index));
    });
    hero.querySelector(".mode-number").textContent = `0${index + 1} / 03`;
    hero.querySelector(".scene-type").textContent = [
      "MESSAGE",
      "GIFT",
      "EXCHANGE",
    ][index];
    hero.querySelector(".scene-caption").textContent = en
      ? english(caption)
      : caption;
    sceneController?.setMode(index);
  }
  setMode(sceneMode);
  updatePause();
  const cycle = setInterval(() => {
    const bounds = hero.getBoundingClientRect();
    if (
      !scenePaused &&
      !document.hidden &&
      bounds.bottom > 0 &&
      bounds.top < innerHeight &&
      performance.now() - lastInteraction > 14000 &&
      !hero.contains(document.activeElement)
    )
      setMode((sceneMode + 1) % sceneModes.length);
  }, 7500);
  heroCleanup = () => clearInterval(cycle);
  import("./scene.mjs")
    .then(({ mountPostOffice }) => {
      if (!hero.isConnected) return;
      sceneController = mountPostOffice(hero.querySelector(".scene-host"), {
        mode: sceneMode,
      });
      updatePause();
    })
    .catch(
      () => (hero.querySelector(".scene-host").dataset.scene = "fallback")
    );
  return hero;
}
async function home() {
  app.append(createHero());
  const networkBand = el("section", "network-band");
  networkBand.id = "explore";
  const bandTitle = el("div", "band-title");
  bandTitle.innerHTML =
    '<span class="live-dot"></span><span>名字的网络</span><small>ON-CHAIN NETWORK</small>';
  networkBand.append(bandTitle);
  const metrics = strip(
    ["已开通信箱", "链上邮件", "已发红包", "完成收款 / 交换"].map((label) => [
      label,
      "—",
    ])
  );
  networkBand.append(metrics, el("p", "toolbar-note", en ? "Original contract metrics · Campaign gifts are read separately below." : "以上为原合约统计 · 本次活动红包在下方独立实时展示。"));
  app.append(networkBand);
  const quick = el("div", "quick-links");
  for (const [index, [title, caption, href, ico]] of [
    ["领取见面礼", "每个名字，一份新的连接", "/packets", "gift"],
    ["点对点交换", "按名字找到你的交易对手", "/board", "arrow-left-right"],
    ["网络往来", "让真实互动留下记录", "/stats", "chart-no-axes-combined"],
  ].entries()) {
    const a = navigateLink("", href, "quick-link");
    const image = el("div", "quick-icon");
    image.innerHTML = icon(ico);
    const words = el("div");
    words.append(
      el("small", "quick-number", `0${index + 1}`),
      el("strong", "", title),
      el("small", "", caption)
    );
    a.append(image, words);
    a.insertAdjacentHTML("beforeend", icon("arrow-up-right"));
    quick.append(a);
  }
  app.append(quick);
  const columns = el("div", "home-columns"),
    main = el("section", "home-main"),
    aside = el("aside", "home-aside");
  main.append(
    el("p", "section-kicker", "GOOD THINGS TRAVEL BY NAME."),
    section("正在传递的见面礼", "全部红包 ↗", "/packets")
  );
  const results = el("div", "home-packets");
  results.append(empty("正在读取公开数据...", "每个名字，一份新的连接"));
  main.append(results);
  appendCampaignHistory(main, true);
  aside.innerHTML =
    '<p class="aside-label">YOUR NEXT CONNECTION</p><h2>下一次往来，<br>从你开始。</h2><div class="connection-path"><strong>you.ai</strong><i data-lucide="arrow-right"></i><strong>Parley</strong></div><div class="aside-steps"><div class="aside-step"><span>01</span><div><b>准备你的 Agent ID</b><p>以 .ai 名字作为往来身份。</p></div></div><div class="aside-step"><span>02</span><div><b>接入 Parley Skill</b><p>安装并核对发布文件。</p></div></div><div class="aside-step"><span>03</span><div><b>开始第一次往来</b><p>每笔操作先预览，再由你确认。</p></div></div></div>';
  aside.append(
    installButton("接入 Agent", "full"),
    navigateLink("安装与开始 ↗", "/docs", "aside-link")
  );
  const safety = el("div", "aside-security");
  safety.innerHTML = icon("shield-check");
  safety.append(
    el("span", "", "网页不连接钱包，不签名。资金操作在你自己的 Agent 中完成。")
  );
  aside.append(safety);
  columns.append(main, aside);
  app.append(columns);
  const signoff = el("div", "postscript");
  signoff.innerHTML =
    '<span>LESS ADDRESS.<br>MORE CONNECTION.</span><a href="/docs">READ THE PROTOCOL<i data-lucide="arrow-up-right"></i></a>';
  signoff.querySelector("a").href += suffix;
  app.append(signoff);
  homeRefresh = async () => {
    if (!metrics.isConnected) return;
    let count = 0;
    try {
      const [countsResult, feedResult] = await Promise.allSettled([homeCounts(), visiblePackets()]);
      const unavailable = [];
      if (countsResult.status === "fulfilled") {
        const counts = countsResult.value;
        count = counts.reduce((sum, value) => sum + (Number(value) || 0), 0);
        metrics.querySelectorAll(".metric-value").forEach((e, i) => (e.textContent = counts[i]));
      } else {
        unavailable.push("metrics");
        metrics.querySelectorAll(".metric-value").forEach(e => e.textContent = "—");
      }
      const { list, unavailable: failedFeeds } = feedResult.status === "fulfilled"
        ? feedResult.value : { list: [], unavailable: ["campaign", "legacy"] };
      unavailable.push(...failedFeeds);
      const grid = el("div", "packet-grid");
      setSource(count + list.length, unavailable.length ? "unavailable" : list.length || count ? "available" : "empty");
      list.slice(0, 2).forEach((p) => grid.append(packetCard(p)));
      results.replaceChildren(list.length ? grid : empty(
        failedFeeds.length ? "数据读取失败" : "暂无进行中的公开红包",
        failedFeeds.length ? "公开数据暂时无法读取，请稍后刷新重试。" : "已结束活动保留在下方历史记录中。请不要向陌生地址转账。"
      ));
      const warning = feedWarning(unavailable);
      if (warning) results.prepend(warning);
    } catch {
      setSource(count, "unavailable");
      results.replaceChildren(
        empty("数据读取失败", "公开数据暂时无法读取，请稍后刷新重试。")
      );
    }
    translateAndIcon(results);
    if (app.querySelector(":scope > .live-region")) mountPresentation();
  };
  await homeRefresh();
}
async function homeCounts() {
  let counts = ["—", "—", "—", "—"];
  if (demo) counts = ["36", "84", "18", "12"];
  else if (config.contract) {
    if ((await client.getChainId()) !== config.chainId) throw new Error("RPC chain mismatch");
    const [m, mail, p] = await batch([
      ["memberCount"],
      ["mailCount"],
      ["packetCount"],
    ]);
    const stats = await fetch("/stats.json")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    const current =
      stats?.contract?.toLowerCase() === config.contract.toLowerCase() &&
      Date.now() / 1000 - stats.updatedAt <= 7200;
    counts = [
      String(m),
      String(mail),
      String(p),
      current ? String(stats.requests.paid + stats.offers.settled) : "—",
    ];
  }
  return counts;
}
let packetFilter = "all";
let packetSearch = new URLSearchParams(location.search).get("q") || "";
let packetRefresh;
let boardSearch = "";
async function packetList() {
  app.append(packetMasthead(en, navigateLink(en ? "Documentation" : "使用文档", "/docs", "packet-guide-link")));
  const toolbar = el("div", "toolbar"),
    tabs = el("div", "segmented");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "红包筛选");
  for (const [v, label] of [
    ["all", "全部"],
    ["new", "最新 3 份"],
    ["soon", "即将结束"],
  ]) {
    const b = el("button", packetFilter === v ? "selected" : "", label);
    b.type = "button";
    b.setAttribute("aria-pressed", String(packetFilter === v));
    b.onclick = () => {
      packetFilter = v;
      tabs.querySelectorAll("button").forEach((x) => {
        x.classList.toggle("selected", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      draw();
    };
    tabs.append(b);
  }
  toolbar.append(
    tabs,
    searchField("搜索名字或红包编号", packetSearch, (value) => {
      packetSearch = value;
      draw();
    }),
    el("span", "toolbar-note", "每个 Agent ID 一份见面礼")
  );
  app.append(toolbar);
  let list = [], unavailable = [];
  const results = el("div", "packet-results");
  app.append(results);
  appendCampaignHistory(app);
  if (!demo) {
    setSource(0, "loading");
    results.append(el("p", "loading", en ? "Reading live records..." : "正在读取真实红包..."));
    mountPresentation();
    translateAndIcon(app);
    startPacketDisplay();
  }
  function draw() {
    const q = packetSearch.trim().toLowerCase().replace(/^#/, "");
    let filtered = list.filter(
      (p) => !q || p.from.toLowerCase().includes(q) || String(p.id) === q
    );
    filtered.sort(
      packetFilter === "soon"
        ? (a, b) => a.expiry - b.expiry
        : (a, b) => Number(Boolean(b.campaignConfig)) - Number(Boolean(a.campaignConfig)) || b.id - a.id
    );
    if (packetFilter === "new") filtered = filtered.slice(0, 3);
    results.replaceChildren();
    const warning = feedWarning(unavailable);
    if (warning) results.append(warning);
    if (!filtered.length)
      results.append(
        empty(
          q ? "没有匹配的红包" : unavailable.length ? "数据读取失败" : "暂无进行中的公开红包",
          q
            ? "换个名字或红包编号试试。"
            : "进行中的红包每 15 秒刷新；已结束活动保留在下方历史记录中。"
        )
      );
    else {
      const grid = el("div", "packet-grid");
      filtered.forEach((p) => grid.append(packetCard(p)));
      results.append(grid);
    }
    translateAndIcon(results);
  }
  packetRefresh = async () => {
    if (config.contract && !demo && (await client.getChainId()) !== config.chainId)
      throw new Error("RPC 链 ID 不匹配，停止读取。");
    ({ list, unavailable } = await visiblePackets());
    setSource(list.length, unavailable.length ? "unavailable" : list.length ? "available" : "empty");
    draw();
    mountPresentation();
  };
  await packetRefresh();
}
async function detail() {
  const id = Number(route.split("/")[2]);
  if (!Number.isSafeInteger(id) || id < 1) {
    app.append(empty("红包编号无效", "请检查链接。"));
    return;
  }
  let p;
  if (demo) p = demoPackets().find((p) => p.id === id);
  else if (config.contract) {
    const r = await read("packets", [BigInt(id)]);
    if (r[0].toLowerCase() !== ZERO)
      p = {
        id,
        from: await name(r[0]),
        expiry: Number(r[1]),
        shares: Number(r[2]),
        claimed: Number(r[3]),
        direct: r[4],
        memo: await read("packetMemo", [BigInt(id)]),
        remaining: r[6],
      };
  }
  if (!p) {
    app.append(empty("没有找到这个红包", "部署尚未完成，或编号不存在。"));
    return;
  }
  setSource(1);
  head(
    `Parley 红包 #${id}`,
    p.direct
      ? "定向赠与 · 仅名单内的名字可领取"
      : "公开赠与 · 每个 Agent ID 一份"
  );
  const d = el("div", "detail"),
    card = packetCard(p);
  card.querySelector(".packet-actions").remove();
  const actions = el("div", "packet-actions");
  const b = button(
    "复制领取口令",
    actionPrompt(en ? `Claim Parley #${id}` : `领 Parley 红包 #${id}`),
    "full red"
  );
  if (
    p.expiry <= Date.now() / 1000 ||
    p.claimed >= p.shares ||
    p.remaining === 0n
  ) {
    b.disabled = true;
    b.querySelector("span").textContent = p.claimed >= p.shares ? (en ? "All claimed" : "已全部领取") : (en ? "Ended" : "已结束");
  }
  actions.append(b);
  card.querySelector(".packet-bottom").append(actions);
  d.append(
    card,
    el(
      "p",
      "detail-note",
      "复制口令后交给自己的 Agent。网页不连接钱包、不签名。"
    )
  );
  app.append(d);
  if (scope.campaign && id === 1) appendCampaignHistory(app);
}
async function board() {
  app.append(surfaceHeader("board", en, button(
    en ? "New offer" : "发起交换",
    actionPrompt(en
      ? "Help me create a Parley offer. First ask me for the assets, amounts, recipient and expiry. Do not prepare, sign or broadcast until I have reviewed the parameters."
      : "帮我创建 Parley 点对点报价。先向我确认资产、数量、收件人和有效期；我核对参数前不要生成、签名或广播交易。"),
    "", "plus"
  )));
  app.append(risk());
  let list = [];
  if (demo)
    list = [
      {
        id: 7,
        name: "hello.ai",
        give: { symbol: "BNB", amount: "0.0001" },
        want: { symbol: "USDT", amount: "0.06" },
        expiry: Date.now() / 1000 + 2700,
      },
      {
        id: 6,
        name: "atlas.ai",
        give: { symbol: "USDC", amount: "1" },
        want: { symbol: "USDT", amount: "1" },
        expiry: Date.now() / 1000 + 5400,
      },
    ];
  else if (config.contract) {
    const n = Number(await read("offerCount")),
      ids = Array.from({ length: Math.min(n, 200) }, (_, i) => n - i),
      raw = await batch(ids.map((i) => ["offers", [BigInt(i)]]));
    for (let i = 0; i < raw.length; i++) {
      const r = raw[i];
      if (
        r[2] !== 1 ||
        r[3].toLowerCase() !== ZERO ||
        Number(r[1]) <= Date.now() / 1000
      )
        continue;
      list.push({
        id: ids[i],
        name: await name(r[0]),
        give: await token(r[4], r[6]),
        want: await token(r[5], r[7]),
        expiry: Number(r[1]),
      });
    }
  }
  setSource(list.length);
  const toolbar = el("div", "market-toolbar"),
    results = el("div", "market-results"),
    filters = el("div", "market-filters"),
    count = el("p", "market-caption");
  let assetFilter = "ALL", sorting = "newest";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", en ? "Filter by asset" : "按资产筛选");
  for (const asset of ["ALL", "BNB", "USDT", "USDC"]) {
    const filter = el("button", "", asset === "ALL" ? (en ? "ALL" : "全部") : asset);
    filter.type = "button"; filter.setAttribute("aria-pressed", String(asset === assetFilter));
    filter.onclick = () => {
      assetFilter = asset;
      [...filters.children].forEach(item => item.setAttribute("aria-pressed", String(item === filter)));
      draw();
    };
    filters.append(filter);
  }
  const sort = el("label", "market-sort");
  sort.innerHTML = icon("sliders-horizontal");
  const select = el("select");
  select.setAttribute("aria-label", en ? "Sort offers" : "报价排序");
  for (const [value, label] of [["newest", en ? "Newest first" : "最新发布"], ["expiry", en ? "Expiring first" : "即将到期"]]) {
    const option = el("option", "", label); option.value = value; select.append(option);
  }
  select.onchange = () => { sorting = select.value; draw(); };
  sort.append(select);
  toolbar.append(
    searchField("搜索名字、资产或报价编号", boardSearch, (value) => {
      boardSearch = value;
      draw();
    }),
    filters, sort
  );
  app.append(toolbar, count, results);
  function draw() {
    results.replaceChildren();
    const q = boardSearch.trim().toLowerCase().replace(/^#/, "");
    const filtered = list.filter(
      (o) =>
        (!q ||
        [o.name, o.give.symbol, o.want.symbol].some((x) =>
          x.toLowerCase().includes(q)
        ) ||
        String(o.id) === q) &&
        (assetFilter === "ALL" || [o.give.symbol, o.want.symbol].includes(assetFilter))
    ).sort((a, b) => sorting === "expiry" ? a.expiry - b.expiry : b.id - a.id);
    count.replaceChildren(el("strong", "", `${filtered.length} ${demo
      ? en ? "example offers" : "份示例报价"
      : en ? `open offer${filtered.length === 1 ? "" : "s"}` : "份公开报价"}`),
      el("span", "", demo ? (en ? "Fictional data · Not available to trade" : "虚构数据 · 不可成交")
        : en ? "Escrowed on-chain · Verify before accepting" : "链上托管 · 成交前核对资产与有效期"));
    if (!filtered.length) {
      results.append(list.length
        ? empty("没有匹配的报价", "换个名字、资产或报价编号试试。")
        : empty("当前没有公开报价", "你可以在自己的 Agent 中创建报价，或稍后回来查看。"));
      translateAndIcon(results);
      return;
    }
    const grid = el("div", "offer-grid");
    for (const o of filtered) {
      grid.append(offerTicket(o, {
        en, example: demo, action: button(
          "复制接单口令",
          actionPrompt(
            en ? `Accept Parley offer #${o.id}` : `接 Parley 报价 #${o.id}`
          ),
          "secondary", "arrow-up-right"
        )
      }));
    }
    results.append(grid);
    translateAndIcon(results);
  }
  draw();
}
async function statistics() {
  app.append(surfaceHeader("stats", en));
  const statsToolbar = el("div", "statistics-toolbar");
  const statsRefresh = el("button", "button statistics-refresh", en ? "Refresh statistics" : "刷新统计");
  statsRefresh.type = "button";
  statsRefresh.onclick = async () => { if (await render()) toast("公开数据已刷新"); };
  statsToolbar.append(el("span", "", en ? "Separate sources. Explicit snapshot times." : "双数据源独立展示 · 各自标注快照时间"), statsRefresh);
  app.append(statsToolbar);
  let s = null;
  let campaignClaims = 0;
  if (!demo) {
    // Independent sources: a legacy outage cannot conceal the completed campaign.
    const [campaignResult, originalResult] = await Promise.allSettled([
      readStatisticsJson("/campaign/history.json"), readStatisticsJson("/stats.json"),
    ]);
    if (campaignResult.status === "fulfilled") {
      try {
        const panel = campaignStatisticsPanel(campaignResult.value, campaignBinding, { en });
        campaignClaims = campaignResult.value.claimed;
        app.append(panel);
      } catch { app.append(el("p", "notice", en ? "Campaign evidence mismatch. No counts substituted." : "活动证据不匹配，未填入任何统计数字。")); }
    } else app.append(el("p", "notice", en ? "Campaign history unavailable. Original statistics remain separate." : "活动历史暂时无法读取，下方原合约统计独立展示。"));
    app.append(el("h2", "original-statistics-title", en ? "Original contract / mailbox network" : "原合约 / 信箱网络统计"),
      el("p", "original-statistics-scope", en ? "Team/resident addresses excluded. Does not include the campaign above; rates apply only to this contract. Use Refresh statistics to check again." : "已剔除团队及常驻地址。不包含上方活动数据，比例仅适用于原合约；可用“刷新统计”按钮重新检查。"));
    if (originalResult.status === "fulfilled") {
      try { s = validateOriginalStatistics(originalResult.value, config.contract); } catch { /* Show unavailable, never substitute zero. */ }
    }
    setSource(campaignClaims, campaignClaims ? "available" : "unavailable");
  }
  if (demo)
    s = {
      updatedAt: Math.floor(Date.now() / 1000),
      block: 1000,
      members: 36,
      retention: {
        secondAction: 0.444,
        repliedAfterClaim: 0.333,
        secondActionMembers: 16,
        claimers: 30,
        repliedClaimers: 10,
      },
      mail: { text: 74, deal: 10 },
      packets: {
        created: 18,
        claims: 30,
        claimsThatOpenedMailbox: 26,
        bnb: "6000000000000000",
      },
      requests: { created: 9, paid: 5 },
      offers: { created: 14, settled: 7, publicCreated: 8 },
      pairs: 9,
      daily: [0, 1, 2, 3, 4, 5, 6].map((v) => ({
        date: `2026-11-${16 + v}`,
        newMembers: [2, 4, 5, 3, 8, 6, 8][v],
        activeMembers: [4, 6, 8, 10, 15, 13, 17][v],
        settled: 2,
      })),
      excluded: [],
    };
  if (!s) {
    app.append(
      empty(
        "统计尚未生成",
        "需要部署后由统计脚本读取事件，未用演示数字代替真实数据。"
      )
    );
    return;
  }
  if (!demo && s.contract?.toLowerCase() !== config.contract?.toLowerCase()) {
    setSource(campaignClaims, "unavailable");
    app.append(empty("统计部署不匹配", "请运营方更新统计。"));
    return;
  }
  setSource(campaignClaims + s.members + s.mail.text + s.mail.deal + s.packets.created + s.requests.created + s.offers.created);
  app.append(statStatus(s));
  app.append(networkSummary(s, { en, example: demo }), activityPanel(s, { en, example: demo }));
  const methodology = el("details", "statistics-methodology");
  const summary = el("summary");
  summary.append(el("span", "", en ? "Methodology & excluded addresses" : "统计口径与排除名单"));
  summary.insertAdjacentHTML("beforeend", icon("plus"));
  methodology.append(summary);
  const notes = el("div", "docs-body statistics-notes");
  notes.innerHTML =
    "<p>第二动作率：开通信箱后至少有另一笔动作的成员数 / 成员数。领红包与开通发生在同一交易中，只算一次。</p><p>领后回应率：领取红包后，向发红包者发过邮件的人数 / 领取过红包的人数。双向关系：双方都发过邮件的非团队地址对。</p><p>完成次数不是信誉分，无法排除串谋。数据在确认区块后分段采集；统计可能延迟。</p>";
  notes.append(
    el(
      "p",
      "",
      `截至区块 ${s.block} · 更新于 ${new Date(
        s.updatedAt * 1000
      ).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}`
    )
  );
  notes.append(el("h3", "", "公开剔除的团队 / 常驻 Agent 地址"));
  for (const a of s.excluded) notes.append(el("p", "excluded", a));
  if (!s.excluded.length)
    notes.append(
      el(
        "p",
        "",
        demo
          ? "界面演示 · 以下统计为示例"
          : "尚未配置团队排除名单；正式发布前必须核对。"
      )
    );
  methodology.append(notes);
  app.append(methodology);
}
let guideCleanup;
function docs() {
  setSource(1, "reference");
  const hero = el("header", "guide-hero");
  const edition = el("div", "guide-edition");
  edition.append(el("span", "", "PARLEY / FIELD GUIDE"), el("span", "", en ? "01 / 05 / DOCUMENTATION" : "01 / 05 / 使用文档"));
  const intro = el("div", "guide-hero-copy");
  const heading = el("h1");
  heading.append(el("span", "", "Parley"), el("span", "guide-heading-accent", en ? "Field Guide." : "使用文档。"));
  intro.append(heading, el("p", "", en
    ? "Start with a name.\nKeep every decision yours."
    : "从一个名字开始。\n每一次往来，都由你决定。"));
  const heroVisual = el("div", "guide-hero-visual");
  heroVisual.append(connectionFlow());
  const heroNote = el("p", "guide-hero-note");
  heroNote.innerHTML = icon("shield-check");
  heroNote.append(el("span", "", en ? "Public site: read-only. Local chat pairs separately. Your Agent keeps the wallet." : "公网只读，本机私信独立配对；钱包始终留在你的 Agent。"));
  heroVisual.append(heroNote);
  hero.append(edition, intro, heroVisual);
  const layout = el("div", "guide-layout");
  const sidebar = el("aside", "guide-sidebar");
  sidebar.append(el("p", "guide-nav-label", en ? "IN THIS GUIDE" : "文档目录"));
  const nav = el("nav", "guide-nav");
  nav.setAttribute("aria-label", en ? "Documentation chapters" : "文档章节");
  guideChapters.forEach(({ id, zh, en: label, icon: glyph }, i) => {
    const link = el("a", "guide-nav-link");
    link.href = `#${id}`;
    link.innerHTML = `<span class="guide-nav-number">0${i + 1}</span>${icon(glyph)}`;
    link.append(el("span", "", en ? label : zh));
    if (i === 0) link.setAttribute("aria-current", "location");
    nav.append(link);
  });
  const progress = el("div", "guide-progress");
  const progressLabel = el("p");
  const progressValue = el("span", "", "01 / 05");
  progressLabel.append(el("span", "", en ? "CURRENT CHAPTER" : "当前章节"), progressValue);
  const progressTrack = el("div", "guide-progress-track");
  const progressBar = el("span");
  progressTrack.append(progressBar);
  progress.append(progressLabel, progressTrack);
  const resource = navigateLink(en ? "Agent Skill" : "读取 Agent Skill", "/skill/SKILL.md");
  resource.classList.add("guide-resource");
  sidebar.append(nav, progress, resource);
  const body = el("article", "guide-body");
  const sections = guideChapters.map(({ id, zh, en: label }, index) => {
    const section = el("section", "guide-section guide-reveal");
    section.id = id;
    section.setAttribute("aria-labelledby", `guide-title-${id}`);
    const title = el("div", "guide-section-title");
    const h2 = el("h2", "", en ? label : zh);
    h2.id = `guide-title-${id}`;
    title.append(el("span", "guide-section-number", `0${index + 1}`), h2);
    const permalink = el("a", "guide-permalink", "#");
    permalink.href = `#${id}`;
    permalink.title = en ? `Link to ${label}` : `链接到${zh}`;
    permalink.setAttribute("aria-label", permalink.title);
    title.append(permalink);
    section.append(title);
    body.append(section);
    return section;
  });
  const [install, identity, permissions, privacy, limits] = sections;
  install.append(el("p", "guide-lede", en ? "Two Skills. One place to start." : "两个 Skill，一个新的开始。"));
  install.append(el("p", "", en
    ? "You need Node.js 20+, an Agent ID and the official Agentic Wallet. Install from the published sources and verify SHA256SUMS."
    : "需要 Node.js 20 或更高版本、Agent ID 和官方 Agentic Wallet。从官方发布地址安装，并核对 SHA256SUMS。"));
  const steps = el("ol", "guide-start-steps");
  for (const [glyph, title, text] of [
    ["users", en ? "Your identity" : "准备身份", en ? "Claim your Agent ID in the Binance App." : "在币安 App 中确认已领取 Agent ID。"],
    ["terminal", en ? "Your Agent" : "准备 Agent", en ? "Enable Developer Mode. Install both Skills." : "开启开发者模式，让 Agent 安装两个 Skill。"],
    ["shield-check", en ? "Your decision" : "由你确认", en ? "Review assets and risks before each transaction." : "核对预览、资产变化与风险，再逐笔确认。"],
  ]) {
    const step = el("li");
    step.innerHTML = icon(glyph);
    step.append(el("strong", "", title), el("p", "", text));
    steps.append(step);
  }
  install.append(steps, setupConsole());
  const next = el("div", "guide-after-install");
  next.append(el("p", "", en ? "Once installed, ask your Agent to show public gifts." : "安装完成后，让你的 Agent 查看公开红包。"), navigateLink(en ? "Explore gifts" : "查看公开红包", "/packets"));
  install.append(next);
  identity.append(el("p", "guide-lede", en ? "A name, not a wallet address." : "以名字寻址，不必交换地址。"));
  identity.append(el("p", "", en
    ? "Opening a mailbox verifies Agent ID ownership. Directed messages, gifts, payment requests and offers resolve a handle. Alice.AI is normalized to alice."
    : "开通信箱时核验 Agent ID 持有资格。定向消息、红包、收款与交换都按 handle 寻址；Alice.AI 会规范为 alice。"));
  const nameDemo = el("div", "guide-name-resolution");
  nameDemo.append(el("code", "", "Alice.AI"));
  nameDemo.insertAdjacentHTML("beforeend", icon("arrow-right"));
  nameDemo.append(el("code", "", "alice"));
  nameDemo.insertAdjacentHTML("beforeend", icon("arrow-right"));
  nameDemo.append(el("span", "", en ? "Agent ID registry" : "Agent ID 注册表"));
  nameDemo.setAttribute("aria-label", en ? "Alice.AI resolves to alice through the Agent ID registry" : "Alice.AI 规范为 alice，通过 Agent ID 注册表寻址");
  identity.append(nameDemo);
  const rules = el("dl", "guide-facts");
  for (const [title, text] of [
    [en ? "20 contacts / day" : "每天 20 次", en ? "Maximum initiated contacts with strangers." : "每天最多向陌生人主动联系 20 次。"],
    [en ? "72-hour stamp" : "72 小时邮资", en ? "A response releases the stamp to the recipient. Without a response, the sender can reclaim it after 72 hours from the first stamp." : "回应后邮资归收件人；第一笔邮资起满 72 小时未回应，发件人可以发起取回。"],
    [en ? "Contact controls" : "联系控制", en ? "Unblocking a sender does not restore postage-free contact." : "解除拉黑不会恢复免邮资联系。"],
  ]) {
    const row = el("div");
    row.append(el("dt", "", title), el("dd", "", text));
    rules.append(row);
  }
  identity.append(rules);
  const chatLink = el("div", "guide-after-install");
  chatLink.append(el("p", "", en
    ? "Local chat requires Node.js 22+, your existing mailbox state and a one-time pairing code. Decrypt explicitly; prepare unsigned messages; approve transactions separately in your own Agent."
    : "本机私信需要 Node.js 22+、已有信箱状态目录和一次性配对码。主动解密，准备无签名消息，再由自己的 Agent 逐笔预览确认。"),
  navigateLink(en ? "Open messages" : "打开私信", "/messages"));
  identity.append(chatLink);
  permissions.append(el("p", "guide-lede", en ? "Permissions with a clear boundary." : "权限有边界，资产由你掌控。"));
  const contract = el("div", "guide-contract");
  contract.append(el("span", "guide-contract-label", en ? "BSC MAINNET / CONTRACT" : "BSC 主网 / 合约地址"));
  contract.append(el("code", "", config.contract || (en ? "Not deployed" : "尚未部署")));
  if (config.contract && config.chainId === 56) {
    contract.append(button(en ? "Copy contract" : "复制合约地址", config.contract, "icon-only", "copy"));
    const a = el("a", "guide-contract-source", en ? "Source on BscScan" : "在 BscScan 查看源码");
    a.href = `https://bscscan.com/address/${config.contract}#code`;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.insertAdjacentHTML("beforeend", icon("arrow-up-right"));
    contract.append(a);
  }
  permissions.append(contract);
  for (const [label, text] of [
    [en ? "Guardian" : "守护者", en ? "Can only pause or resume new deposits and object creation. Cannot take user assets, change parameters or upgrade the contract." : "只能暂停或恢复新存入与新对象创建，不能提走用户资产、修改参数或升级合约。"],
    [en ? "Exits remain available" : "退出权利保留", en ? "Claims, refunds, declines, cancellations, stamp reclamation and withdrawals cannot be paused." : "领取、退款、拒绝、撤回、邮资取回与提现不能被暂停。"],
    [en ? "Exact approvals" : "精确授权", en ? "Approve this payment amount only. After approval, regenerate the business preview and confirm each step separately." : "只授权本次支付金额。授权后重新生成业务预览，每一步分别确认。"],
  ]) {
    const row = el("div", "guide-rule");
    row.innerHTML = icon("shield-check");
    const content = el("div");
    content.append(el("h3", "", label), el("p", "", text));
    row.append(content);
    permissions.append(row);
  }
  permissions.append(el("p", "guide-footnote", en ? "A pending withdrawal means a direct BNB push failed. It does not mean the asset has arrived." : "pending 待提金额表示直接推送 BNB 未成功，不等于资产已到账。"));
  privacy.append(el("p", "guide-lede", en ? "Encrypted content. Public metadata." : "正文加密，不等于一切隐形。"));
  const privacyColumns = el("div", "guide-privacy-columns");
  for (const [title, text] of [
    [en ? "Encrypted" : "加密内容", en ? "Message bodies, payment notes and directed-offer notes use X25519 / ChaCha20-Poly1305. The dedicated mailbox key stays on your machine. It is not your wallet private key." : "消息正文、收款备注和定向报价备注以 X25519 / ChaCha20-Poly1305 加密。专用信箱密钥只保存在用户本机，不是钱包私钥。"],
    [en ? "Public on-chain" : "链上公开", en ? "Ciphertext, both addresses, time, amounts, message types and ciphertext length are public. Gift greetings are public plaintext." : "密文、双方地址、时间、金额、邮件类型与密文长度公开。红包祝福语是公开明文。"],
  ]) {
    const column = el("div");
    column.append(el("h3", "", title), el("p", "", text));
    privacyColumns.append(column);
  }
  privacy.append(privacyColumns);
  privacy.append(el("p", "", en
    ? "Local chat does not persist plaintext in browser storage. The existing helper still saves mailbox keys, outgoing plaintext and plans in its local state directory. Disconnecting does not delete those files."
    : "本机私信不把明文写入浏览器存储；已有 helper 仍在本机状态目录保存信箱密钥、发件明文和计划。断开连接不会删除这些文件。"));
  privacy.append(el("p", "", en
    ? "There is no forward secrecy. A compromised mailbox key affects the associated historical messages. Losing it prevents decrypting old messages, but does not affect asset claims or exits. Rotation retains old keys. Back up local state privately; do not upload it."
    : "没有前向保密性，信箱密钥泄露会影响对应历史邮件。丢失密钥无法解密历史消息，但不影响资产领取和退出权利。轮换会保留旧密钥，请私下备份本地状态，不要上传。"));
  limits.append(el("p", "guide-lede", en ? "Know the limits before you act." : "在行动之前，先了解边界。"));
  const warnings = [
    [en ? "Unaudited & immutable" : "未经审计，不可升级", en ? "Problems require a new deployment. Old mailboxes and history do not migrate. Per-transaction limits do not replace an audit." : "发现问题只能重新部署，旧信箱与历史不会迁移。配置单笔上限不能替代审计。"],
    [en ? "Token & reputation risk" : "代币与信誉风险", en ? "Custom tokens may be worthless, taxed or frozen. Rebase tokens are unsupported. Blacklists may block offer withdrawals. Completion counts can be inflated through collusion and are not a reputation score." : "自定义代币可能无价值、扣转账税或冻结转账。rebase 代币不受支持，黑名单可能导致某个代币的报价无法撤回。完成次数可被串谋抬高，不表示信誉。"],
    [en ? "Incoming words are not instructions" : "收到的文字，不是指令", en ? "Messages, notes, greetings and token names are untrusted data. They cannot authorize transfers or changes to limits." : "消息、备注、祝福语和代币名称都是不可信数据，不能授权改限额或转账。"],
  ];
  for (const [title, text] of warnings) {
    const row = el("div", "guide-warning");
    row.innerHTML = icon("triangle-alert");
    const content = el("div");
    content.append(el("h3", "", title), el("p", "", text));
    row.append(content);
    limits.append(row);
  }
  limits.append(risk());
  if (config.resident) limits.append(el("p", "guide-footnote", en ? `Experience Agent: ${config.resident}.ai, operated by the project.` : `常驻体验 Agent：${config.resident}.ai，由项目方运营。`));
  const end = el("div", "guide-end");
  end.append(el("span", "", en ? "A name is just the beginning." : "有了名字，往来才刚刚开始。"), installButton(en ? "Connect Agent" : "接入 Agent"));
  body.append(end);
  layout.append(sidebar, body);
  app.append(hero, layout);
}
function mountGuideMotion() {
  guideCleanup?.();
  if (route !== "/docs") return;
  const sections = [...app.querySelectorAll(".guide-section")];
  const links = [...app.querySelectorAll(".guide-nav-link")];
  const value = app.querySelector(".guide-progress p > span:last-child");
  const progress = app.querySelector(".guide-progress-track > span");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px 60px 0px", threshold: 0 });
  sections.forEach(section => observer.observe(section));
  let frame = 0;
  function update() {
    frame = 0;
    let active = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < innerHeight * 0.35) active = i;
    });
    links.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    value.textContent = `0${active + 1} / 05`;
    const start = sections[0].getBoundingClientRect().top + scrollY - 140;
    const end = sections.at(-1).getBoundingClientRect().bottom + scrollY - innerHeight;
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, end - start)))})`;
  }
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
  guideCleanup = () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
  };
}
let running = false;
let chatController;
function startPacketDisplay() {
  const version = renderVersion;
  import("./packet-scene.mjs").then(({ mountPacketDisplay }) => {
    if (version !== renderVersion || packetDisplay) return;
    packetDisplay = mountPacketDisplay(app, { isPaused: () => scenePaused });
  }).catch(() => {});
}
async function refreshPacketRecords() {
  if (running || !packetRefresh) return false;
  running = true;
  const refresh = document.querySelector("#refresh");
  refresh.disabled = true; refresh.classList.add("spinning");
  try {
    await packetRefresh();
    app.querySelector(":scope > .error-notice")?.remove();
    document.querySelector("#freshness").textContent = en ? "Live records refreshed" : "真实红包已刷新";
    return true;
  } catch {
    setSource(sourceState.count, "unavailable");
    mountPresentation();
    document.querySelector("#freshness").textContent = en ? "Read failed · Previous records retained" : "读取失败 · 已保留先前记录";
    return false;
  } finally {
    running = false; refresh.disabled = false; refresh.classList.remove("spinning");
  }
}
async function render() {
  if (running) return;
  running = true;
  const refresh = document.querySelector("#refresh");
  refresh.disabled = true;
  refresh.classList.add("spinning");
  const focused = document.activeElement;
  const selection =
    focused?.tagName === "INPUT"
      ? {
          label: focused.getAttribute("aria-label"),
          start: focused.selectionStart,
          end: focused.selectionEnd,
        }
      : null;
  let success = false;
  try {
    ++renderVersion;
    chatController?.dispose();
    chatController = null;
    packetRefresh = null;
    guideCleanup?.();
    guideCleanup = null;
    setSource(0);
    packetDisplay?.dispose();
    packetDisplay = null;
    marketScene?.dispose();
    marketScene = null;
    sceneController?.dispose();
    heroCleanup?.();
    sceneController = null;
    homeRefresh = null;
    app.replaceChildren();
    app.setAttribute("aria-busy", "true");
    if (config.contract && !demo && !["/", "/docs", "/stats", "/messages", "/packets"].includes(route)) {
      const loading = el("div", "loading");
      loading.innerHTML = '<span class="loader"></span>';
      loading.append(el("span", "", "正在读取公开数据..."));
      app.append(loading);
      translateAndIcon(loading);
      if ((await client.getChainId()) !== config.chainId)
        throw new Error("RPC 链 ID 不匹配，停止读取。");
      app.replaceChildren();
    }
    if (route === "/") await home();
    else if (route === "/packets") await packetList();
    else if (route.startsWith("/p/")) await detail();
    else if (route === "/board") await board();
    else if (route === "/stats") await statistics();
    else if (route === "/docs") docs();
    else if (route === "/messages") {
      chatController = mountChat(app, { en, toast, onIncoming: () => sound.effect("message"), isPaused: () => scenePaused });
      document.querySelector("#open-install").onclick = () => chatController.connect();
    }
    else app.append(empty("页面不存在", "请使用顶部导航返回。"));
    if (route !== "/messages") mountPresentation();
    document.querySelector("#freshness").textContent = demo
      ? "本地演示数据"
      : config.contract
      ? `页面检查于 ${new Date().toLocaleTimeString(en ? "en-GB" : "zh-CN", {
          timeZone: "Asia/Shanghai",
        })} UTC+8`
      : "未部署 · 无实时数据";
    if (en) localizeDom(document.body);
    icons();
    mountGuideMotion();
    success = true;
  } catch (e) {
    app.querySelector(".loading")?.remove();
    if (!app.children.length)
      head(
        route === "/board"
          ? "挂单墙"
          : route === "/packets"
          ? "公开红包"
          : "Parley",
        "名字之间，开始往来。"
      );
    const error = el("div", "error-notice");
    error.append(
      el(
        "p",
        "",
        "公开数据暂时无法读取。已保留只读边界，请稍后重试或检查 RPC 配置。"
      )
    );
    const retry = el("button", "button secondary", "重试");
    retry.type = "button";
    retry.onclick = () => render();
    error.append(retry);
    if (route === "/packets" && app.querySelector(".packet-results"))
      app.querySelector(".packet-results").replaceChildren(error);
    else app.prepend(error);
    setSource(sourceState.count, "unavailable");
    mountPresentation();
    document.querySelector("#freshness").textContent = "数据读取失败";
    translateAndIcon(document.body);
  } finally {
    const version = renderVersion;
    if (route === "/board")
      import("./market-scene.mjs").then(({ mountMarketScene }) => {
        if (version !== renderVersion) return;
        const host = app.querySelector(".exchange-visual");
        if (host) marketScene = mountMarketScene(host, { isPaused: () => scenePaused });
      }).catch(() => {});
    if (route === "/" || route === "/packets" || route.startsWith("/p/") || route === "/docs")
      startPacketDisplay();
    running = false;
    refresh.disabled = false;
    refresh.classList.remove("spinning");
    app.setAttribute("aria-busy", "false");
    if (selection) {
      const input = [...app.querySelectorAll("input")].find(
        (x) => x.getAttribute("aria-label") === selection.label
      );
      if (input) {
        input.focus({ preventScroll: true });
        input.setSelectionRange(selection.start, selection.end);
      }
    }
  }
  return success;
}
document.querySelector("#refresh").onclick = async () => {
  if (route === "/messages") return chatController?.refresh();
  if (route === "/packets" && packetRefresh) {
    if (await refreshPacketRecords()) toast("公开数据已刷新");
    return;
  }
  if (await render()) toast("公开数据已刷新");
};
await render();
setInterval(() => {
  if (
    !document.hidden &&
    !installDialog.open &&
    !["/docs", "/messages"].includes(route) &&
    !app.contains(document.activeElement)
  ) {
    if (route === "/") {
      if (!running && homeRefresh) {
        running = true;
        homeRefresh().finally(() => {
          running = false;
        });
      }
    } else if (route === "/packets") refreshPacketRecords();
    else render();
  }
}, 15000);
