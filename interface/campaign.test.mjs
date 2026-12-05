import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { deploymentScope, assertCampaignBinding, validateCampaignConfig, scopedHref, campaignPrompt } from './src/deployment-scope.mjs';
const binding = {
  schemaVersion: 1, status: 'verified', deploymentVerified: true, chainId: 56,
  contract: '0x46e70f71565e7be50f7365c92288844990a22d3a',
  registry: '0x60b9262456de011f7d15a54cdd8c48baaa8b022f',
  deploymentBlock: 123, helperSha256: 'a'.repeat(64),
};
const config = { ...binding, site: 'https://parley-staging.pages.dev/campaign' };
test('ordinary routes retain the original configuration; URL query never selects arbitrary contracts', () => {
  assert.deepEqual(deploymentScope('/p/3'), { campaign: false, route: '/p/3', configUrl: '/config.json', prefix: '' });
  const scope = deploymentScope('/campaign/p/1');
  assert.equal(scope.campaign, true);
  assert.equal(scope.route, '/p/1');
  assert.equal(scope.configUrl, '/campaign/config.json');
  assert.equal(deploymentScope('/campaign/').route, '/packets');
  for (const path of ['/campaign/messages', '/campaign/stats', '/campaign/p/0', '/campaign/p/1/evil'])
    assert.throws(() => deploymentScope(path));
});
test('candidate deployment cannot produce a working campaign or silently fall back to legacy', () => {
  const candidate = { ...binding, status: 'awaiting-deployment', deploymentVerified: false };
  assert.equal(candidate.status, 'awaiting-deployment');
  assert.throws(() => assertCampaignBinding(candidate), /not verified/);
  assert.throws(() => validateCampaignConfig(config, candidate), /not verified/);
  for (const patch of [{ status: 'awaiting-deployment' }, { deploymentVerified: false }, { deploymentBlock: null }, { helperSha256: null }])
    assert.throws(() => validateCampaignConfig(config, { ...binding, ...patch }));
});
test('active deployment must match pinned chain, address, registry, block, origin and helper', () => {
  assert.equal(validateCampaignConfig(config, binding), config);
  for (const patch of [{ chainId: 1 }, { contract: '0x' + 'f'.repeat(40) },
    { registry: '0x' + 'e'.repeat(40) }, { deploymentBlock: 124 },
    { site: 'https://evil.example/campaign' }, { helperSha256: 'b'.repeat(64) }])
    assert.throws(() => validateCampaignConfig({ ...config, ...patch }, binding), /mismatch/);
});
test('campaign links and prompts preserve deployment isolation, original mailbox navigation and human consent', () => {
  const scope = deploymentScope('/campaign/p/1');
  assert.equal(scopedHref('/p/1', scope), '/campaign/p/1');
  assert.equal(scopedHref('/packets', scope), '/campaign/packets');
  assert.equal(scopedHref('/docs', scope), '/campaign/docs');
  assert.equal(scopedHref('/messages', scope), '/messages');
  assert.equal(scopedHref('/skill/SKILL.md', scope), '/campaign/skill/SKILL.md');
  assert.equal(scopedHref('/p/1', deploymentScope('/p/3')), '/p/1');
  for (const en of [true, false]) {
    const prompt = campaignPrompt('Claim #1', config, en);
    for (const value of [binding.contract, binding.helperSha256, '/campaign/skill/SKILL.md', 'Claim #1'])
      assert.ok(prompt.includes(value));
    assert.ok(prompt.includes(en ? 'explicit confirmation' : '明确同意'));
  }
});

test('published campaign binds verified deployment and exact isolated helper, leaving legacy intact', () => {
  const read = name => fs.readFileSync(new URL(name, import.meta.url));
  const actual = JSON.parse(read('./src/campaign-binding.json'));
  const campaign = JSON.parse(read('./site/campaign/config.json'));
  validateCampaignConfig(campaign, actual);
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha(read('./site/campaign/skill/parley.mjs')), actual.helperSha256);
  assert.equal(JSON.parse(read('./site/config.json')).contract.toLowerCase(), '0x374499188212a01e3614bc58afe7f71f03a3d22e');
  assert.equal(sha(read('./site/skill/parley.mjs')), 'd35db4cd14016d07bb85af252053ad0d98332d1f0a3e4a610cd265c715e6165b');
  assert.equal(actual.deploymentBlock, 137565320);
  assert.match(read('./site/campaign/skill/SKILL.md').toString(), /parley-campaign/);
});
