// Isolated browser regression checks. Synthetic RPC fixtures never become public evidence.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { decodeFunctionData, encodeFunctionResult } from 'viem';
import { staticHandler } from '../serve.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('/Users/lyh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = path.resolve(root, '../deployments/campaign-history-20261206');
fs.mkdirSync(evidence, { recursive: true });
const abi = JSON.parse(fs.readFileSync(path.join(root, 'src/abi.json')));
const archive = JSON.parse(fs.readFileSync(path.join(root, 'site/campaign/history.json')));
const server = http.createServer(staticHandler);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = process.env.PARLEY_HISTORY_ORIGIN || `http://127.0.0.1:${server.address().port}`;
const localOrigin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const report = { origin: base, rpc: 'synthetic read-only regression fixtures; canonical evidence captured independently', cases: [] };
try {
  for (const [route, width, en, failed] of [['/',1440,false,false], ['/',390,true,false],
    ['/packets',390,false,false], ['/packets',1440,true,false], ['/',390,false,true], ['/packets',390,true,true],
    ['/campaign/p/1',1440,false,false]]) {
    const context = await browser.newContext({ viewport: { width, height: 950 } });
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin === base || url.origin === localOrigin) return route.continue();
      if (request.method() !== 'POST' || failed) return route.abort();
      const body = request.postDataJSON();
      const respond = item => {
        let result = '0x0';
        if (item.method === 'eth_chainId') result = '0x38';
        else if (item.method === 'eth_blockNumber') result = '0x' + archive.verification.blockNumber.toString(16);
        else if (item.method === 'eth_call') {
          const call = decodeFunctionData({ abi, data: item.params[0].data });
          let value;
          switch (call.functionName) {
            case 'packetCount': value = item.params[0].to.toLowerCase() === archive.contract ? 1n : 0n; break;
            case 'packets': value = ['0x'+'1'.repeat(40),1797077470,66,66,false,1339235229013041n,0n]; break;
            case 'packetMemo': value = 'Browser fixture memo'; break;
            case 'memberCount': case 'mailCount': value = 0n; break;
            default: throw new Error('Unexpected RPC fixture: '+call.functionName);
          }
          result = encodeFunctionResult({ abi, functionName: call.functionName, result: value });
        } else throw new Error('Unexpected RPC method: '+item.method);
        return { jsonrpc: '2.0', id: item.id, result };
      };
      // Registry handle lookup has a different ABI; keep it explicitly synthetic.
      const handle = { type: 'function', name: 'handleOf', stateMutability: 'view', inputs: [{type:'address',name:'owner'}], outputs: [{type:'string',name:''}] };
      const run = item => item.method === 'eth_call' && item.params[0].to.toLowerCase() !== archive.contract &&
        !['0x374499188212a01e3614bc58afe7f71f03a3d22e'].includes(item.params[0].to.toLowerCase())
        ? { jsonrpc:'2.0',id:item.id,result:encodeFunctionResult({abi:[handle],functionName:'handleOf',result:'btc123456'}) } : respond(item);
      await route.fulfill({ status: 200, contentType:'application/json', body: JSON.stringify(Array.isArray(body) ? body.map(run) : run(body)) });
    });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(base+route+(en?'?lang=en':''));
    const history = page.locator('.campaign-history[data-status=completed]');
    await history.waitFor();
    assert.equal(await history.locator('.history-metrics strong').allTextContents().then(values => values.join('/')), '66/66/0');
    assert.equal(await history.locator('.history-receipt').count(), 66);
    assert.equal(await history.locator('button').count(), 0);
    assert.ok((await history.textContent()).includes(en?'independent people':'独立真人'));
    await history.locator('summary').click();
    assert.equal(await history.locator('.history-receipt a').count(), 66);
    assert.equal(await history.locator('.history-receipt a').first().getAttribute('href'), 'https://bscscan.com/tx/'+archive.claims[0].transactionHash);
    assert.equal(await history.locator('.history-receipt a').last().getAttribute('href'), 'https://bscscan.com/tx/'+archive.claims.at(-1).transactionHash);
    await history.scrollIntoViewIfNeeded();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'No horizontal overflow');
    assert.equal(await history.locator('summary').isVisible(), true);
    assert.equal(await page.locator('.showcase .campaign-history').count(), 0);
    if (!failed) await page.locator('.live-region').waitFor();
    await page.screenshot({ path:path.join(evidence,`history-${report.cases.length}.png`),fullPage:false });
    // RPC-outage scenarios intentionally throw at the old active-data boundary, never invent a history.
    if (!failed) assert.deepEqual(errors, []);
    report.cases.push({route,width,en,rpcUnavailable:failed,verifiedRows:66,noClaimAction:true,overflow:false});
    await context.close();
  }
  const context = await browser.newContext();
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/campaign/history.json') return route.fulfill({json:{...archive,claimed:65}});
    return url.origin === base ? route.continue() : route.abort();
  });
  const page = await context.newPage(); await page.goto(base+'/packets');
  await page.getByText('活动历史核验数据暂时无法读取', {exact:false}).waitFor();
  assert.equal(await page.locator('.campaign-history[data-status=completed]').count(),0);
  report.invalidEvidenceRejected = true;
  await context.close();
  fs.writeFileSync(path.join(evidence, process.env.PARLEY_HISTORY_ORIGIN ? 'public-browser.json' : 'local-browser.json'), JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
