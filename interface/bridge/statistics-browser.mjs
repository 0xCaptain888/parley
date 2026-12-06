// Read-only UI regression with explicitly synthetic original-contract statistics.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';import {createRequire}from'node:module';import{fileURLToPath}from'node:url';
import {staticHandler}from'../serve.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'../deployments/statistics-campaign-20261206');
const require=createRequire(import.meta.url),{chromium}=require('/Users/lyh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const archive=JSON.parse(fs.readFileSync(path.join(root,'site/campaign/history.json'))),baseline=JSON.parse(fs.readFileSync(path.join(root,'site/stats.json')));
const server=http.createServer(staticHandler);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=process.env.PARLEY_STATS_ORIGIN||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});const report={origin:base,originalStatistics:'synthetic read-only fixture, not mainnet verification',campaignArchive:'Existing verified archive; fetched from the actual origin unless the rejection scenario intentionally corrupts it.',cases:[]};
try{
 for(const [width,en,mode]of[[1440,false,'normal'],[390,true,'normal'],[390,false,'original-unavailable'],[1440,true,'campaign-invalid'],[390,false,'original-wrong-contract']]){
  const ctx=await browser.newContext({viewport:{width,height:1000}});let reads=0;const options=[];
  await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();
   if(u.pathname==='/stats.json'){
    reads++;options.push(route.request().headers()['cache-control']||'');
    if(mode==='original-unavailable')return route.fulfill({status:503,body:'unavailable'});
    const stats={...baseline,updatedAt:Math.floor(Date.now()/1000),block:137712738,members:1,contract:mode==='original-wrong-contract'?archive.contract:baseline.contract};
    return route.fulfill({json:stats});
   }
   if(mode==='campaign-invalid'&&u.pathname==='/campaign/history.json')return route.fulfill({json:{...archive,claimed:65}});
   return route.continue();
  });const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/stats'+(en?'?lang=en':''));
  if(mode==='campaign-invalid'){
   await page.getByText('Campaign evidence mismatch. No counts substituted.',{exact:true}).waitFor();assert.equal(await page.locator('.campaign-statistics').count(),0);await page.locator('.network-summary').first().waitFor();
  }else{
   const panel=page.locator('.campaign-statistics');await panel.waitFor();assert.deepEqual(await panel.locator('.campaign-stats-metric strong').allTextContents(),['66','66','66','0']);assert.equal(await panel.locator('.campaign-chart-dot').count(),66);assert.ok((await panel.innerText()).includes(en?'independent people':'独立真人'));
   await panel.locator('summary').click();assert.equal(await panel.locator('.campaign-hourly li').count(),4);
   if(!mode.startsWith('original-'))await page.locator('.network-summary').first().waitFor();
   else await page.getByText('统计尚未生成',{exact:true}).waitFor();
   await panel.scrollIntoViewIfNeeded();
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  assert.equal(await page.locator('.showcase .campaign-statistics').count(),0);
  const before=reads;await page.locator('.statistics-refresh').click();await page.waitForFunction(()=>document.querySelector('#app')?.getAttribute('aria-busy')==='false');assert.ok(reads>before,'manual refresh fetches original data again');
  // Fetch cache mode is asserted directly in unit tests; request interception may omit browser-generated cache headers.

  await page.screenshot({path:path.join(output,'stats-'+report.cases.length+'.png')});
  report.cases.push({width,en,mode,claims:mode==='campaign-invalid'?null:66,manualRefresh:true,horizontalOverflow:false,errors});await ctx.close();
 }
 fs.writeFileSync(path.join(output,process.env.PARLEY_STATS_ORIGIN?'public-browser.json':'local-browser.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
