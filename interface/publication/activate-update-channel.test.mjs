import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';import {pinned,checkActivation,publicFileUrl} from './activate-update-channel.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));const sha=b=>createHash('sha256').update(b).digest('hex');
test('channel activation requires a fresh exact successful upload without pending state',()=>{
 const last={status:'published-and-readback-verified',publicUpload:true,checkedAt:100},m={frontendSourceSha256:pinned.frontend,files:{'campaign/history.json':{sha256:pinned.history}}};
 checkActivation(last,m,false,99);
 for(const args of [[last,m,true,99],[last,m,false,101],[{...last,publicUpload:false},m,false,99],[{...last,status:'attempt-reserved'},m,false,99],[last,{...m,frontendSourceSha256:'wrong'},false,99],[last,{...m,files:{'campaign/history.json':{sha256:'wrong'}}},false,99]])assert.throws(()=>checkActivation(...args));
});
test('channel-only publication preserves every immutable asset except shared HTML and derived manifest',()=>{
 const before=JSON.parse(read('../../deployments/update-channel-20261206/previous-release-index.json'));
 const after=JSON.parse(read('./release.json'));
 assert.equal(sha(read('./release.json')),pinned.release);
 assert.deepEqual(Object.keys(before.files).sort(),Object.keys(after.files).sort());
 for(const[n,d]of Object.entries(before.files))if(!['publisher.mjs','formal-monitor.mjs','site/index.html','site/release-manifest.json'].includes(n))assert.equal(after.files[n],d,n);
 assert.equal(after.files['site/campaign/history.json'],pinned.history);
 assert.deepEqual(after.previousRuntime,Object.fromEntries(['publisher.mjs','formal-monitor.mjs'].map(n=>[n,before.files[n]])));
 assert.equal(sha(read('./install.py')),pinned.installer);
});

test('public HTML readback uses canonical homepage without redirect',()=>{assert.equal(publicFileUrl('index.html'),pinned.origin+'/');assert.equal(publicFileUrl('assets/app.js'),pinned.origin+'/assets/app.js');});
