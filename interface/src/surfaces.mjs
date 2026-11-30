const node = (tag, cls = "", text) => {
  const element = document.createElement(tag);
  element.className = cls;
  if (text !== undefined) element.textContent = text;
  return element;
};
const glyph = name => {
  const element = node("i");
  element.dataset.lucide = name;
  return element;
};
const svgNode = (tag, attributes = {}) => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
};

export function seriesGeometry(days, key, { width = 900, height = 240, max } = {}) {
  const ceiling = max ?? Math.max(1, ...days.map(day => day.activeMembers), ...days.map(day => day.newMembers));
  const points = days.map((day, index) => ({
    x: days.length === 1 ? width / 2 : index / Math.max(1, days.length - 1) * width,
    y: height - Math.min(ceiling, Math.max(0, day[key])) / ceiling * (height - 24),
  }));
  return {
    points,
    path: points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" "),
    max: ceiling,
  };
}

export function tokenMark(symbol) {
  const mark = node("span", `asset-mark asset-${symbol.toLowerCase().replace(/[^a-z]/g, "")}`);
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = ({ BNB: "B", USDT: "₮", USDC: "$" })[symbol] || symbol.slice(0, 1);
  return mark;
}

export function surfaceHeader(kind, en = false, action) {
  const market = kind === "board";
  const header = node("header", `surface-masthead ${market ? "market-masthead" : "network-masthead"}`);
  const inner = node("div", "surface-masthead-inner");
  const copy = node("div", "surface-title");
  const eyebrow = node("p", "surface-eyebrow", market ? "PARLEY / EXCHANGE" : "PARLEY / OBSERVATORY");
  eyebrow.prepend(node("span", "signal-dot"));
  copy.append(eyebrow, node("h1", "", market ? (en ? "Offer board." : "挂单市场。") : (en ? "Network activity." : "往来，有迹可循。")),
    node("p", "surface-subtitle", market
      ? en ? "Your assets. Their offer. A connection in between." : "你有所予，对方有所求。让交换恰好合拍。"
      : en ? "Names become connections. Connections leave a trace." : "从一个名字，到一段真实的连接。"));
  const bottom = node("div", "surface-head-bottom");
  const caption = node("span", "surface-mode");
  caption.append(glyph("shield-check"), node("span", "", en ? "BSC 56 / READ ONLY" : "BSC 56 / 只读浏览"));
  bottom.append(caption);
  if (action) bottom.append(action);
  copy.append(bottom);
  const visual = node("div", `surface-visual ${market ? "exchange-visual" : "network-visual"}`);
  visual.setAttribute("aria-hidden", "true");
  if (market) {
    const tracks = node("div", "exchange-tracks");
    for (let index = 0; index < 3; index++) tracks.append(node("span", "exchange-track"));
    visual.append(tracks);
    for (const [symbol, index] of [["BNB", "01"], ["USDT", "02"], ["USDC", "03"]]) {
      const coin = node("div", `exchange-coin coin-${symbol.toLowerCase()}`);
      coin.append(node("small", "", index), tokenMark(symbol), node("strong", "", symbol));
      visual.append(coin);
    }
    const seal = node("div", "exchange-seal"); seal.append(glyph("arrow-left-right"));
    visual.append(seal, node("span", "visual-caption", "PEER / TO / PEER"));
  } else {
    const lines = svgNode("svg", { viewBox: "0 0 520 220", class: "network-paths" });
    for (const d of ["M20 180 C160 180 160 55 275 55 S390 145 500 35", "M20 70 C150 70 170 170 290 170 S410 85 500 135", "M20 125 H500"]) {
      lines.append(svgNode("path", { d, class: "network-wire" }), svgNode("path", { d, class: "network-pulse" }));
    }
    visual.append(lines);
    for (let index = 0; index < 5; index++) visual.append(node("span", `network-point network-point-${index}`));
    const stamp = node("img", "network-stamp"); stamp.src = "/assets/parley-stamp.svg"; stamp.alt = ""; stamp.width = 78; stamp.height = 78;
    visual.append(stamp, node("span", "visual-caption", "NAMES / CONNECT / REPEAT"));
  }
  inner.append(copy, visual); header.append(inner);
  return header;
}

export function packetMasthead(en = false, action) {
  const header = node("header", "surface-masthead packet-masthead");
  const inner = node("div", "packet-masthead-inner");
  const copy = node("div", "surface-title packet-masthead-copy");
  const eyebrow = node("p", "surface-eyebrow", "PARLEY / RED PACKETS");
  eyebrow.prepend(node("span", "signal-dot"));
  copy.append(eyebrow, node("h1", "", en ? "Public red packets." : "公开红包。"),
    node("p", "packet-masthead-category", "A LITTLE HELLO, BY NAME."),
    node("p", "surface-subtitle", en
      ? "A gift between names. A new connection begins."
      : "一份见面礼，一次新的往来。"));
  const bottom = node("div", "surface-head-bottom");
  const caption = node("span", "surface-mode");
  caption.append(glyph("gift"), node("span", "", en ? "ONE GIFT / EACH AGENT ID" : "每个 Agent ID，一份见面礼"));
  bottom.append(caption);
  if (action) { action.append(glyph("arrow-up-right")); bottom.append(action); }
  copy.append(bottom);
  const visual = node("div", "packet-hero-scene");
  visual.setAttribute("aria-hidden", "true");
  const tracks = node("div", "packet-hero-tracks");
  for (let i = 0; i < 3; i++) tracks.append(node("span", "packet-hero-track"));
  const fallback = node("div", "packet-hero-fallback");
  for (let i = 0; i < 3; i++) {
    const gift = node("div", `packet-hero-paper paper-${i}`, "parley.");
    gift.append(node("span", "", "p"));
    fallback.append(gift);
  }
  visual.append(tracks, fallback, node("span", "packet-hero-postmark", "BY NAME. WITH CARE."));
  inner.append(copy, visual);
  header.append(inner);
  return header;
}

export function offerTicket(offer, { en = false, example = false, action } = {}) {
  const ticket = node("article", `offer-ticket${example ? " example-ticket" : ""}`);
  ticket.dataset.source = example ? "example" : "live";
  const person = node("div", "offer-person");
  const avatar = node("span", "offer-avatar", offer.name.slice(0, 1).toUpperCase());
  const personCopy = node("div");
  personCopy.append(node("strong", "", offer.name), node("small", "", example ? "FICTIONAL / EXAMPLE" : `OFFER / ${String(offer.id).padStart(3, "0")}`));
  person.append(avatar, personCopy);
  const state = node("span", "offer-state", example ? (en ? "Example" : "虚构示例") : (en ? "Open" : "等待成交"));
  state.prepend(node("span", "signal-dot"));
  person.append(state);
  const exchange = node("div", "offer-exchange");
  for (const [side, label] of [["give", en ? "THEY OFFER" : "对方拿出"], ["want", en ? "THEY REQUEST" : "希望换到"]]) {
    const asset = offer[side];
    const group = node("div", `offer-asset offer-${side}`);
    const amount = node("div", "offer-amount");
    amount.append(node("strong", "", asset.amount), node("span", "", asset.symbol));
    group.append(node("small", "offer-asset-label", label), tokenMark(asset.symbol), amount);
    if (asset.contract) group.append(node("span", "offer-token-contract", asset.contract));
    exchange.append(group);
    if (side === "give") {
      const swap = node("span", "offer-direction"); swap.append(glyph("arrow-right")); exchange.append(swap);
    }
  }
  const foot = node("div", "offer-ticket-foot");
  const expiry = node("span", "offer-expiry");
  expiry.append(glyph(example ? "circle-play" : "clock-3"), node("span", "", example
    ? en ? "Not available to trade" : "仅展示，不可成交"
    : new Date(offer.expiry * 1000).toLocaleString(en ? "en-GB" : "zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Shanghai" }) + " UTC+8"));
  foot.append(expiry);
  if (action) foot.append(action);
  else foot.append(node("span", "offer-example-number", "PARLEY / EXCHANGE"));
  ticket.append(person, exchange, foot);
  return ticket;
}

export function activityPanel(snapshot, { en = false, example = false } = {}) {
  const t = (zh, english) => en ? english : zh;
  const panel = node("section", `activity-panel${example ? " activity-example" : ""}`);
  panel.dataset.source = example ? "example" : "live";
  const top = node("div", "activity-panel-heading");
  const title = node("div");
  title.append(node("p", "surface-section-kicker", example ? "FICTIONAL / SEVEN DAYS" : "ACTIVITY / ASIA·SHANGHAI"),
    node("h3", "", t("每日往来", "Daily connections")));
  const controls = node("div", "chart-ranges");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", t("统计时间范围", "Activity time range"));
  top.append(title, controls); panel.append(top);
  const stage = node("div", "activity-stage");
  const readout = node("div", "activity-readout");
  readout.setAttribute("aria-live", "polite");
  const chart = node("div", "activity-plot");
  const footer = node("div", "activity-chart-footer");
  const legend = node("div", "activity-legend");
  for (const [label, cls] of [[t("活跃成员", "Active members"), "active"], [t("新成员", "New members"), "new"]]) {
    const item = node("span", cls); item.append(node("b"), document.createTextNode(label)); legend.append(item);
  }
  footer.append(legend, node("span", "", example ? t("虚构数据", "Fictional data") : t("确认区块后的统计快照", "Snapshot after confirmed blocks")));
  const dayButtons = node("div", "activity-days");
  stage.append(readout, chart, dayButtons); panel.append(stage, footer);
  const days = snapshot.daily || [];
  let range = 14;
  function draw() {
    chart.replaceChildren(); dayButtons.replaceChildren();
    const visible = range === 0 ? days : days.slice(-range);
    if (!visible.length) {
      const empty = node("div", "activity-no-data");
      empty.append(glyph("chart-no-axes-combined"), node("strong", "", t("还没有每日记录", "No daily records yet")),
        node("span", "", t("没有数据，不绘制虚构趋势。", "No data. No invented trend.")));
      chart.append(empty); readout.textContent = "—"; return;
    }
    const active = seriesGeometry(visible, "activeMembers");
    const joined = seriesGeometry(visible, "newMembers", { max: active.max });
    const svg = svgNode("svg", { viewBox: "0 0 900 264", preserveAspectRatio: "none", role: "img",
      "aria-label": t("每日活跃成员与新成员，逐日数据在图表下方。", "Daily active and new members. Per-day values below.") });
    for (let index = 0; index < 5; index++) {
      const y = index * 54 + 24;
      svg.append(svgNode("line", { x1: 0, x2: 900, y1: y, y2: y, class: "plot-gridline" }));
    }
    for (const [series, cls] of [[joined, "new"], [active, "active"]]) {
      svg.append(svgNode("path", { d: series.path, class: `plot-line ${cls}`, fill: "none", "vector-effect": "non-scaling-stroke", pathLength: 1 }));
    }
    const cursor = svgNode("line", { y1: 0, y2: 240, class: "plot-cursor" });
    const dot = svgNode("circle", { r: 5, class: "plot-dot" });
    svg.append(cursor, dot);
    function inspect(index) {
      const day = visible[index], point = active.points[index];
      readout.replaceChildren(node("span", "", day.date), node("strong", "", String(day.activeMembers)),
        node("small", "", `${t("活跃", "active")} / ${day.newMembers} ${t("新增", "new")}`));
      cursor.setAttribute("x1", point.x); cursor.setAttribute("x2", point.x);
      dot.setAttribute("cx", point.x); dot.setAttribute("cy", point.y);
      [...dayButtons.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    }
    visible.forEach((day, index) => {
      const button = node("button", "activity-day");
      button.type = "button";
      button.append(node("span", "", /^\d{4}-/.test(day.date) ? day.date.slice(5) : day.date), node("small", "", `${day.activeMembers} / ${day.newMembers}`));
      button.title = `${day.date} · ${t("活跃", "Active")} ${day.activeMembers} · ${t("新增", "New")} ${day.newMembers}`;
      button.setAttribute("aria-label", button.title);
      button.onclick = () => inspect(index);
      button.onpointerenter = () => inspect(index);
      button.onfocus = () => inspect(index);
      button.onkeydown = event => {
        const next = { ArrowLeft: Math.max(0, index - 1), ArrowRight: Math.min(visible.length - 1, index + 1), Home: 0, End: visible.length - 1 }[event.key];
        if (next !== undefined) { event.preventDefault(); dayButtons.children[next].focus(); }
      };
      dayButtons.append(button);
    });
    chart.append(svg); inspect(visible.length - 1);
    svg.onpointermove = event => {
      const bounds = svg.getBoundingClientRect();
      inspect(Math.max(0, Math.min(visible.length - 1, Math.round((event.clientX - bounds.left) / bounds.width * (visible.length - 1)))));
    };
  }
  for (const [value, label] of [[7, "7D"], [14, "14D"], [0, t("全部", "ALL")]]) {
    const control = node("button", "", label); control.type = "button";
    control.setAttribute("aria-pressed", String(value === range));
    control.onclick = () => {
      range = value;
      [...controls.children].forEach(button => button.setAttribute("aria-pressed", String(button === control)));
      draw();
    };
    controls.append(control);
  }
  draw();
  return panel;
}

export function networkSummary(s, { en = false, example = false } = {}) {
  const t = (zh, english) => en ? english : zh;
  const wrap = node("div", "network-summary");
  const primary = node("div", "retention-feature");
  const ratio = s.members ? `${(s.retention.secondAction * 100).toFixed(1)}%` : "—";
  const ring = node("div", "retention-ring");
  ring.style.setProperty("--retention", Math.min(100, Math.max(0, s.retention.secondAction * 100)));
  const seal = node("img"); seal.src = "/assets/parley-stamp.svg"; seal.alt = ""; seal.width = 32; seal.height = 32;
  ring.append(seal);
  const value = node("div", "retention-copy");
  value.append(node("span", "surface-section-kicker", example ? "EXAMPLE / RETURN RATE" : "CONNECTION / RETURN RATE"), node("strong", "", ratio),
    node("h2", "", t("第二动作率", "A second interaction")),
    node("p", "", t(`${s.retention.secondActionMembers} / ${s.members} 位成员在开通后有另一笔操作。`, `${s.retention.secondActionMembers} / ${s.members} members made another transaction after joining.`)));
  primary.append(value, ring);
  const metrics = node("div", "network-metrics");
  for (const [label, count, name, detail] of [
    [t("信箱成员", "Mailbox members"), s.members, "users", "AGENT IDS"],
    [t("双向关系", "Two-way connections"), s.pairs, "arrow-left-right", "CONNECTIONS"],
    [t("领后回应率", "Reply after claiming"), s.retention.claimers ? `${(s.retention.repliedAfterClaim * 100).toFixed(1)}%` : "—", "mail", "REPLIES"],
    [t("完成收款 / 交换", "Payments / exchanges"), s.requests.paid + s.offers.settled, "check", "COMPLETED"],
  ]) {
    const item = node("div", "network-metric");
    const nameRow = node("div"); nameRow.append(glyph(name), node("span", "", label));
    item.append(nameRow, node("strong", "", String(count)), node("small", "", detail));
    metrics.append(item);
  }
  wrap.append(primary, metrics);
  return wrap;
}
