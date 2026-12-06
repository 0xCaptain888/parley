import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(new URL('../..',import.meta.url).pathname);
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('submission package preserves honest blockers and public links',()=>{
 const s=read('docs/submission.md'), status=JSON.parse(read('deployments/submission-20261206/submission-status.json'));
 for(const x of ['0x46e70f71565e7be50f7365c92288844990a22d3a','66 笔成功领取','Similar Match','尚未提交','逐笔'])assert.ok(s.includes(x),x);
 assert.equal(status.submissionMade,false);assert.equal(status.rewardRecipientExplicitlySpecified,false);assert.equal(status.competitionEligibilityVerified,false);
});
test('verification package has no wallet credentials or private submission fields',()=>{
 const dir=path.join(root,'deployments/submission-20261206');
 for(const f of fs.readdirSync(dir)) { const s=read('deployments/submission-20261206/'+f); assert.doesNotMatch(s,/-----BEGIN (?:PRIVATE|OPENSSH) KEY-----|\bsk-[A-Za-z0-9]{20,}|\b(?:mnemonic|seed phrase)\s*[:=]/i,f); }
});
test('compiler and public deployment evidence retain exact parameter/runtime binding',()=>{
 const report=JSON.parse(read('deployments/submission-20261206/source-consistency.json'));
 const bundle=JSON.parse(read('deployments/campaign-20261205/new-contract-source-verification-bundle.json'));
 const standard=JSON.parse(read('deployments/submission-20261206/standard-input.json'));
 assert.deepEqual(standard,bundle.standardInput);
 assert.equal(read('deployments/submission-20261206/constructor-arguments.txt').trim(),bundle.constructorArguments.replace(/^0x/,''));
 assert.equal(report.contract,bundle.address);assert.equal(report.compiler,bundle.compiler);
 assert.equal(report.newTransactions,0);assert.equal(report.walletAccess,false);
 assert.equal(report.explorerVerificationSubmitted,false);
 assert.equal(report.patchedRuntimeKeccak256,JSON.parse(read('deployments/campaign-20261205/deployment-verification.json')).expectedRuntimeKeccak256);
});
test('submission and handoff local document links resolve',()=>{
 for(const file of ['docs/submission.md','docs/submission-demo.md','deployments/submission-20261206/README.md']){
  for(const m of read(file).matchAll(/!?\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)/g)){
   if(/^(https?:|mailto:|#)/.test(m[1]))continue;
   assert.ok(fs.existsSync(path.resolve(root,path.dirname(file),m[1].split('#')[0])),file+': '+m[1]);
  }
 }
});
test('parallel path preserves the campaign address without claiming organizer approval',()=>{
 const s=JSON.parse(read('deployments/submission-20261206/submission-status.json'));
 assert.equal(s.executionDecision.keepExistingCampaignAddress,true);
 assert.equal(s.executionDecision.waitForFullMatchBeforePreparingForm,false);
 assert.equal(s.executionDecision.discloseSimilarMatch,true);
 assert.equal(s.executionDecision.organizerAcceptanceNotGuaranteed,true);
 assert.equal(s.executionDecision.redeploymentAuthorized,false);
 assert.equal(s.supportRequestSent,false);
 assert.equal(s.ownershipSignatureSubmitted,false);
});
