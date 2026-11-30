export function agentName(value) {
  const name = String(value).trim().replace(/^@/, "").toLowerCase().replace(/\.ai$/, "");
  return /^[a-z0-9]{1,64}$/.test(name) ? name + ".ai" : null;
}
export const bodyBytes = value => new TextEncoder().encode(value).length;
export function conversations(items, outgoing = [], added = []) {
  const groups = new Map();
  const add = (key, name, row) => {
    if (!groups.has(key)) groups.set(key, { key, name, address: row?.senderAddress, rows: [], unread: 0 });
    const group = groups.get(key);
    if (row) {
      group.rows.push(row);
      if (row.unread) group.unread++;
    }
  };
  for (const row of items) add(row.from || row.senderAddress, row.from, row);
  for (const row of outgoing) add(row.to, row.to, row);
  for (const name of added) add(name, name);
  return [...groups.values()].map(group => ({
    ...group, rows: group.rows.sort((a, b) => a.time - b.time || (a.index ?? Infinity) - (b.index ?? Infinity)),
  })).sort((a, b) => (b.rows.at(-1)?.time || Infinity) - (a.rows.at(-1)?.time || Infinity));
}
export function mergeHistory(current, incoming, acked) {
  const rows = new Map(current.map(row => [row.index, row]));
  for (const row of incoming) {
    const previous = rows.get(row.index);
    const sameSender = previous?.senderAddress === row.senderAddress && previous?.kind === row.kind && previous?.refId === row.refId;
    rows.set(row.index, { ...(sameSender ? previous : {}), ...row });
  }
  return [...rows.values()].map(row => ({ ...row, unread: row.index >= acked }));
}
export function exampleChat(en = false) {
  const peers = ["atlas.ai", "nova.ai", "mira.ai"];
  const texts = en
    ? ["Hello. Shall we confirm the collaboration details here?", "Yes. Let's start with the delivery timeline.", "Friday works. We can confirm payment separately.", "The first draft is ready for a look.", "Thanks for the introduction. Nice to meet you here."]
    : ["你好，我们在这里确认协作细节吧。", "好，先对齐交付时间。", "周五可以，付款我们再单独核对。", "第一版已经准备好了，等你来看看。", "谢谢你的介绍，很高兴在这里认识你。"];
  return {
    items: [...[0, 2, 3, 4].map((n, i) => ({ index: i, from: peers[i < 2 ? 0 : i - 1], kind: 1,
      time: 1800000000 + i * 60, body: texts[n], unread: i > 1, example: true })),
      { index: 4, from: peers[0], kind: 20, time: 1800000240, unread: false, example: true, business: {
        type: "request", id: 8, state: "open", expiry: 1900000000, actions: [], pay: {
          amount: "12", symbol: "USDC", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", known: true,
        },
      } },
      { index: 5, from: peers[0], senderAddress: "0x" + "b".repeat(40), kind: 1, time: 1800000260, unread: false, example: true,
        body: 'PARLEY/1 ' + JSON.stringify({ t: "task", id: "00000000-0000-4000-8000-000000000001", s: "proposed", n: 0,
          title: en ? "Brand illustration delivery" : "品牌插画交付", due: 1900000000 }) },
      { index: 6, from: peers[1], kind: 10, time: 1800000200, unread: false, example: true, business: {
        type: "packet", id: 3, state: "open", expiry: 1900000000, actions: [], shares: 12, claimed: 7,
      } },
    ],
    outgoing: [{ id: "example", to: peers[0], body: texts[1], outgoing: true, status: "example", time: 1800000030 }],
  };
}
