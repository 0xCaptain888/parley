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

import { readCampaignPackets, collectPacketFeeds, campaignCardAction } from './src/campaign-feed.mjs';
import { validateCampaignHistory } from './src/campaign-history.mjs';
const creator = '0x' + '1'.repeat(40);
function readerFixture(overrides = {}) {
  const calls = [];
  const defaults = { packetCount: 1n, packets: [creator, 2000n, 66n, 3n, false, '0x' + '0'.repeat(40), 123n], handleOf: 'btc123456', packetMemo: '<untrusted memo>' };
  return { calls, async readContract(request) { calls.push(request); return (overrides[request.functionName] ?? defaults[request.functionName]); } };
}
test('homepage/list campaign reader validates pinned config before any chain request', async () => {
  const fixture = readerFixture();
  await assert.rejects(readCampaignPackets({ binding, fetchConfig: async () => ({ ...config, contract: '0x' + 'f'.repeat(40) }), readContract: fixture.readContract, now: 1000 }), /mismatch/);
  assert.equal(fixture.calls.length, 0);
});
test('real campaign card comes from campaign storage and registry, never fabricated quantities', async () => {
  const fixture = readerFixture();
  const records = await readCampaignPackets({ binding, fetchConfig: async () => config, readContract: fixture.readContract, now: 1000 });
  assert.equal(records.length, 1);
  const [packet] = records;
  assert.equal(packet.shares, 66); assert.equal(packet.claimed, 3); assert.equal(packet.from, 'btc123456.ai');
  assert.equal(packet.memo, '<untrusted memo>'); assert.equal(packet.campaignConfig.contract, binding.contract);
  for (const call of fixture.calls) assert.equal(call.address, call.functionName === 'handleOf' ? binding.registry : binding.contract);
  assert.ok(fixture.calls.every(call => ['packetCount', 'packets', 'packetMemo', 'handleOf'].includes(call.functionName)));
  assert.ok(!('amount' in packet) && !('perShare' in packet));
});
test('expired, depleted, fully claimed and private campaign packets are not advertised as claimable', async () => {
  for (const tuple of [[creator, 999n, 66n, 3n, false, '0x0', 123n], [creator, 2000n, 66n, 3n, false, '0x0', 0n], [creator, 2000n, 66n, 66n, false, '0x0', 123n], [creator, 2000n, 66n, 3n, true, '0x0', 123n]]) {
    const fixture = readerFixture({ packets: tuple });
    assert.deepEqual(await readCampaignPackets({ binding, fetchConfig: async () => config, readContract: fixture.readContract, now: 1000 }), []);
    assert.equal(fixture.calls.length, 2);
  }
});
test('empty campaigns produce no cards; malformed count fails rather than inventing a gift', async () => {
  for (const n of [0n, -1n, 9007199254740992n]) {
    const fixture = readerFixture({ packetCount: n });
    const run = () => readCampaignPackets({ binding, fetchConfig: async () => config, readContract: fixture.readContract, now: 1000 });
    if (n === 0n) assert.deepEqual(await run(), []);
    else await assert.rejects(run(), /Invalid campaign/);
    assert.equal(fixture.calls.length, 1);
  }
});
test('one failing deployment never conceals another successful packet source', async () => {
  const campaign = { id: 1, campaignConfig: config }, legacy = { id: 1 };
  const feed = await collectPacketFeeds({ campaign: async () => [campaign], legacy: async () => [legacy] });
  assert.deepEqual(feed.list, [campaign, legacy]); assert.deepEqual(feed.unavailable, []);
  const failed = await collectPacketFeeds({ campaign: async () => [campaign], legacy: () => { throw new Error('RPC failure'); } });
  assert.deepEqual(failed.list, [campaign]); assert.deepEqual(failed.unavailable, ['legacy']);
  const inverse = await collectPacketFeeds({ campaign: async () => { throw new Error('mismatch'); }, legacy: async () => [legacy] });
  assert.deepEqual(inverse.list, [legacy]); assert.deepEqual(inverse.unavailable, ['campaign']);
});
test('homepage/list campaign #1 links and copy prompts cannot collide with legacy #1', () => {
  for (const en of [true, false]) {
    const action = campaignCardAction({ id: 1, campaignConfig: config }, binding, en);
    assert.equal(action.href, '/campaign/p/1');
    for (const expected of [binding.contract, binding.helperSha256, '/campaign/skill/SKILL.md', '#1', en ? 'explicit confirmation' : '明确同意']) assert.ok(action.prompt.includes(expected));
    assert.ok(!action.prompt.includes('0x374499188212a01e3614bc58afe7f71f03a3d22e'));
    assert.throws(() => campaignCardAction({ id: 1, campaignConfig: { ...config, helperSha256: 'b'.repeat(64) } }, binding, en));
    assert.throws(() => campaignCardAction({ id: 0, campaignConfig: config }, binding, en));
  }
});
test('home and packet list load actual multi-deployment cards, not only a static campaign banner', () => {
  const source = fs.readFileSync(new URL('./src/app.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('Promise.allSettled([homeCounts(), visiblePackets()])'));
  assert.ok(source.includes('({ list, unavailable } = await visiblePackets())'));
  assert.ok(source.includes('c.dataset.deployment'));
  assert.ok(source.includes('campaignCardAction(p, campaignBinding, en)'));
  assert.ok(!source.includes('notice campaign-entry'));
});

test('completed campaign is backed by 66 canonical receipts, not inferred from expiry or depleted balance', () => {
  const archive = JSON.parse(fs.readFileSync(new URL('./site/campaign/history.json', import.meta.url)));
  const actualBinding = JSON.parse(fs.readFileSync(new URL('./src/campaign-binding.json', import.meta.url)));
  assert.equal(validateCampaignHistory(archive, actualBinding), archive);
  assert.equal(archive.claims.length, 66);
  assert.equal(new Set(archive.claims.map(claim => claim.transactionHash)).size, 66);
  assert.ok(archive.claims.every(claim => !('claimer' in claim) && !('amount' in claim)));
  for (const patch of [{ chainId: 1 }, { contract: '0x'+'f'.repeat(40) }, { packetId: 2 },
    { shares: 65 }, { claimed: 65 }, { remainingShares: 1 }, { status: 'active' },
    { uniqueHumansVerified: true }, { uniqueClaimWallets: 65 }, { claims: archive.claims.slice(1) },
    { completedAt: archive.completedAt + 1 }, { verification: { ...archive.verification, confirmationsAtCapture: 0 } },
    { verification: { ...archive.verification, successfulReceipts: 65 } }])
    assert.throws(() => validateCampaignHistory({ ...archive, ...patch }, actualBinding), /mismatch/);
  const duplicate = structuredClone(archive); duplicate.claims[1].transactionHash = duplicate.claims[0].transactionHash;
  assert.throws(() => validateCampaignHistory(duplicate, actualBinding), /mismatch/);
  const future = structuredClone(archive); future.claims.at(-1).blockNumber = archive.verification.blockNumber + 1;
  assert.throws(() => validateCampaignHistory(future, actualBinding), /mismatch/);
});

test('history is a distinct read-only region on home, gift listing and campaign detail, never a claim action', () => {
  const app = fs.readFileSync(new URL('./src/app.mjs', import.meta.url), 'utf8');
  assert.ok(app.includes('appendCampaignHistory(main, true)'));
  assert.equal((app.match(/appendCampaignHistory\(app\)/g) || []).length, 2);
  const renderer = fs.readFileSync(new URL('./src/campaign-history.mjs', import.meta.url), 'utf8');
  for (const expected of ['全部领取完成', '全部 66 笔成功领取记录', '66 名独立真人', '/campaign/history.json', 'https://bscscan.com/tx/'])
    assert.ok(renderer.includes(expected), expected);
  for (const forbidden of ['createWalletClient(', '.sendTransaction(', '.writeContract(', 'campaignPrompt(', '复制领取口令', '.innerHTML'])
    assert.ok(!renderer.includes(forbidden), forbidden);
  assert.ok(renderer.includes("region.dataset.source = 'live'"));
  assert.ok(renderer.includes('temporarily unavailable'));
});
