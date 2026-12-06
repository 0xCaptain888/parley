// Exact reconciliation of one already-uploaded statistics candidate; never uploads it again.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const pinned=Object.freeze({
 pending:'36a762657f5633e87424be14ce709411b66aedf40a2625740e145501a4e03c79',
 digest:'c662865f505282571e0b3ecbbe18b4b5c050baa54e02d29545ea96a519eab5e8',
 previous:'34313ae185ae27bf241394fe0fc97b44be72b405b82a0f0f972cee424563c023',
 candidate:'candidate-e7995637-767d-4a28-abc1-62e7458b7b4c',
 deployment:'aa921d2a-0e3d-4505-90e5-9d6f58d626f8',
 url:'https://aa921d2a.parley-staging.pages.dev',
 origin:'https://parley-staging.pages.dev',
 frontend:'f63de56dfa49409e53ba0ba22c4745ed8feee02414a4b380b2e1d207d981b5ff',
 history:'525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea',
 activation:'ce5b85ac7ad02eeade6ac6e884cd53698f0e575a35d8c03321cc313deaa818d4',
 commit:'8cbe9fe8b36d2865692d7a783a1fb8f2a7e23e70',
});
const sha=b=>createHash('sha256').update(b).digest('hex');
export function publicFileUrl(origin,name){return origin+'/'+(name==='index.html'?'':name);}
export function checkRecords(pending,previous,deployments){
 assert.equal(pending.publicationDigest,pinned.digest);assert.equal(previous.publicationDigest,pinned.previous);
 assert.equal(pending.status,'attempt-reserved');assert.equal(pending.candidateDirectory,pinned.candidate);
 assert.equal(pending.chainId,56);assert.equal(pending.contract,'0x374499188212a01e3614bc58afe7f71f03a3d22e');
 assert.equal(pending.project,'parley-staging');assert.equal(pending.origin,pinned.origin);
 const later=deployments.filter(d=>Date.parse(d.created_on)/1000>=pending.checkedAt);
 assert.equal(later.length,1,'Ambiguous provider history');const d=later[0];
 assert.equal(d.id,pinned.deployment);assert.equal(d.url,pinned.url);assert.equal(d.environment,'production');
 assert.equal(d.latest_stage?.name,'deploy');assert.equal(d.latest_stage?.status,'success');return d;
}
const run=args=>spawnSync(args[0],args.slice(1),{encoding:'utf8',timeout:600000,maxBuffer:1048576});
const active=t=>run(['systemctl','is-active','--quiet',t]).status===0;
async function request(url,headers={}){
 const r=await fetch(url,{headers,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
 assert.equal(r.status,200);const b=Buffer.from(await r.arrayBuffer());assert.ok(b.length>0&&b.length<=131072);return b;
}
function save(file,value,owner){const fd=fs.openSync(file,'wx',0o600);try{fs.fchownSync(fd,owner.uid,owner.gid);fs.writeFileSync(fd,JSON.stringify(value,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
export async function main(){
 assert.equal(process.getuid(),0);assert.deepEqual(process.argv.slice(2),['--reconcile-pinned-then-publish-authorized-channel']);
 const state=fs.realpathSync('/var/lib/parley-stats-publication');assert.equal(state,'/var/lib/private/parley-stats-publication');
 const root='/opt/parley-stats-publication',activation='/opt/parley-update-channel-canonical-20261206.mjs';
 assert.equal(sha(fs.readFileSync(activation)),pinned.activation);
 const timers=['parley-stats-publication.timer','parley-monitor.timer'],prior=Object.fromEntries(timers.map(t=>[t,active(t)]));
 let fd,locked=false,reconciled=false,published=false;
 try{
  for(const t of timers)assert.equal(run(['systemctl','stop',t]).status,0);
  for(let i=0;i<120&&['parley-stats-publication.service','parley-monitor.service'].some(active);i++)await new Promise(r=>setTimeout(r,2000));
  assert.ok(!['parley-stats-publication.service','parley-monitor.service'].some(active));
  fd=fs.openSync(path.join(state,'publisher.lock'),'wx',0o600);locked=true;
  const raw=fs.readFileSync(path.join(state,'pending.json'));assert.equal(sha(raw),pinned.pending);
  const pending=JSON.parse(raw),previous=JSON.parse(fs.readFileSync(path.join(state,'last-success.json')));
  const token=fs.readFileSync('/etc/parley-stats-publication/cloudflare-token','utf8').trim();
  const provider=JSON.parse(await request('https://api.cloudflare.com/client/v4/accounts/1d467133217d2828cc677d7e8b5d1306/pages/projects/parley-staging/deployments?per_page=5',{Authorization:'Bearer '+token}));assert.equal(provider.success,true);
  const deployment=checkRecords(pending,previous,provider.result),site=path.join(state,pinned.candidate);
  const manifest=JSON.parse(fs.readFileSync(path.join(site,'release-manifest.json'))),baseline=JSON.parse(fs.readFileSync(path.join(root,'site/release-manifest.json')));
  assert.equal(manifest.frontendSourceSha256,pinned.frontend);assert.equal(baseline.frontendSourceSha256,pinned.frontend);
  assert.equal(manifest.files['campaign/history.json'].sha256,pinned.history);
  assert.deepEqual(Object.keys(manifest.files).sort(),Object.keys(baseline.files).sort());
  for(const[n,m]of Object.entries(manifest.files)){
   assert.ok(!path.isAbsolute(n)&&n.split('/').every(p=>p&&!p.startsWith('.')));const f=path.join(site,n);
   assert.equal(fs.lstatSync(f).isSymbolicLink(),false);assert.equal(sha(fs.readFileSync(f)),m.sha256);
   if(n!=='stats.json')assert.deepEqual(m,baseline.files[n]);
  }
  const publicHashes={};
  for(const origin of [pinned.origin,pinned.url])for(const n of ['index.html','stats.json','release-manifest.json','campaign/history.json']){
   const b=await request(publicFileUrl(origin,n));assert.deepEqual(b,fs.readFileSync(path.join(site,n)),'Exact remote mismatch: '+n);publicHashes[origin+'/'+n]=sha(b);
  }
  const owner=fs.statSync(path.join(state,'last-success.json')),archive=path.join(state,'reconciled-pending-update-channel-20261206.json');assert.ok(!fs.existsSync(archive));
  const evidence={status:'existing-statistics-upload-exactly-reconciled',observedAt:Math.floor(Date.now()/1000),deploymentId:deployment.id,deploymentCreatedOn:deployment.created_on,pendingSha256:sha(raw),publicationDigest:pinned.digest,publicHashes,filesVerified:Object.keys(manifest.files).length,repeatUploads:0};
  save(path.join(state,'update-channel-reconciliation-20261206.json'),evidence,owner);
  const success={...pending,status:'published-and-readback-verified-after-manual-reconciliation',publicUpload:true,verifiedAt:evidence.observedAt,deploymentId:deployment.id};delete success.candidateDirectory;
  save(path.join(state,'last-success-update-channel-reconciled.tmp'),success,owner);
  fs.renameSync(path.join(state,'last-success-update-channel-reconciled.tmp'),path.join(state,'last-success.json'));
  fs.renameSync(path.join(state,'pending.json'),archive);reconciled=true;
  fs.closeSync(fd);fs.unlinkSync(path.join(state,'publisher.lock'));locked=false;
  console.log(JSON.stringify(evidence));
  const result=run([process.execPath,activation,'--publish-authorized-update-channel',pinned.commit]);if(result.stdout)process.stdout.write(result.stdout);
  assert.equal(result.status,0,'Channel activation stopped; do not retry blindly');published=true;
 }catch(e){console.log(JSON.stringify({status:'stopped-without-automatic-retry',reconciled,published,reason:e.message}));process.exitCode=1;}
 finally{
  if(locked){fs.closeSync(fd);fs.unlinkSync(path.join(state,'publisher.lock'));}
  for(const t of timers)if(prior[t])assert.equal(run(['systemctl','start',t]).status,0);
  console.log(JSON.stringify({status:published?'channel-published-and-prior-timers-restored':'prior-timers-restored',reconciled,published,timers:Object.fromEntries(timers.map(t=>[t,active(t)])),pendingPublication:fs.existsSync(path.join(state,'pending.json')),walletAccess:false,transactions:0,dnsChanged:false}));
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
