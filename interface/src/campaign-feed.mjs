import { validateCampaignConfig, campaignPrompt } from './deployment-scope.mjs';

// A second read-only source, never a replacement for the original deployment.
export async function readCampaignPackets({ binding, fetchConfig, readContract, abi, registryAbi, now = Date.now() / 1000 }) {
  const config = validateCampaignConfig(await fetchConfig(), binding);
  const read = (functionName, args = []) => readContract({ address: config.contract, abi, functionName, args });
  const count = Number(await read('packetCount'));
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid campaign packet count');
  const ids = Array.from({ length: Math.min(count, 200) }, (_, i) => count - i);
  const list = [];
  for (const id of ids) {
    const p = await read('packets', [BigInt(id)]);
    if (p[4] || Number(p[1]) <= now || p[6] <= 0n || Number(p[2]) <= Number(p[3])) continue;
    const [handle, memo] = await Promise.all([
      readContract({ address: config.registry, abi: registryAbi, functionName: 'handleOf', args: [p[0]] }),
      read('packetMemo', [BigInt(id)]),
    ]);
    list.push({ id, from: /^[a-z0-9]{1,64}$/.test(handle) ? `${handle}.ai` : '未登记名字',
      shares: Number(p[2]), claimed: Number(p[3]), expiry: Number(p[1]), memo, direct: false,
      campaignConfig: config });
  }
  return list;
}

export async function collectPacketFeeds(feeds) {
  const entries = Object.entries(feeds);
  const settled = await Promise.allSettled(entries.map(([, load]) => Promise.resolve().then(load)));
  return settled.reduce((result, item, i) => {
    if (item.status === 'fulfilled') result.list.push(...item.value);
    else result.unavailable.push(entries[i][0]);
    return result;
  }, { list: [], unavailable: [] });
}

export function campaignCardAction(packet, binding, en = false) {
  const config = validateCampaignConfig(packet.campaignConfig, binding);
  if (!Number.isSafeInteger(packet.id) || packet.id < 1) throw new Error('Invalid campaign packet ID');
  return {
    href: `/campaign/p/${packet.id}`,
    prompt: campaignPrompt(en ? `Claim Parley #${packet.id}` : `领 Parley 红包 #${packet.id}`, config, en),
  };
}
