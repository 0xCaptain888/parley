import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
export function publicDirectories(names){
 const dirs=new Set(['']);
 for(const name of names){assert.ok(/^[A-Za-z0-9_./-]+$/.test(name)&&!name.startsWith('/')&&name.split('/').every(p=>p&&!p.startsWith('.')));let p=path.posix.dirname(name);while(p!=='.'){dirs.add(p);p=path.posix.dirname(p);}}
 return [...dirs].sort((a,b)=>a.length-b.length);
}
const sha=raw=>createHash('sha256').update(raw).digest('hex');
function run(args,check=true){const result=spawnSync(args[0],args.slice(1),{encoding:'utf8',timeout:300000,maxBuffer:1048576});if(check)assert.equal(result.status,0,'Command failed: '+args[0]);return result;}
async function read(name){const r=await fetch('https://parley-staging.pages.dev/'+name+'?campaign='+Date.now(),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});assert.equal(r.status,200,name);const b=Buffer.from(await r.arrayBuffer());assert.ok(b.length<=20*1024*1024);return b;}
export async function main(){
 assert.equal(process.getuid(),0);assert.deepEqual(process.argv.slice(2),['--repair-public-directories-and-publish-authorized']);
 const root='/opt/parley-stats-publication',site=root+'/site',state=fs.realpathSync('/var/lib/parley-stats-publication');
 const stage='/opt/parley-interface-stage-6a7d6c246f6ef54b';
 const raw=fs.readFileSync(stage+'/release.json');assert.equal(sha(raw),'6a7d6c246f6ef54bc9a6d73b4bf004150f2df07f614c25c1bc81bd3dc187a953');const release=JSON.parse(raw);
 assert.ok(!fs.existsSync(state+'/pending.json')&&!fs.existsSync(state+'/publisher.lock'),'Never retry unresolved publication');
 assert.equal(JSON.parse(fs.readFileSync(state+'/campaign-reconciliation-20261205.json')).publicationDigest,'faeeba070fd1dbb588c3cc608d8c568f08876ee4b608d974ba40c5061655f921');
 for(const [name,digest]of Object.entries(release.files)){const file=root+'/'+name;assert.ok(!fs.lstatSync(file).isSymbolicLink());assert.equal(sha(fs.readFileSync(file)),digest,name);}
 const manifest=JSON.parse(fs.readFileSync(site+'/release-manifest.json'));
 const actual=[];function walk(dir,prefix=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){assert.ok(!e.isSymbolicLink());const n=prefix+e.name;if(e.isDirectory())walk(path.join(dir,e.name),n+'/');else{assert.ok(e.isFile());actual.push(n);}}}walk(site);
 assert.deepEqual(actual.sort(),[...Object.keys(manifest.files),'release-manifest.json'].sort());
 const directories=publicDirectories(actual);const before=[];
 for(const name of directories){const file=path.join(site,name);const s=fs.lstatSync(file);assert.ok(s.isDirectory()&&!s.isSymbolicLink()&&s.uid===0);before.push({name:name||'.',mode:(s.mode&511).toString(8)});}
 const {candidate,canonical}=await import(pathToFileURL(root+'/publisher.mjs'));
 const stats=JSON.parse(fs.readFileSync('/var/lib/parley-business/stats.json'));const previous=JSON.parse(fs.readFileSync(state+'/last-success.json'));
 candidate({baseline:site,stats,previous});await canonical(stats);
 for(const name of directories)fs.chmodSync(path.join(site,name),0o755);
 const published=run(['systemctl','start','parley-stats-publication.service'],false);
 assert.equal(published.status,0,'Publication stopped; inspect before retry');assert.ok(!fs.existsSync(state+'/pending.json'));
 const remote=JSON.parse(await read('release-manifest.json'));
 assert.equal(remote.frontendSourceSha256,manifest.frontendSourceSha256);
 for(const [name,meta]of Object.entries(manifest.files))if(name!=='stats.json'){assert.deepEqual(remote.files[name],meta);if(!name.startsWith('_'))assert.equal(sha(await read(name)),meta.sha256,name);}
 run(['systemctl','start','parley-monitor.service'],false);
 const monitor=JSON.parse(fs.readFileSync('/var/lib/parley-monitor/formal-latest.json'));assert.equal(monitor.hosting.status,'passed','Hosting monitor not passed');
 const timers=['parley-stats-publication.timer','parley-monitor.timer'];for(const t of timers)run(['systemctl','start',t]);
 const report={status:'published-campaign-and-restored-statistics-timers',observedAt:new Date().toISOString(),releaseIndexSha256:sha(raw),frontendSourceSha256:manifest.frontendSourceSha256,publicFiles:Object.keys(manifest.files).length,hostingChecksPassed:monitor.hosting.checks.length,warningCodes:monitor.health.checks.map(c=>c.code),directoryModesBefore:before,publicDirectoriesModeAfter:'755',privatePermissionsChanged:false,timers:Object.fromEntries(timers.map(t=>[t,run(['systemctl','is-active','--quiet',t],false).status===0])),walletAccess:false,transactions:0,dnsChanged:false};
 fs.writeFileSync(stage+'/campaign-final-activation.json',JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(report));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await main();}catch(e){console.log(JSON.stringify({status:'stopped-for-reconciliation',automaticRetry:false,reason:e.message}));process.exitCode=1;}}
