import test from 'node:test';
import assert from 'node:assert/strict';
import { pinned, checkPending, checkPublished, publicArtifactRequest } from './activate-history.mjs';
const pending={publicationDigest:pinned.oldPending,chainId:56,contract:'0x374499188212a01e3614bc58afe7f71f03a3d22e',
 origin:pinned.origin,project:'parley-staging',candidateDirectory:'candidate-d051e9ba-3251-4b67-8a44-523d192db75f',checkedAt:1796500827};
const deployment={id:pinned.oldDeployment,created_on:'2026-12-05T20:00:35.503511Z',environment:'production',latest_stage:{name:'deploy',status:'success'}};
test('Pages HTML is checked at canonical surfaces with strict expected status and no redirect bypass',()=>{
 const nonce='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 assert.deepEqual(publicArtifactRequest('index.html',nonce),{url:pinned.origin+'/?history-readback='+nonce,status:200});
 assert.deepEqual(publicArtifactRequest('404.html',nonce),{url:pinned.origin+'/history-missing-'+nonce,status:404});
 assert.deepEqual(publicArtifactRequest('assets/app.js',nonce),{url:pinned.origin+'/assets/app.js?history-readback='+nonce,status:200});
 assert.throws(()=>publicArtifactRequest('../outside',nonce));
 assert.throws(()=>publicArtifactRequest('assets/app.js','x'));
});
test('only the exact old successful pending deployment can be reconciled',()=>{
 assert.equal(checkPending(pending,[deployment]),deployment);
 for(const patch of [{publicationDigest:'x'},{chainId:1},{contract:'x'},{origin:'https://other.example'},
  {project:'other'},{candidateDirectory:'../outside'}])assert.throws(()=>checkPending({...pending,...patch},[deployment]));
 for(const deployments of [[],[deployment,deployment],[{...deployment,id:'other'}],
  [{...deployment,latest_stage:{name:'deploy',status:'failure'}}]])assert.throws(()=>checkPending(pending,deployments));
});
test('timer restoration requires a new exact verified upload, not installer success or a stale receipt',()=>{
 const success={status:'published-and-readback-verified',checkedAt:1000,publicUpload:true};
 const manifest={frontendSourceSha256:pinned.frontend,files:{'campaign/history.json':{sha256:pinned.history}}};
 checkPublished(success,manifest,false,999);
 for(const args of [[success,manifest,true,999],[success,manifest,false,1001],
  [{...success,status:'attempt-reserved'},manifest,false,999],[{...success,publicUpload:false},manifest,false,999],
  [success,{...manifest,frontendSourceSha256:'x'},false,999],
  [success,{...manifest,files:{'campaign/history.json':{sha256:'x'}}},false,999]])
  assert.throws(()=>checkPublished(...args));
});
