import { assertCampaignBinding } from './deployment-scope.mjs';

const hash = /^0x[a-fA-F0-9]{64}$/;
const integer = value => Number.isSafeInteger(value) && value >= 0;
export function validateCampaignHistory(record, binding) {
  assertCampaignBinding(binding);
  const bad = () => { throw new Error('Campaign history evidence mismatch'); };
  if (!record || record.schemaVersion !== 1 || record.chainId !== binding.chainId ||
      typeof record.contract !== 'string' || record.contract.toLowerCase() !== binding.contract.toLowerCase() ||
      record.packetId !== 1 || record.status !== 'completed' || record.shares !== 66 ||
      record.claimed !== record.shares || record.remainingShares !== 0 ||
      record.uniqueClaimWallets !== record.claimed || record.uniqueHumansVerified !== false) bad();
  const v = record.verification;
  if (!v || !integer(v.blockNumber) || v.blockNumber < binding.deploymentBlock || !hash.test(v.blockHash) ||
      !integer(v.blockTimestamp) || !integer(v.confirmationsAtCapture) || v.confirmationsAtCapture < 64 ||
      !Number.isFinite(Date.parse(v.capturedAt)) || v.successfulReceipts !== record.claimed ||
      v.canonicalClaimEvents !== record.claimed || !Array.isArray(record.claims) || record.claims.length !== record.claimed) bad();
  const seen = new Set();
  let lastBlock = binding.deploymentBlock, lastTimestamp = 0;
  for (const claim of record.claims) {
    if (!claim || !hash.test(claim.transactionHash) || !hash.test(claim.blockHash) || !integer(claim.logIndex) ||
        !integer(claim.blockNumber) || claim.blockNumber < lastBlock || claim.blockNumber > v.blockNumber ||
        !integer(claim.timestamp) || claim.timestamp < lastTimestamp || claim.timestamp > v.blockTimestamp ||
        typeof claim.openedMailbox !== 'boolean' || seen.has(claim.transactionHash.toLowerCase())) bad();
    seen.add(claim.transactionHash.toLowerCase());
    lastBlock = claim.blockNumber; lastTimestamp = claim.timestamp;
  }
  if (record.completedAt !== lastTimestamp) bad();
  return record;
}

const node = (tag, cls, text) => {
  const element = document.createElement(tag);
  if (cls) element.className = cls;
  if (text !== undefined) element.textContent = text;
  return element;
};
const external = (text, url, cls = '') => {
  const link = node('a', cls, text);
  link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
  return link;
};
const date = (unix, en) => new Intl.DateTimeFormat(en ? 'en-GB' : 'zh-CN', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(new Date(unix * 1000));

export function campaignHistoryRegion({ binding, en = false, compact = false, onLoaded = () => {} }) {
  const region = node('section', 'campaign-history-region');
  region.id = 'claim-history'; region.dataset.source = 'live';
  region.setAttribute('aria-label', en ? 'Completed campaign history' : '已完成活动历史');
  region.append(node('p', 'loading', en ? 'Loading verified campaign history…' : '正在读取已核验活动历史…'));
  const loaded = (async () => {
    try {
      const response = await fetch('/campaign/history.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('History unavailable');
      const record = validateCampaignHistory(await response.json(), binding);
      const card = node('article', 'campaign-history');
      card.dataset.status = 'completed'; card.dataset.deployment = 'campaign';
      const top = node('div', 'history-top');
      top.append(node('span', 'history-eyebrow', 'REAL CONNECTIONS. RECORDED.'),
        node('span', 'history-badge', en ? 'ALL CLAIMED' : '全部领取完成'));
      const title = node('div', 'history-title');
      const words = node('div');
      words.append(node('h2', '', en ? '66 gifts. Connections made.' : '66 份心意，全部送达。'),
        node('p', '', en ? 'Parley first-meeting campaign · Gift #1 · BSC mainnet' : 'Parley 首次见面礼活动 · 红包 #1 · BSC 主网'));
      title.append(words, node('span', 'history-seal', '66 / 66'));
      const metrics = node('div', 'history-metrics');
      for (const [value, label] of [[record.claimed, en ? 'Successful claims' : '成功领取'],
        [record.uniqueClaimWallets, en ? 'Claim wallets' : '领取钱包'], [record.remainingShares, en ? 'Remaining gifts' : '剩余份数']]) {
        const metric = node('div');
        metric.append(node('strong', '', String(value)), node('span', '', label)); metrics.append(metric);
      }
      const progress = node('div', 'history-progress');
      progress.setAttribute('role', 'progressbar'); progress.setAttribute('aria-label', en ? 'Claim completion' : '领取完成度');
      progress.setAttribute('aria-valuenow', '66'); progress.setAttribute('aria-valuemin', '0'); progress.setAttribute('aria-valuemax', '66');
      progress.append(node('span'));
      const complete = node('p', 'history-completed', `${en ? 'Fully claimed' : '全部领完时间'} · ${date(record.completedAt, en)} (UTC+8)`);
      const links = node('div', 'history-links');
      links.append(external(en ? 'View contract on BscScan ↗' : '链上合约记录 ↗', `https://bscscan.com/address/${record.contract}#events`),
        external(en ? 'Download verified records ↗' : '查看完整核验数据 ↗', '/campaign/history.json'));
      const disclosure = node('p', 'history-disclosure', en
        ? 'A completed campaign, not an available gift. 66 distinct claim wallets do not establish 66 independent people. No claim action is offered.'
        : '这是已结束活动的真实历史记录，不可再次领取。66 个领取钱包不等于 66 名独立真人。');
      const evidence = node('p', 'history-evidence', en
        ? `66 successful receipts verified · Snapshot block #${record.verification.blockNumber} · ${date(record.verification.blockTimestamp, en)} (UTC+8). This archive remains available when live RPC is unavailable.`
        : `已逐笔核验 66 笔成功回执 · 核验快照区块 #${record.verification.blockNumber} · ${date(record.verification.blockTimestamp, en)} (UTC+8)。历史归档不随实时 RPC 故障消失。`);
      const details = node('details', 'history-receipts');
      details.append(node('summary', '', en ? 'Explore all 66 successful claim transactions' : '展开全部 66 笔成功领取记录'));
      const rows = node('ol', 'history-receipt-list');
      record.claims.forEach((claim, index) => {
        const row = node('li', 'history-receipt');
        row.append(node('span', 'history-order', String(index+1).padStart(2, '0')),
          node('span', 'history-receipt-time', date(claim.timestamp, en)),
          external(`${claim.transactionHash.slice(0, 10)}…${claim.transactionHash.slice(-8)} ↗`, `https://bscscan.com/tx/${claim.transactionHash}`),
          node('span', 'history-receipt-status', en ? 'Confirmed' : '领取成功'));
        rows.append(row);
      });
      details.append(rows);
      card.append(top, title, metrics, progress, complete, links, disclosure, details, evidence);
      if (compact) card.classList.add('history-compact');
      region.replaceChildren(card);
      onLoaded(record);
      return record;
    } catch {
      region.replaceChildren(node('p', 'notice packet-feed-warning', en
        ? 'Verified campaign history is temporarily unavailable. No completion counts have been substituted; refresh to retry.'
        : '活动历史核验数据暂时无法读取，未替换为示例或虚构完成数，请刷新重试。'));
      return null;
    }
  })();
  return { region, loaded };
}
