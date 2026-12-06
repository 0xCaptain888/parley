import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {campaignStatistics,readStatisticsJson,validateOriginalStatistics} from '../src/statistics-evidence.mjs';
const archive=JSON.parse(fs.readFileSync(new URL('../site/campaign/history.json',import.meta.url)));
const binding=JSON.parse(fs.readFileSync(new URL('../src/campaign-binding.json',import.meta.url)));
const original=JSON.parse(fs.readFileSync(new URL('../site/stats.json',import.meta.url)));
test('campaign metrics and cumulative/hourly series use all actual receipts, never original-contract totals',()=>{
 const s=campaignStatistics(archive,binding);assert.equal(s.claimed,66);assert.equal(s.wallets,66);assert.equal(s.mailboxes,66);assert.equal(s.remaining,0);
 assert.equal(s.points.length,66);assert.equal(s.points[0].count,1);assert.equal(s.points.at(-1).count,66);
 assert.equal(s.hourly.reduce((n,h)=>n+h.claims,0),66);assert.equal(s.independentlyVerifiedPeople,null);assert.equal(s.secondActionRate,null);
 assert.equal(s.firstAt,archive.claims[0].timestamp);assert.equal(s.completedAt,archive.completedAt);
});
test('wrong archive or deployment cannot produce a campaign count or graph',()=>{
 for(const patch of [{claimed:65},{uniqueClaimWallets:65},{contract:original.contract},{remainingShares:1},{claims:archive.claims.slice(1)}])assert.throws(()=>campaignStatistics({...archive,...patch},binding));
});
test('mutable original statistics remain strictly bound and malformed values are rejected',()=>{
 assert.equal(validateOriginalStatistics(original,original.contract),original);
 for(const patch of [{contract:binding.contract},{members:-1},{block:NaN},{updatedAt:Math.floor(Date.now()/1000)+100},{daily:[{date:'bad'}]},{retention:{...original.retention,secondAction:2}},{mail:{text:'3',deal:0}}])assert.throws(()=>validateOriginalStatistics({...original,...patch},original.contract));
});
test('statistics requests bypass cache, reject redirects and have bounded timeouts',async()=>{
 let opts;assert.deepEqual(await readStatisticsJson('/stats.json',async(url,o)=>{assert.equal(url,'/stats.json');opts=o;return{ok:true,json:async()=>({ok:true})}}),{ok:true});
 assert.equal(opts.cache,'no-store');assert.equal(opts.redirect,'error');assert.ok(opts.signal);
 await assert.rejects(readStatisticsJson('/stats.json',async()=>({ok:false})),/unavailable/);
});
test('stats sources run independently and page retains animated header and separated examples',()=>{
 const source=fs.readFileSync(new URL('../src/app.mjs',import.meta.url),'utf8');
 const stats=source.slice(source.indexOf('async function statistics()'),source.indexOf('let guideCleanup'));
 assert.match(stats,/Promise.allSettled/);assert.match(stats,/campaignStatisticsPanel/);assert.match(stats,/validateOriginalStatistics/);assert.match(stats,/surfaceHeader\("stats", en\)/);
 assert.ok(stats.indexOf('campaignStatisticsPanel')<stats.indexOf('if (!s)'));
 assert.match(source,/route === "\/stats"\) await statistics/);
});
