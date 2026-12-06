// Exact history-publication activation. No wallet, DNS, business-policy or secret export.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
export const pinned = Object.freeze({
  origin: 'https://parley-staging.pages.dev',
  release: '40305bce2f6ff444e55e655db8b8920e23671a56e66ee1a89b18541e74419003',
  frontend: '36b41a456444d4edd4538121d1ea2889018dc2cb5ef54903948b298177fd63fb',
  history: '525cfebb06224268a308c035f78d8729baf4eb6c6cd01f2a1104b4342d84b8ea',
  installer: '3e3b26f70928c6ffda3bd057fdde47a58b1f1b8956f3ee891fbad01f87bba6d8',
  oldPending: 'a6bfadf61b28620de7ecbbfc3841ac7a32ad710cfe068d18c15fdb662ded9724',
  oldDeployment: 'bceaabec-636c-465e-ad6b-0a5afab2b221',
  oldFrontend: '4e8a80c731693722f23792a7707599d3d99ec94672e6886eb765f4038ca2db25',
  oldRuntime: { 'publisher.mjs':'d3ccea74a40c9409f718cbfc3b9ba51216b1f95aa6579d46c5da139174034a7a',
    'formal-monitor.mjs':'be6f2e102949ae559eb95f01b36860e45ceb7feb991940706fb02fbe28f84606' },
});
const sha = raw => createHash('sha256').update(raw).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file));
function run(args, check = true) {
  const result = spawnSync(args[0], args.slice(1), { encoding:'utf8', timeout:360000, maxBuffer:1048576 });
  if (check) assert.equal(result.status, 0, 'Command failed: '+args[0]);
  return result;
}
const active = unit => run(['systemctl','is-active','--quiet',unit],false).status === 0;
async function download(url, headers = {}, max = 20*1024*1024, expectedStatus = 200) {
  let response;
  try { response = await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(60000),cache:'no-store'}); }
  catch(error) { throw Error('Read failed '+new URL(url).pathname+': '+(error.cause?.message||error.message)); }
  assert.equal(response.status,expectedStatus,'Unexpected download/readback response: '+new URL(url).pathname);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.length>0 && bytes.length<=max); return bytes;
}
export function publicArtifactRequest(name, nonce) {
  safeName(name); assert.match(nonce,/^[a-f0-9-]{36}$/);
  // Pages canonicalizes HTML filenames. Verify their actual served surfaces,
  // retaining redirect:error and exact bytes rather than following redirects.
  if(name==='index.html')return {url:pinned.origin+'/?history-readback='+nonce,status:200};
  if(name==='404.html')return {url:pinned.origin+'/history-missing-'+nonce,status:404};
  return {url:pinned.origin+'/'+name+'?history-readback='+nonce,status:200};
}
function safeName(name) {
  assert.ok(/^[A-Za-z0-9_./-]+$/.test(name) && !path.isAbsolute(name) && name.split('/').every(p=>p&&!p.startsWith('.')));
}
export function checkPending(pending, deployments) {
  assert.equal(pending.publicationDigest,pinned.oldPending);
  assert.equal(pending.chainId,56); assert.equal(pending.contract,'0x374499188212a01e3614bc58afe7f71f03a3d22e');
  assert.equal(pending.origin,pinned.origin); assert.equal(pending.project,'parley-staging');
  assert.match(pending.candidateDirectory,/^candidate-[a-f0-9-]{36}$/);
  const later = deployments.filter(d => Date.parse(d.created_on)/1000 >= pending.checkedAt);
  assert.equal(later.length,1,'Ambiguous old publication');
  const d=later[0]; assert.equal(d.id,pinned.oldDeployment);
  assert.equal(d.environment,'production'); assert.equal(d.latest_stage?.name,'deploy'); assert.equal(d.latest_stage?.status,'success');
  return d;
}
export function checkPublished(success, manifest, pendingExists, startedAt) {
  assert.equal(pendingExists,false,'New publication unresolved; do not retry');
  assert.equal(success.status,'published-and-readback-verified');
  assert.ok(success.checkedAt>=startedAt && success.publicUpload===true);
  assert.equal(manifest.frontendSourceSha256,pinned.frontend);
  assert.equal(manifest.files['campaign/history.json'].sha256,pinned.history);
}
function saveExclusive(file,value,owner) {
  const fd=fs.openSync(file,'wx',0o600);
  try { if(owner)fs.fchownSync(fd,owner.uid,owner.gid); fs.writeFileSync(fd,JSON.stringify(value,null,2)+'\n');fs.fsyncSync(fd); }
  finally {fs.closeSync(fd);}
}
async function publicReadback(directory, expectedFrontend) {
  const local=read(path.join(directory,'release-manifest.json'));
  assert.equal(local.frontendSourceSha256,expectedFrontend);
  const publicBytes=await download(pinned.origin+'/release-manifest.json?history-readback='+randomUUID());
  assert.deepEqual(publicBytes,fs.readFileSync(path.join(directory,'release-manifest.json')));
  for(const [name,meta] of Object.entries(local.files)) {
    safeName(name); const file=path.join(directory,name);
    assert.equal(fs.lstatSync(file).isSymbolicLink(),false);assert.equal(sha(fs.readFileSync(file)),meta.sha256);
    if(['_headers','_redirects'].includes(name))continue;
    const request=publicArtifactRequest(name,randomUUID());
    assert.equal(sha(await download(request.url,{},20*1024*1024,request.status)),meta.sha256,'Public artifact mismatch: '+name);
  }
  return local;
}
export async function main() {
  assert.equal(process.getuid(),0);
  const [consent,commit] = process.argv.slice(2);
  assert.equal(consent,'--activate-authorized-history'); assert.match(commit,/^[a-f0-9]{40}$/);
  const root='/opt/parley-stats-publication',state=fs.realpathSync('/var/lib/parley-stats-publication');
  assert.equal(state,'/var/lib/private/parley-stats-publication','Unexpected systemd private state directory');
  for(const [name,digest] of Object.entries(pinned.oldRuntime))assert.equal(sha(fs.readFileSync(path.join(root,name))),digest,'Installed runtime drift');
  const base=`https://raw.githubusercontent.com/0xCaptain888/parley/${commit}/interface/`;
  const installer=await download(base+'publication/install.py'); assert.equal(sha(installer),pinned.installer);
  const releaseBytes=await download(base+'publication/release.json');assert.equal(sha(releaseBytes),pinned.release);
  const release=JSON.parse(releaseBytes);assert.deepEqual(release.previousRuntime,pinned.oldRuntime);
  const installerFile='/opt/parley-history-installer-'+pinned.release.slice(0,16)+'.py';
  if(fs.existsSync(installerFile)) {
    assert.equal(fs.lstatSync(installerFile).isSymbolicLink(),false);
    assert.equal(sha(fs.readFileSync(installerFile)),pinned.installer,'Existing installer mismatch');
  } else fs.writeFileSync(installerFile,installer,{flag:'wx',mode:0o600});
  const timers=['parley-stats-publication.timer','parley-monitor.timer'],prior=Object.fromEntries(timers.map(t=>[t,active(t)]));
  let lock,locked=false,installationStarted=false;
  const began=Math.floor(Date.now()/1000);
  try {
    for(const t of timers)run(['systemctl','stop',t]);
    for(let i=0;i<90 && ['parley-stats-publication.service','parley-monitor.service'].some(active);i++)await new Promise(r=>setTimeout(r,2000));
    assert.ok(!['parley-stats-publication.service','parley-monitor.service'].some(active),'Service still active');
    lock=fs.openSync(path.join(state,'publisher.lock'),'wx',0o600);locked=true;
    const pending=read(path.join(state,'pending.json'));
    const token=fs.readFileSync('/etc/parley-stats-publication/cloudflare-token','utf8').trim();
    const provider=JSON.parse(await download('https://api.cloudflare.com/client/v4/accounts/1d467133217d2828cc677d7e8b5d1306/pages/projects/parley-staging/deployments?per_page=10',{Authorization:'Bearer '+token}));
    assert.equal(provider.success,true);
    const deployment=checkPending(pending,provider.result);
    const candidate=path.join(state,pending.candidateDirectory);
    assert.equal(fs.realpathSync(candidate),candidate);
    await publicReadback(candidate,pinned.oldFrontend);
    const owner=fs.statSync(path.join(state,'last-success.json'));
    const success={...pending,status:'published-and-readback-verified-after-exact-reconciliation',publicUpload:true,
      verifiedAt:Math.floor(Date.now()/1000),deploymentId:deployment.id};delete success.candidateDirectory;
    const evidence={status:'old-publication-exact-readback-reconciled',publicationDigest:pending.publicationDigest,
      deploymentId:deployment.id,observedAt:success.verifiedAt,newDeploymentsSent:0,monitorWarningsCleared:false};
    saveExclusive(path.join(state,'history-old-publication-reconciled-20261206.json'),evidence,owner);
    const temp=path.join(state,'history-last-success-'+randomUUID()+'.tmp');saveExclusive(temp,success,owner);
    fs.renameSync(temp,path.join(state,'last-success.json'));
    fs.renameSync(path.join(state,'pending.json'),path.join(state,'history-reconciled-pending-20261206.json'));
    fs.closeSync(lock);fs.unlinkSync(path.join(state,'publisher.lock'));locked=false;
    console.log(JSON.stringify(evidence));
    // Restore original timer state for the existing installer to capture and manage.
    for(const t of timers)if(prior[t])run(['systemctl','start',t]);
    installationStarted=true;
    const installed=run(['/usr/bin/python3','-I','-B',installerFile,'--install-authorized-ui',commit,pinned.release],false);
    if(installed.stdout)process.stdout.write(installed.stdout);
    const last=read(path.join(state,'last-success.json'));
    // Compare immutable uploaded inventory, not the stale baseline statistics.
    const baseline=read(path.join(root,'site/release-manifest.json'));
    checkPublished(last,baseline,fs.existsSync(path.join(state,'pending.json')),began);
    for(const [name,digest] of Object.entries(release.files)) {
      if(name==='site/stats.json'||name==='site/release-manifest.json')continue;
      assert.equal(sha(fs.readFileSync(path.join(root,name))),digest,'Installed new release mismatch');
    }
    const remote=JSON.parse(await download(pinned.origin+'/release-manifest.json?history-final='+randomUUID()));
    assert.equal(remote.frontendSourceSha256,pinned.frontend);
    for(const [name,meta] of Object.entries(baseline.files))if(name!=='stats.json')assert.deepEqual(remote.files[name],meta);
    assert.equal(sha(await download(pinned.origin+'/campaign/history.json?history-final='+randomUUID())),pinned.history);
    // The old monitor may fail independently. Retain its actual result, never mark it passed.
    const monitor=read('/var/lib/parley-monitor/formal-latest.json');
    for(const t of timers)if(prior[t])run(['systemctl','start',t]);
    const report={status:'history-published-and-readback-verified',observedAt:Math.floor(Date.now()/1000),commit,
      releaseIndexSha256:pinned.release,frontendSourceSha256:pinned.frontend,historySha256:pinned.history,
      installerExit:installed.status,formalHostingMonitorStatus:monitor.hosting?.status,
      businessWarningCodes:(monitor.health?.checks||[]).map(item=>item.code),
      continuousHealthyAcceptancePassed:false,timers:Object.fromEntries(timers.map(t=>[t,active(t)])),
      pendingPublication:false,walletAccess:false,transactions:0,dnsChanged:false};
    saveExclusive(path.join(state,'history-activation-20261206.json'),report,owner);console.log(JSON.stringify(report));
  } catch(error) {
    if(!installationStarted)for(const t of timers)if(prior[t])run(['systemctl','start',t],false);
    console.log(JSON.stringify({status:'stopped-for-exact-reconciliation',installationStarted,reason:error.message,automaticRetry:false}));
    process.exitCode=1;
  } finally {if(locked){fs.closeSync(lock);fs.unlinkSync(path.join(state,'publisher.lock'));}}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await main();
