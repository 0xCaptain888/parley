// Recompile public standard JSON and optionally compare read-only mainnet data.
// No wallet, private key, signing, broadcast or explorer write APIs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const require=createRequire(path.join(root,'interface/package.json'));
const {decodeAbiParameters,encodeAbiParameters,parseAbiParameters,keccak256,getCreate2Address,createPublicClient,http}=require('viem');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p)));
const sha=s=>createHash('sha256').update(s).digest('hex');
const bundle=read('deployments/campaign-20261205/new-contract-source-verification-bundle.json');
const previous=read('deployments/campaign-20261205/deployment-verification.json');
const dest=path.join(root,'deployments/submission-20261206');
const compiler=process.argv[process.argv.indexOf('--compiler')+1];
assert.ok(process.argv.includes('--compiler')&&compiler,'Provide --compiler /path/to/solc-0.8.24');
const version=spawnSync(compiler,['--version'],{encoding:'utf8'});
assert.equal(version.status,0,version.stderr);assert.ok(version.stdout.includes(bundle.compiler.slice(1)),'Wrong compiler');
const standard=JSON.stringify(bundle.standardInput,null,2)+'\n';
assert.equal(bundle.standardInput.sources['contracts/Parley.sol'].content,fs.readFileSync(path.join(root,'contracts/contracts/Parley.sol'),'utf8'));
const compile=spawnSync(compiler,['--standard-json'],{input:standard,encoding:'utf8',maxBuffer:20*1024*1024});
assert.equal(compile.status,0,compile.stderr);
const output=JSON.parse(compile.stdout);assert.deepEqual((output.errors||[]).filter(x=>x.severity==='error'),[]);
const artifact=output.contracts['contracts/Parley.sol'].Parley;
const argsHex=bundle.constructorArguments.replace(/^0x/,'');
const types=parseAbiParameters('address,address,uint64,uint64,uint128,address[],uint256[]');
const args=decodeAbiParameters(types,'0x'+argsHex);
assert.equal(encodeAbiParameters(types,args).slice(2),argsHex,'Constructor encoding not canonical');
const values={REGISTRY:args[0],GUARDIAN:args[1],DEFAULT_POSTAGE:args[2],MAX_POSTAGE:args[3],MIN_SHARE:args[4]};
const astNames={};
function walk(x){if(!x||typeof x!=='object')return;if(x.nodeType==='VariableDeclaration'&&x.mutability==='immutable')astNames[x.id]=x.name;for(const v of Object.values(x))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);}
walk(output.sources['contracts/Parley.sol'].ast);
let runtime=artifact.evm.deployedBytecode.object;
const patched=[];
for(const [id,refs]of Object.entries(artifact.evm.deployedBytecode.immutableReferences)){
 const name=astNames[id];assert.ok(Object.hasOwn(values,name),'Unknown immutable '+name);
 const value=BigInt(values[name]).toString(16).padStart(64,'0');
 for(const r of refs){assert.equal(r.length,32);const start=r.start*2;runtime=runtime.slice(0,start)+value+runtime.slice(start+64);}
 patched.push(name);
}
assert.deepEqual(patched.sort(),Object.keys(values).sort());
const creation='0x'+artifact.evm.bytecode.object+argsHex;
const runtimeHash=keccak256('0x'+runtime);
assert.equal(runtimeHash,previous.expectedRuntimeKeccak256,'Compiled runtime differs from archived mainnet hash');
const archive=read('interface/site/campaign/history.json');
const start=Date.parse('2026-11-18T16:00:00+08:00')/1000,end=Date.parse('2026-12-09T16:00:00+08:00')/1000;
assert.ok(archive.claims.every(c=>c.timestamp>=start&&c.timestamp<=end));
const report={schemaVersion:1,checkedAt:new Date().toISOString(),status:'offline-compiler-archive-match',chainId:56,contract:bundle.address,compiler:bundle.compiler,contractName:bundle.contractName,optimizer:bundle.standardInput.settings.optimizer,evmVersion:bundle.standardInput.settings.evmVersion,sourceFiles:Object.keys(bundle.standardInput.sources).length,standardInputSha256:sha(standard),constructorArgumentsSha256:sha(argsHex+'\n'),creationKeccak256:keccak256(creation),patchedRuntimeKeccak256:runtimeHash,immutableFieldsChecked:patched,constructorArgumentsCanonical:true,repositoryContractSourceMatches:true,archivedRuntimeHashMatches:true,all66ClaimTimestampsWithinSubmissionWindow:true,archiveSha256:sha(fs.readFileSync(path.join(root,'interface/site/campaign/history.json'))),rpcChecks:[],walletAccess:false,newTransactions:0,explorerVerificationSubmitted:false,independentSecurityAudit:false,competitionEligibilityVerified:false};
if(process.argv.includes('--rpc')){
 for(const url of ['https://bsc-rpc.publicnode.com','https://bsc-dataseed.binance.org']){
  const client=createPublicClient({transport:http(url,{timeout:30000,retryCount:1})});
  assert.equal(await client.getChainId(),56);
  const head=await client.getBlockNumber(),blockNumber=head-64n;
  const block=await client.getBlock({blockNumber});
  const [code,tx,receipt]=await Promise.all([client.getCode({address:bundle.address,blockNumber}),client.getTransaction({hash:bundle.deploymentTransaction}),client.getTransactionReceipt({hash:bundle.deploymentTransaction})]);
  assert.equal(keccak256(code),runtimeHash);assert.equal(receipt.status,'success');
  assert.equal(Number(receipt.blockNumber),bundle.deploymentBlock);assert.equal(tx.value,0n);
  assert.equal(tx.to.toLowerCase(),'0x4e59b44847b379578588920ca78fbf26c0b4956c');
  assert.equal(tx.input.slice(66),creation.slice(2),'Factory init code mismatch');
  assert.equal(getCreate2Address({from:tx.to,salt:tx.input.slice(0,66),bytecodeHash:keccak256(creation)}).toLowerCase(),bundle.address);
  assert.equal((await client.getBlock({blockNumber})).hash,block.hash);
  report.rpcChecks.push({provider:new URL(url).origin,block:Number(blockNumber),blockHash:block.hash,confirmations:64,compiledRuntimeEqualsChain:true,factoryCreationInputEqualsCompilerAndConstructor:true,create2AddressMatches:true,deploymentReceiptSuccessful:true});
 }
 report.status='compiler-and-two-provider-chain-match';
}
fs.mkdirSync(dest,{recursive:true});
fs.writeFileSync(path.join(dest,'standard-input.json'),standard);
fs.writeFileSync(path.join(dest,'constructor-arguments.txt'),argsHex+'\n');
fs.writeFileSync(path.join(dest,'source-consistency.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
