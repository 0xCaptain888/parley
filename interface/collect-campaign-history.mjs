// Read-only, pinned-deployment evidence capture. Never accesses a wallet or sends a transaction.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createPublicClient, http, parseAbiItem, decodeEventLog } from 'viem';
import { validateCampaignConfig } from './src/deployment-scope.mjs';
const root = new URL('./', import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(name, root)));
const binding = read('src/campaign-binding.json');
const config = validateCampaignConfig(read('site/campaign/config.json'), binding);
const abi = read('src/abi.json');
const event = parseAbiItem('event PacketClaimed(uint256 indexed id, address indexed claimer, uint128 amount, bool openedMailbox)');
const providers = ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org'];
const clients = providers.map(url => createPublicClient({ transport: http(url, { timeout: 30000, retryCount: 1 }) }));
for (const client of clients) assert.equal(await client.getChainId(), 56);
const client = clients[0], head = await client.getBlockNumber(), blockNumber = head - 64n;
const block = await client.getBlock({ blockNumber });
const readPacket = client => client.readContract({ address: config.contract, abi, functionName: 'packets', args: [1n], blockNumber });
const packet = await readPacket(client);
assert.deepEqual(await readPacket(clients[1]), packet, 'Independent RPC storage mismatch');
assert.equal(packet[2], 66); assert.equal(packet[3], 66); assert.equal(packet[4], false); assert.equal(packet[6], 0n);
console.log(JSON.stringify({ phase: 'storage-verified', shares: Number(packet[2]), claimed: Number(packet[3]), block: Number(blockNumber) }));
const logs = [];
async function scan(fromBlock, toBlock) {
  try {
    logs.push(...await client.getLogs({ address: config.contract, event, args: { id: 1n }, fromBlock, toBlock, strict: true }));
  } catch (error) {
    if (toBlock - fromBlock < 1000n) throw error;
    const mid = (fromBlock + toBlock) / 2n;
    await scan(fromBlock, mid); await scan(mid + 1n, toBlock);
  }
}
await scan(BigInt(config.deploymentBlock), blockNumber);
logs.sort((a,b) => Number(a.blockNumber-b.blockNumber) || a.logIndex-b.logIndex);
assert.equal(logs.length, 66, 'Exactly 66 canonical claim events required');
assert.equal(new Set(logs.map(log => log.args.claimer.toLowerCase())).size, 66, 'Duplicate claim wallet');
assert.equal(new Set(logs.map(log => `${log.transactionHash}:${log.logIndex}`)).size, 66);
const receipts = [];
for (const log of logs) {
  const receipt = await client.getTransactionReceipt({ hash: log.transactionHash });
  assert.equal(receipt.status, 'success'); assert.equal(receipt.to.toLowerCase(), config.contract.toLowerCase());
  assert.equal(receipt.blockHash, log.blockHash); assert.equal(receipt.blockNumber, log.blockNumber);
  const match = receipt.logs.find(item => item.logIndex === log.logIndex && item.address.toLowerCase() === config.contract.toLowerCase());
  assert.ok(match);
  const decoded = decodeEventLog({ abi: [event], data: match.data, topics: match.topics });
  assert.equal(decoded.args.id, 1n); assert.equal(decoded.args.claimer.toLowerCase(), log.args.claimer.toLowerCase());
  assert.equal(decoded.args.amount, packet[5]);
  const claimedBlock = await client.getBlock({ blockNumber: receipt.blockNumber });
  assert.equal(claimedBlock.hash, receipt.blockHash);
  receipts.push({ transactionHash: receipt.transactionHash, blockNumber: Number(receipt.blockNumber), blockHash: receipt.blockHash,
    logIndex: log.logIndex, timestamp: Number(claimedBlock.timestamp), openedMailbox: decoded.args.openedMailbox });
  console.log(JSON.stringify({ phase: 'receipt-verified', count: receipts.length }));
}
assert.equal((await client.getBlock({ blockNumber })).hash, block.hash, 'Capture block changed');
const archive = {
  schemaVersion: 1, chainId: 56, contract: config.contract, packetId: 1, status: 'completed',
  shares: 66, claimed: 66, remainingShares: 0, uniqueClaimWallets: 66, uniqueHumansVerified: false,
  verification: { capturedAt: new Date().toISOString(), blockNumber: Number(blockNumber), blockHash: block.hash,
    blockTimestamp: Number(block.timestamp), confirmationsAtCapture: Number(head-blockNumber), storageProviders: providers,
    successfulReceipts: receipts.length, canonicalClaimEvents: logs.length },
  completedAt: receipts.at(-1).timestamp, claims: receipts,
};
const filename = new URL('site/campaign/history.json', root);
fs.writeFileSync(filename, JSON.stringify(archive, null, 2)+'\n');
console.log(JSON.stringify({ status: 'verified-and-saved', file: filename.pathname, claims: 66, completedAt: archive.completedAt }));
