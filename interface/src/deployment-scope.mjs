const CAMPAIGN = '/campaign';
export function deploymentScope(pathname) {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path !== CAMPAIGN && !path.startsWith(CAMPAIGN + '/'))
    return { campaign: false, route: path, configUrl: '/config.json', prefix: '' };
  const route = path.slice(CAMPAIGN.length) || '/packets';
  if (!['/packets', '/docs'].includes(route) && !/^\/p\/[1-9]\d*$/.test(route))
    throw new Error('Unsupported campaign route');
  return { campaign: true, route, configUrl: '/campaign/config.json', prefix: CAMPAIGN };
}

export function assertCampaignBinding(binding) {
  if (binding?.schemaVersion !== 1 || binding.status !== 'verified' || binding.deploymentVerified !== true ||
      !Number.isSafeInteger(binding.deploymentBlock) || binding.deploymentBlock < 1 ||
      !/^[a-f0-9]{64}$/.test(binding.helperSha256 || ''))
    throw new Error('活动合约尚未部署核验，暂不提供领取口令。Campaign deployment is not verified.');
}

export function validateCampaignConfig(config, binding) {
  assertCampaignBinding(binding);
  if (config?.chainId !== 56 || config.chainId !== binding.chainId ||
      config.contract?.toLowerCase() !== binding.contract ||
      config.registry?.toLowerCase() !== binding.registry ||
      config.deploymentBlock !== binding.deploymentBlock ||
      config.site !== 'https://parley-staging.pages.dev/campaign' ||
      config.helperSha256 !== binding.helperSha256)
    throw new Error('活动部署绑定不匹配，已停止。Campaign deployment mismatch.');
  return config;
}

export function scopedHref(href, scope) {
  return scope.campaign && (href === '/packets' || href === '/docs' || /^\/skill\/(?:SKILL\.md|SHA256SUMS|parley\.mjs|parley\.zip)$/.test(href) || /^\/p\/[1-9]\d*$/.test(href))
    ? CAMPAIGN + href : href;
}

export function campaignPrompt(text, config, en = false) {
  const instruction = en
    ? `Use the isolated Parley campaign, not the legacy helper. Read ${config.site}/skill/SKILL.md, verify helper SHA-256 ${config.helperSha256} and BSC 56 contract ${config.contract}. Keep state isolated from other deployments. Show the exact preview, asset changes, gas and risks; sign/broadcast only after my explicit confirmation.\n`
    : `使用 Parley 独立活动合约，不要使用旧合约 helper。先读取 ${config.site}/skill/SKILL.md，核对 helper SHA-256：${config.helperSha256}，及 BSC 56 合约：${config.contract}。状态目录与其他部署隔离。每笔交易先展示精确预览、资产变化、Gas 与风险，我明确同意后才签名和广播。\n`;
  return instruction + text;
}
