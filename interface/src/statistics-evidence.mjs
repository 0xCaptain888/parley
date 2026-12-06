import { validateCampaignHistory } from './campaign-history.mjs';

export async function readStatisticsJson(url, fetcher = fetch) {
  const response = await fetcher(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Statistics source unavailable');
  return response.json();
}

export function campaignStatistics(record, binding) {
  validateCampaignHistory(record, binding);
  const hours = new Map();
  const points = record.claims.map((claim, index) => {
    const hour = new Date((claim.timestamp + 8 * 3600) * 1000).toISOString().slice(0, 13).replace('T', ' ');
    hours.set(hour, (hours.get(hour) || 0) + 1);
    return { timestamp: claim.timestamp, count: index + 1, transactionHash: claim.transactionHash };
  });
  return { claimed: record.claimed, wallets: record.uniqueClaimWallets,
    mailboxes: record.claims.filter(claim => claim.openedMailbox).length,
    remaining: record.remainingShares, firstAt: points[0].timestamp, completedAt: record.completedAt,
    snapshotBlock: record.verification.blockNumber, snapshotAt: record.verification.blockTimestamp,
    capturedAt: record.verification.capturedAt, points,
    hourly: [...hours].map(([hour, claims]) => ({ hour, claims })),
    // No cross-contract sum, person count, retention rate or invented daily series.
    independentlyVerifiedPeople: null, secondActionRate: null };
}

export function validateOriginalStatistics(s, contract) {
  const count = value => Number.isSafeInteger(value) && value >= 0;
  if (!s || s.contract?.toLowerCase() !== contract?.toLowerCase() || !count(s.block) ||
      !count(s.updatedAt) || s.updatedAt > Date.now()/1000 + 30 || !count(s.members) || !count(s.pairs) ||
      !Array.isArray(s.daily) || !Array.isArray(s.excluded)) throw Error('Original statistics mismatch');
  for (const [section, keys] of Object.entries({ mail:['text','deal'], packets:['created','claims','claimsThatOpenedMailbox'],
    requests:['created','paid'],offers:['created','settled','publicCreated'],retention:['secondActionMembers','repliedClaimers','claimers'] }))
    if(keys.some(key=>!count(s[section]?.[key])))throw Error('Original statistics malformed');
  for(const key of ['secondAction','repliedAfterClaim'])if(!Number.isFinite(s.retention[key])||s.retention[key]<0||s.retention[key]>1)throw Error('Invalid original rate');
  for(const day of s.daily)if(!/^\d{4}-\d{2}-\d{2}$/.test(day.date)||!count(day.activeMembers)||!count(day.newMembers)||!count(day.settled))throw Error('Invalid original daily series');
  if(s.excluded.some(a=>!/^0x[a-fA-F0-9]{40}$/.test(a)))throw Error('Invalid exclusion address');
  return s;
}
const node=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
const svg=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
const date=(time,en)=>new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(time*1000);
export function campaignStatisticsPanel(record,binding,{en=false}={}) {
  const s=campaignStatistics(record,binding),t=(zh,english)=>en?english:zh;
  const panel=node('section','campaign-statistics');panel.dataset.source='live';panel.dataset.status='completed';panel.id='campaign-statistics';
  const head=node('div','campaign-stats-heading'),copy=node('div');
  copy.append(node('p','surface-section-kicker','CAMPAIGN / VERIFIED ON-CHAIN HISTORY'),node('h2','',t('66 份见面礼，全部有迹可循。','66 gifts. Every claim recorded.')));
  head.append(copy,node('span','campaign-stats-badge',t('全部领取完成','ALL CLAIMED')));panel.append(head);
  panel.append(node('p','campaign-stats-scope',t('独立活动合约 · 红包 #1 · BSC 56 · 与下方原合约统计分开，不混加。','Isolated campaign contract · Packet #1 · BSC 56 · Separate from original-contract statistics below.')));
  const metrics=node('div','campaign-stats-metrics');
  for(const [key,value,label]of [['claims',s.claimed,t('成功领取交易','Successful claims')],['wallets',s.wallets,t('不同领取钱包','Distinct claim wallets')],['mailboxes',s.mailboxes,t('领取同笔开通信箱','Mailboxes opened in claim')],['remaining',s.remaining,t('剩余红包','Shares remaining')]]){
    const item=node('div','campaign-stats-metric');item.dataset.metric=key;
    item.append(node('strong','',String(value)),node('span','',label));metrics.append(item);
  }panel.append(metrics);
  const chart=node('div','campaign-claim-chart');
  chart.append(node('p','surface-section-kicker',t('累计领取 / 66 笔成功回执','CUMULATIVE CLAIMS / 66 SUCCESSFUL RECEIPTS')));
  const drawing=svg('svg',{viewBox:'0 0 900 180',role:'img','aria-label':t('从首笔到末笔的累计成功领取，按实际交易时间绘制。','Cumulative successful claims plotted by actual transaction timestamps.')});
  const span=Math.max(1,s.completedAt-s.firstAt);
  const points=s.points.map(p=>({x:12+(p.timestamp-s.firstAt)/span*876,y:162-p.count/66*144}));
  for(const y of [18,90,162])drawing.append(svg('line',{x1:12,x2:888,y1:y,y2:y,class:'campaign-chart-grid'}));
  // A step curve, never a smoothed trend or a linear estimate between claims.
  const d=points.map((p,i)=>i?`H${p.x.toFixed(2)}V${p.y.toFixed(2)}`:`M${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  drawing.append(svg('path',{d,fill:'none',class:'campaign-chart-line','vector-effect':'non-scaling-stroke'}));
  points.forEach((p,i)=>{const dot=svg('circle',{cx:p.x,cy:p.y,r:2.4,class:'campaign-chart-dot'});const title=svg('title',{});title.textContent=`${date(s.points[i].timestamp,en)} UTC+8 · ${i+1}/66`;dot.append(title);drawing.append(dot);});chart.append(drawing);
  const times=node('div','campaign-chart-times');times.append(node('span','',`${date(s.firstAt,en)} UTC+8`),node('span','',`${date(s.completedAt,en)} UTC+8`));chart.append(times);
  const details=node('details','campaign-hourly');details.append(node('summary','',t('查看逐小时领取数与数据口径','Hourly claims and methodology')));
  const list=node('ul');for(const hour of s.hourly)list.append(node('li','',`${hour.hour}:00 UTC+8 · ${hour.claims} ${t('笔领取','claims')}`));details.append(list,
    node('p','',t('只绘制已核验事件；同笔领取与开通信箱不是两次独立操作，不据此推算第二动作率。未统计活动的领后回应、独立真人或跨合约去重人数。','Only verified events are plotted. A claim and mailbox opening in the same transaction are one action, not two. Campaign reply/second-action rates, independent people and cross-contract deduplicated counts are not inferred.')));chart.append(details);panel.append(chart);
  panel.append(node('p','campaign-stats-warning',t('66 个钱包 ≠ 66 名独立真人。活动信箱不计入下方原合约成员数。','66 wallets ≠ 66 independent people. Campaign mailboxes are not original-contract members.')));
  const provenance=node('p','campaign-stats-provenance',t(`历史核验快照 #${s.snapshotBlock} · ${date(s.snapshotAt,en)} UTC+8 · 非实时统计，活动已结束。`,`Verified historical snapshot #${s.snapshotBlock} · ${date(s.snapshotAt,en)} UTC+8 · Archived, not a live metric; campaign completed.`));panel.append(provenance);
  const links=node('div','campaign-stats-links');for(const [label,url]of [[t('查看全部 66 笔回执 ↗','All 66 receipts ↗'),'/packets'+(en?'?lang=en':'')+'#claim-history'],[t('完整核验 JSON ↗','Verified JSON archive ↗'),'/campaign/history.json'],[t('活动合约 ↗','Campaign contract ↗'),'https://bscscan.com/address/'+record.contract+'#events']]){const a=node('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}panel.append(links);
  return panel;
}
