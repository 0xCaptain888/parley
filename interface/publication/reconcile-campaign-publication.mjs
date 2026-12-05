import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export const pinned = Object.freeze({
 origin:'https://parley-staging.pages.dev', contract:'0x374499188212a01e3614bc58afe7f71f03a3d22e',
 digest:'faeeba070fd1dbb588c3cc608d8c568f08876ee4b608d974ba40c5061655f921',
 previous:'734d94ea8956ffbf614fee6d1350bffa1057b025f504961ab468a34213653f8e',
 deployment:'ed11ed0c-90fc-42fd-8da0-83ac7fdb6205',
 candidate:'candidate-15fecc6a-84c3-4bda-997a-19f94359951b',
 frontend:'1752fbb00952c45f7df376c3345bdbf89a5babed223e74b7d0d66ffc0ac5389e',
 release:'6a7d6c246f6ef54bc9a6d73b4bf004150f2df07f614c25c1bc81bd3dc187a953',
 installer:'40bd85be7819ad92cd0b41e7ace1d6d6ff7cc2984768d76dff18d84e54c68c35',
 commit:'80bd9685ba0c7b93317f7948e5a743772f58eb68',
});
export function checkRecords(pending, previous, deployments, now, stats) {
 assert.equal(pending.publicationDigest,pinned.digest);
 assert.equal(previous.publicationDigest,pinned.previous);
 assert.equal(pending.chainId,56);assert.equal(pending.contract,pinned.contract);
 assert.equal(pending.project,'parley-staging');assert.equal(pending.origin,pinned.origin);
 assert.equal(pending.candidateDirectory,pinned.candidate);
 const later=deployments.filter(d=>Date.parse(d.created_on)/1000>=pending.checkedAt);
 assert.equal(later.length,1,'Ambiguous provider history');
 const d=later[0];assert.equal(d.id,pinned.deployment);
 assert.equal(d.environment,'production');assert.equal(d.latest_stage?.name,'deploy');assert.equal(d.latest_stage?.status,'success');
 assert.equal(stats.contract.toLowerCase(),pinned.contract);
 assert.ok(now-stats.updatedAt>=-30 && now-stats.updatedAt<=1200,'Fresh collector statistics required');
 assert.ok(stats.block>=pending.statisticsBlock,'Statistics rollback refused');
 return d;
}
const sha=raw=>createHash('sha256').update(raw).digest('hex');
function run(args,check=true){const r=spawnSync(args[0],args.slice(1),{encoding:'utf8',timeout:600000,maxBuffer:1048576});if(check)assert.equal(r.status,0,'Command failed: '+args[0]);return r;}
async function request(url,headers={}){
 const r=await fetch(url,{headers,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});
 assert.equal(r.status,200,'Readback/provider status mismatch');
 const raw=Buffer.from(await r.arrayBuffer());assert.ok(raw.length>0 && raw.length<=131072);return raw;
}
async function provider(){
 const token=fs.readFileSync('/etc/parley-stats-publication/cloudflare-token','utf8').trim();
 assert.match(token,/^[A-Za-z0-9_-]{20,200}$/);
 const raw=await request('https://api.cloudflare.com/client/v4/accounts/1d467133217d2828cc677d7e8b5d1306/pages/projects/parley-staging/deployments?per_page=5',{Authorization:'Bearer '+token});
 const data=JSON.parse(raw);assert.equal(data.success,true);return data.result;
}
function save(file,data,owner){const fd=fs.openSync(file,'wx',0o600);try{if(owner)fs.fchownSync(fd,owner.uid,owner.gid);fs.writeFileSync(fd,JSON.stringify(data,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
export async function main(){
 assert.equal(process.getuid(),0);assert.deepEqual(process.argv.slice(2),['--reconcile-exact-and-publish-authorized']);
 const root='/opt/parley-stats-publication',state=fs.realpathSync('/var/lib/parley-stats-publication');
 const stage='/opt/parley-interface-stage-'+pinned.release.slice(0,16),archive='/opt/parley-interface-preinstall-'+pinned.release.slice(0,16);
 const installer='/opt/parley-campaign-ui-installer-20261205.py';
 const timers=['parley-stats-publication.timer','parley-monitor.timer'];
 const prior=Object.fromEntries(timers.map(t=>[t,run(['systemctl','is-active','--quiet',t],false).status===0]));
 for(const t of timers)run(['systemctl','stop',t]);
 let stateChanged=false,locked=false,lock;
 try{
  for(const t of ['parley-stats-publication.service','parley-monitor.service']) assert.notEqual(run(['systemctl','is-active','--quiet',t],false).status,0,'Service still running');
  lock=fs.openSync(path.join(state,'publisher.lock'),'wx',0o600);locked=true;
  const pendingRaw=fs.readFileSync(path.join(state,'pending.json')),pending=JSON.parse(pendingRaw);
  const previous=JSON.parse(fs.readFileSync(path.join(state,'last-success.json')));
  const stats=JSON.parse(fs.readFileSync('/var/lib/parley-business/stats.json'));
  const deployment=checkRecords(pending,previous,await provider(),Math.floor(Date.now()/1000),stats);
  const site=path.join(state,pending.candidateDirectory);
  const manifest=JSON.parse(fs.readFileSync(path.join(site,'release-manifest.json')));
  const baseline=JSON.parse(fs.readFileSync(path.join(root,'site/release-manifest.json')));
  assert.equal(manifest.frontendSourceSha256,pinned.frontend);assert.equal(baseline.frontendSourceSha256,pinned.frontend);
  assert.deepEqual(Object.keys(manifest.files).sort(),Object.keys(baseline.files).sort());
  for(const [name,meta] of Object.entries(manifest.files)){
   assert.ok(!path.isAbsolute(name)&&name.split('/').every(p=>p&&!p.startsWith('.')));
   const file=path.join(site,name);assert.equal(fs.lstatSync(file).isSymbolicLink(),false);
   assert.equal(sha(fs.readFileSync(file)),meta.sha256);
   if(name!=='stats.json')assert.deepEqual(meta,baseline.files[name]);
  }
  const publicHashes={};
  for(const name of ['stats.json','release-manifest.json']){
   const remote=await request(pinned.origin+'/'+name+'?reconcile='+pinned.digest);
   assert.deepEqual(remote,fs.readFileSync(path.join(site,name)),'Exact public readback mismatch');publicHashes[name]=sha(remote);
  }
  assert.equal(sha(fs.readFileSync(installer)),pinned.installer);
  assert.ok(fs.existsSync(stage+'/new/site')&&!fs.existsSync(stage+'/previous')&&!fs.existsSync(archive),'Failed preinstall stage must be intact');
  assert.equal(sha(fs.readFileSync(stage+'/release.json')),pinned.release);
  const index=JSON.parse(fs.readFileSync(stage+'/release.json'));
  for(const [name,digest] of Object.entries(index.files))assert.equal(sha(fs.readFileSync(stage+'/new/'+name)),digest);
  for(const [name,digest] of Object.entries(index.previousRuntime))assert.equal(sha(fs.readFileSync(root+'/'+name)),digest);
  const pendingArchive=path.join(state,'reconciled-pending-campaign-20261205.json');assert.ok(!fs.existsSync(pendingArchive));
  const evidence={status:'old-publication-exact-readback-reconciled',observedAt:Math.floor(Date.now()/1000),publicationDigest:pinned.digest,deploymentId:deployment.id,deploymentCreatedOn:deployment.created_on,pendingSha256:sha(pendingRaw),publicHashes,newDeploymentsSent:0,walletAccess:false};
  const owner=fs.statSync(path.join(state,'last-success.json'));
  const success={...pending,status:'published-and-readback-verified-after-manual-reconciliation',publicUpload:true,verifiedAt:evidence.observedAt,deploymentId:deployment.id};delete success.candidateDirectory;
  save(path.join(state,'campaign-reconciliation-20261205.json'),evidence,owner);
  save(path.join(state,'success-reconciled-campaign-20261205.json'),success,owner);
  const temp=path.join(state,'last-success-reconciled-campaign-20261205.tmp');save(temp,success,owner);
  stateChanged=true;
  fs.renameSync(temp,path.join(state,'last-success.json'));
  fs.renameSync(path.join(state,'pending.json'),pendingArchive);
  fs.renameSync(stage,archive);
  const dir=fs.openSync(state,'r');fs.fsyncSync(dir);fs.closeSync(dir);
  fs.closeSync(lock);fs.unlinkSync(path.join(state,'publisher.lock'));locked=false;
  console.log(JSON.stringify(evidence));
  const installed=run(['/usr/bin/python3','-I','-B',installer,'--install-authorized-ui',pinned.commit,pinned.release],false);
  if(installed.stdout)process.stdout.write(installed.stdout);
  assert.equal(installed.status,0,'Pinned installer stopped; inspect staging before retry');
  const activation=JSON.parse(fs.readFileSync(stage+'/activation.json'));
  assert.equal(activation.status,'published-ui-and-restored-statistics-timer');
  for(const t of timers)if(prior[t])run(['systemctl','start',t]);
  const result={...activation,oldPublicationReconciled:true,preservedPendingArchive:path.basename(pendingArchive),timers:Object.fromEntries(timers.map(t=>[t,run(['systemctl','is-active','--quiet',t],false).status===0])),walletAccess:false,transactions:0,dnsChanged:false};
  save(stage+'/campaign-activation.json',result);console.log(JSON.stringify(result));
 }catch(error){
  if(!stateChanged)for(const t of timers)if(prior[t])run(['systemctl','start',t],false);
  console.log(JSON.stringify({status:'stopped-for-reconciliation',stateChanged,automaticRetry:false,reason:error.message}));process.exitCode=1;
 }finally{if(locked){fs.closeSync(lock);fs.unlinkSync(path.join(state,'publisher.lock'));}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
