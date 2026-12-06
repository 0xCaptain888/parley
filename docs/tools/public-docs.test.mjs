import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { sourceSnapshot } from '../../scripts/evidence.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const summary=JSON.parse(read('docs/data/campaign-summary.json'));
const archive=JSON.parse(read('interface/site/campaign/history.json'));
const docs=['README.md','README.en.md','RELEASE_STATUS.md','docs/README.md','docs/evidence.md','docs/evidence.en.md','docs/campaign-history.md'];
test('documentation projections are current, deterministic and need no network',()=>{
 const result=spawnSync(process.execPath,['docs/tools/build-evidence.mjs','--check'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 assert.equal(JSON.parse(result.stdout).networkRequests,0);
});
test('all presented campaign metrics derive from the exact published archive',()=>{
 assert.equal(summary.archiveSha256,createHash('sha256').update(read('interface/site/campaign/history.json')).digest('hex'));
 assert.equal(summary.successfulClaims,archive.claims.length);
 assert.equal(summary.distinctClaimWallets,archive.uniqueClaimWallets);
 assert.equal(summary.mailboxesOpenedInClaimTransactions,archive.claims.filter(c=>c.openedMailbox).length);
 assert.equal(summary.elapsedSeconds,archive.completedAt-archive.claims[0].timestamp);
 assert.equal(summary.remainingShares,0);
 for(const key of ['independentHumansVerified','competitionEligibilityVerified','securityAuditImplied'])assert.equal(summary[key],false);
});
test('the public ledger links to all 66 actual unique claim transactions, in archive order',()=>{
 const ledger=read('docs/campaign-history.md');
 const transactions=[...ledger.matchAll(/https:\/\/bscscan\.com\/tx\/(0x[a-f0-9]{64})/g)].map(m=>m[1]);
 assert.deepEqual(transactions,archive.claims.map(c=>c.transactionHash));
 assert.equal(new Set(transactions).size,66);
 assert.equal(ledger.match(/^\| \d\d \|/gm).length,66);
});
test('all local Markdown and image links in the reorganized navigation resolve',()=>{
 for(const file of docs){
  const body=read(file);
  const links=[...body.matchAll(/!?\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)/g)].map(m=>m[1]);
  for(const link of links){
   if(/^(https?:|mailto:|#)/.test(link))continue;
   const relative=decodeURIComponent(link.split('#')[0]);
   const target=path.resolve(root,path.dirname(file),relative);
   assert.ok(target.startsWith(root+path.sep),'Link must remain in public repository: '+link);
   assert.ok(fs.existsSync(target),file+': '+link);
  }
 }
});
test('bilingual landing pages retain provenance, closed campaign and financial-control boundaries',()=>{
 const zh=read('README.md'),en=read('README.en.md');
 for(const token of ['66','137705210','64','docs/campaign-history.md','docs/tools/build-evidence.mjs --check','0x46e70f71565e7be50f7365c92288844990a22d3a']){
  assert.ok(zh.includes(token),token);assert.ok(en.includes(token),token);
 }
 assert.ok(zh.includes('首次见面礼已经结束'));assert.ok(en.includes('first-meeting campaign is over'));
 assert.ok(zh.includes('每一笔资金操作'));assert.ok(en.includes('People approve every financial transaction'));
 assert.ok(zh.includes('66 名独立真人'));assert.ok(en.includes('66 independent people'));
 assert.ok(zh.includes('监控仍失败'));assert.ok(en.includes('monitoring remains failed'));
});
test('evidence graphics are native static SVG, include limits and embed no external content',()=>{
 for(const lang of ['zh','en']){
  const svg=read('docs/assets/parley-proof.'+lang+'.svg');
  assert.match(svg,/<title id="title">/);assert.match(svg,/<desc id="desc">/);
  assert.doesNotMatch(svg,/<script|<foreignObject|<image|https?:\/\/(?!www.w3.org)/i);
  assert.ok(svg.includes('66'));assert.ok(svg.includes(lang==='zh'?'独立真人':'independently verified people'));
 }
});
test('documentation work does not alter the reviewed application snapshot or pinned helpers',()=>{
 const manifest=JSON.parse(read('public-source-manifest.json'));
 assert.equal(sourceSnapshot(root).sha256,manifest.sourceSnapshotSha256);
 assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,'interface/site/skill/parley.mjs'))).digest('hex'),'d35db4cd14016d07bb85af252053ad0d98332d1f0a3e4a610cd265c715e6165b');
 assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,'interface/site/campaign/skill/parley.mjs'))).digest('hex'),'3132fa6b797c5d4f0d88400f97f5779c78ad4a7e1618abf4b473f3f8cc428173');
});

// README flowcharts must render without GitHub Mermaid/rich-display runtime.
test('bilingual workflow graphics use local static fallbacks with accessible descriptions',()=>{
 for(const [file,lang] of [['README.md','zh'],['README.en.md','en']]){
  const body=read(file),base='docs/assets/parley-workflow.'+lang;
  assert.doesNotMatch(body,/```mermaid/);
  assert.ok(body.includes(']('+base+'.png)'));
  assert.ok(body.includes(']('+base+'.svg)'));
  const png=fs.readFileSync(path.join(root,base+'.png'));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),1600);assert.equal(png.readUInt32BE(20),655);
  const svg=read(base+'.svg');
  assert.match(svg,/<title id="title">/);assert.match(svg,/<desc id="desc">/);
  assert.doesNotMatch(svg,/<script|<foreignObject|<image|https?:\/\/(?!www.w3.org)/i);
  assert.ok(svg.includes(lang==='zh'?'人逐笔明确批准':'Human approval per tx'));
 }
});
