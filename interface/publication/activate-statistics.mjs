// One explicit, digest-pinned statistics-page publication. No wallet or DNS access.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import{createHash,randomUUID}from'node:crypto';import{spawnSync}from'node:child_process';import{pathToFileURL}from'node:url';
export const pinned=Object.freeze({release:'8d8e7c2c23302e62e5d7aa542fbfcf512f3a64e164091599e20bb97e19dda394',frontend:'f63de56dfa49409e53ba0ba22c4745ed8feee02414a4b380b2e1d207d981b5ff',history:'525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea',installer:'3e3b26f70928c6ffda3bd057fdde47a58b1f1b8956f3ee891fbad01f87bba6d8',origin:'https://parley-staging.pages.dev'});
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p));
const run=args=>spawnSync(args[0],args.slice(1),{encoding:'utf8',timeout:360000,maxBuffer:1048576});
const active=t=>run(['systemctl','is-active','--quiet',t]).status===0;
async function download(url){const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)});assert.equal(r.status,200);const b=Buffer.from(await r.arrayBuffer());assert.ok(b.length>0&&b.length<=20*1024*1024);return b;}
export function checkActivation(last,manifest,pending,started){
 assert.equal(pending,false,'Unresolved upload; do not retry');assert.equal(last.status,'published-and-readback-verified');assert.equal(last.publicUpload,true);assert.ok(last.checkedAt>=started,'Stale upload receipt');
 assert.equal(manifest.frontendSourceSha256,pinned.frontend);assert.equal(manifest.files['campaign/history.json'].sha256,pinned.history);
}
export async function main(){
 assert.equal(process.getuid(),0);const[consent,commit]=process.argv.slice(2);assert.equal(consent,'--publish-authorized-statistics');assert.match(commit,/^[a-f0-9]{40}$/);
 const root='/opt/parley-stats-publication',state=fs.realpathSync('/var/lib/parley-stats-publication');assert.equal(state,'/var/lib/private/parley-stats-publication');
 const base=`https://raw.githubusercontent.com/0xCaptain888/parley/${commit}/interface/`;
 const raw=await download(base+'publication/release.json');assert.equal(sha(raw),pinned.release);const release=JSON.parse(raw);
 for(const[n,d]of Object.entries(release.previousRuntime))assert.equal(sha(fs.readFileSync(path.join(root,n))),d,'Installed runtime drift');
 const installer=await download(base+'publication/install.py');assert.equal(sha(installer),pinned.installer);
 const file='/opt/parley-statistics-installer-'+pinned.release.slice(0,16)+'.py';if(fs.existsSync(file)){assert.equal(fs.lstatSync(file).isSymbolicLink(),false);assert.equal(sha(fs.readFileSync(file)),pinned.installer);}else fs.writeFileSync(file,installer,{flag:'wx',mode:0o600});
 const timers=['parley-stats-publication.timer','parley-monitor.timer'],prior=Object.fromEntries(timers.map(t=>[t,active(t)])),started=Math.floor(Date.now()/1000);let installing=false;
 try{
  for(const t of timers)assert.equal(run(['systemctl','stop',t]).status,0);
  for(let i=0;i<120&&['parley-stats-publication.service','parley-monitor.service'].some(active);i++)await new Promise(r=>setTimeout(r,2000));
  assert.ok(!['parley-stats-publication.service','parley-monitor.service'].some(active),'Active service; stopped before install');
  assert.equal(fs.existsSync(path.join(state,'pending.json')),false,'Existing pending upload needs exact reconciliation first');assert.equal(fs.existsSync(path.join(state,'publisher.lock')),false,'Existing publisher lock');
  installing=true;
  const result=run(['/usr/bin/python3','-I','-B',file,'--install-authorized-ui',commit,pinned.release]);if(result.stdout)process.stdout.write(result.stdout);
  const baseline=read(path.join(root,'site/release-manifest.json')),last=read(path.join(state,'last-success.json'));
  checkActivation(last,baseline,fs.existsSync(path.join(state,'pending.json')),started);
  for(const[n,d]of Object.entries(release.files))if(!['site/stats.json','site/release-manifest.json'].includes(n))assert.equal(sha(fs.readFileSync(path.join(root,n))),d,'Installed artifact drift');
  const remote=JSON.parse(await download(pinned.origin+'/release-manifest.json?stats-final='+randomUUID()));checkActivation(last,remote,false,started);
  for(const[n,m]of Object.entries(baseline.files))if(n!=='stats.json')assert.deepEqual(remote.files[n],m);
  for(const n of ['assets/app.js','surfaces.css','campaign/history.json'])assert.equal(sha(await download(pinned.origin+'/'+n+'?stats-final='+randomUUID())),baseline.files[n].sha256);
  for(const t of timers)if(prior[t])assert.equal(run(['systemctl','start',t]).status,0);
  const monitor=read('/var/lib/parley-monitor/formal-latest.json');
  const report={status:'statistics-campaign-published-and-readback-verified',commit,observedAt:Math.floor(Date.now()/1000),releaseIndexSha256:pinned.release,frontendSourceSha256:pinned.frontend,installerExit:result.status,formalHostingMonitorStatus:monitor.hosting?.status,warningCodes:(monitor.health?.checks||[]).map(c=>c.code),continuousHealthyAcceptancePassed:false,timers:Object.fromEntries(timers.map(t=>[t,active(t)])),pendingPublication:false,walletAccess:false,transactions:0,dnsChanged:false};
  fs.writeFileSync(path.join(state,'statistics-campaign-activation-20261206.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(report));
 }catch(e){if(!installing)for(const t of timers)if(prior[t])run(['systemctl','start',t]);console.log(JSON.stringify({status:'stopped-for-reconciliation',installing,reason:e.message,automaticRetry:false}));process.exitCode=1;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
