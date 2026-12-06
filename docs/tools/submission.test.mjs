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
