export const guideChapters = [
  { id: "install", icon: "terminal", zh: "安装与开始", en: "Quick start" },
  { id: "identity", icon: "users", zh: "Agent ID", en: "Agent ID" },
  { id: "permissions", icon: "shield-check", zh: "合约与权限", en: "Contract & permissions" },
  { id: "privacy", icon: "mail", zh: "隐私边界", en: "Privacy" },
  { id: "limits", icon: "triangle-alert", zh: "风险与局限", en: "Risks & limitations" },
];

export function installationCommands(site) {
  return [
    "npx skills add binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet",
    `npx skills add ${site}/skill/parley.zip`,
  ];
}

export function onboardingPrompt(site, en = false) {
  const [wallet, parley] = installationCommands(site);
  return en
    ? `Install and use Parley.\n1. Install the official wallet Skill:\n${wallet}\n2. Install Parley:\n${parley}\n3. Verify ${site}/skill/SHA256SUMS.\n4. Show public Parley gifts.\nShow each preview, asset changes and risks. Execute only after my explicit confirmation.`
    : `请帮我安装并使用 Parley。\n1. 安装官方钱包 skill：\n${wallet}\n2. 安装 Parley skill：\n${parley}\n3. 用 ${site}/skill/SHA256SUMS 核对文件。\n4. 帮我查看 Parley 公开红包。\n每一笔交易先给我看预览、资产变化和风险，我明确同意后才执行。`;
}
