import test from 'node:test';import assert from 'node:assert/strict';import {pinned,checkRecords,publicFileUrl} from './reconcile-update-channel.mjs';
const pending={publicationDigest:pinned.digest,status:'attempt-reserved',candidateDirectory:pinned.candidate,chainId:56,contract:'0x374499188212a01e3614bc58afe7f71f03a3d22e',project:'parley-staging',origin:pinned.origin,checkedAt:1796544396};
const previous={publicationDigest:pinned.previous};const deployment={id:pinned.deployment,url:pinned.url,environment:'production',created_on:'2026-12-06T08:06:42.770434Z',latest_stage:{name:'deploy',status:'success'}};
test('exact provider deployment and records permit reconciliation',()=>assert.equal(checkRecords(pending,previous,[deployment]),deployment));
test('drift and ambiguous or failed provider result stop reconciliation',()=>{
 for(const patch of [{publicationDigest:'wrong'},{candidateDirectory:'../elsewhere'},{chainId:1},{project:'other'},{status:'complete'}])assert.throws(()=>checkRecords({...pending,...patch},previous,[deployment]));
 assert.throws(()=>checkRecords(pending,{publicationDigest:'wrong'},[deployment]));
 for(const patch of [{id:'wrong'},{url:'https://example.com'},{environment:'preview'},{latest_stage:{name:'deploy',status:'failure'}}])assert.throws(()=>checkRecords(pending,previous,[{...deployment,...patch}]));
 assert.throws(()=>checkRecords(pending,previous,[]));assert.throws(()=>checkRecords(pending,previous,[deployment,{...deployment,id:'another'}]));
});

test('exact readback avoids Cloudflare index.html redirect',()=>{for(const origin of [pinned.origin,pinned.url]){assert.equal(publicFileUrl(origin,'index.html'),origin+'/');assert.equal(publicFileUrl(origin,'stats.json'),origin+'/stats.json');}});
