import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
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
 for(const file of ['docs/submission.md','docs/submission-fields.md','docs/submission-demo.md','docs/bscscan-verification-status.md','deployments/submission-20261206/README.md','deployments/submission-20261206/bscscan-support-draft.md']){
  for(const m of read(file).matchAll(/!?\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)/g)){
   if(/^(https?:|mailto:|#)/.test(m[1]))continue;
   assert.ok(fs.existsSync(path.resolve(root,path.dirname(file),m[1].split('#')[0])),file+': '+m[1]);
  }
 }
});
test('active project channels use the new X account without rewriting historical evidence',()=>{
 for(const file of ['README.md','README.en.md','docs/submission.md','docs/submission-fields.md','interface/site/index.html']){
  const s=read(file);assert.ok(s.includes('https://x.com/0xCaptain888'),file);
  assert.ok(!s.includes('https://x.com/Parley_agent'),file);
 }
});
test('BscScan progress separates owner-reported reply from verification approval',()=>{
 const s=JSON.parse(read('deployments/submission-20261206/submission-status.json'));
 assert.equal(s.supportReplyReceived,true);
 assert.match(s.supportReplyEvidenceSource,/project-owner report/);
 assert.equal(s.supportProcessingStatus,'awaiting-manual-handling');
 for(const key of ['ownershipVerificationCompleted','reverificationWhitelistApproved','fullMatchApproved','submissionMade'])assert.equal(s[key],false);
 for(const f of ['README.md','README.en.md','docs/bscscan-verification-status.md']){
  const text=read(f);assert.ok(text.includes('Similar Match'));assert.ok(text.includes('Full Match'));
  assert.ok(text.includes('docs/submission.md')||text.includes('(submission.md)'));
 }
});
test('signature investigation distinguishes a checked entry from an executed signature',()=>{
 const s=JSON.parse(read('deployments/submission-20261206/signing-compatibility.json'));
 assert.equal(s.browserCheck.creatorRecognized,true);
 assert.equal(s.browserCheck.walletConnected,false);
 assert.equal(s.browserCheck.signatureAttempted,false);
 assert.equal(s.browserCheck.warningAccepted,false);
 assert.equal(s.ownershipSignatureSubmitted,false);
 assert.equal(s.newTransactions,0);
 assert.equal(s.redeploymentPerformed,false);
 assert.ok(s.officialSources.includes('https://github.com/binance/binance-skills-hub/issues/394'));
});
test('short field copy preserves disclosures and leaves private owner fields unfilled',()=>{
 const s=read('docs/submission-fields.md');
 for(const token of ['尚未提交','Similar Match','尚未录制','逐笔','2026-12-09 16:00 UTC+8','不可代填','66 个不同领取钱包'])assert.ok(s.includes(token),token);
 assert.doesNotMatch(s,/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
 assert.ok(read('deployments/submission-20261206/bscscan-support-draft.md').includes('not the verbatim submitted message'));
});
test('all submission deliverables are integrity-bound by the public manifest',()=>{
 const manifest=JSON.parse(read('public-source-manifest.json'));
 const files=['docs/submission.md','docs/submission-fields.md','docs/submission-demo.md','docs/tools/submission.test.mjs',
 ...fs.readdirSync(path.join(root,'deployments/submission-20261206')).map(f=>'deployments/submission-20261206/'+f)];
 for(const f of files)assert.equal(manifest.files[f],createHash('sha256').update(read(f)).digest('hex'),f);
});
test('parallel path preserves the campaign address without claiming organizer approval',()=>{
 const s=JSON.parse(read('deployments/submission-20261206/submission-status.json'));
 assert.equal(s.executionDecision.keepExistingCampaignAddress,true);
 assert.equal(s.executionDecision.waitForFullMatchBeforePreparingForm,false);
 assert.equal(s.executionDecision.discloseSimilarMatch,true);
 assert.equal(s.executionDecision.organizerAcceptanceNotGuaranteed,true);
 assert.equal(s.executionDecision.redeploymentAuthorized,false);
 assert.equal(s.supportRequestSent,true);
 assert.equal(JSON.parse(read('deployments/submission-20261206/support-request-receipt.json')).confirmationText,'Thank you! Your message has been successfully sent!');
 assert.equal(s.ownershipSignatureSubmitted,false);
});
