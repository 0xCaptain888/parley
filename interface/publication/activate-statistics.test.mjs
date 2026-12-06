import test from'node:test';import assert from'node:assert/strict';import{pinned,checkActivation}from'./activate-statistics.mjs';
test('statistics activation only accepts a fresh exact successful upload with no pending state',()=>{
 const last={status:'published-and-readback-verified',publicUpload:true,checkedAt:100},m={frontendSourceSha256:pinned.frontend,files:{'campaign/history.json':{sha256:pinned.history}}};
 checkActivation(last,m,false,99);
 for(const args of [[last,m,true,99],[last,m,false,101],[{...last,publicUpload:false},m,false,99],[{...last,status:'attempt-reserved'},m,false,99],[last,{...m,frontendSourceSha256:'wrong'},false,99],[last,{...m,files:{'campaign/history.json':{sha256:'wrong'}}},false,99]])assert.throws(()=>checkActivation(...args));
});
