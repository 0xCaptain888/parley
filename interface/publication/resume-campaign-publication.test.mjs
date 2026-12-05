import test from 'node:test';import assert from 'node:assert/strict';import {publicDirectories}from './resume-campaign-publication.mjs';
test('only public inventory ancestors selected, never sibling state or credentials',()=>assert.deepEqual(publicDirectories(['index.html','assets/chunks/a.js','campaign/skill/parley.mjs']),['','assets','campaign','assets/chunks','campaign/skill']));
test('private, absolute and traversal paths refused',()=>{for(const n of ['../secret','/var/lib/keys.json','.env','campaign/.env','a//b','a/../b','a\\b'])assert.throws(()=>publicDirectories([n]));});
