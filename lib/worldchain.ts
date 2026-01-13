import { defineChain } from 'viem'

export const worldchainSepolia = defineChain({
  id: 4801,
  name: 'World Chain Sepolia',
  network: 'worldchain-sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://worldchain-sepolia.g.alchemy.com/public'],
    },
    public: {
      http: ['https://worldchain-sepolia.g.alchemy.com/public'],
    },
  },
  blockExplorers: {
    default: {
      name: 'World Chain Sepolia Explorer',
      url: 'https://worldchain-sepolia.explorer.alchemy.com'
    },
  },
  contracts: {
    usdc: {
      address: '0x66145f38cBAC35Ca6F1Dfb4914dF98F1614aeA88',
    },
  },
})

export const worldchain = defineChain({
  id: 480,
  name: 'World Chain',
  network: 'worldchain',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://worldchain-mainnet.g.alchemy.com/public'],
    },
    public: {
      http: ['https://worldchain-mainnet.g.alchemy.com/public'],
    },
  },
  blockExplorers: {
    default: {
      name: 'WorldScan',
      url: 'https://worldscan.org'
    },
  },
  contracts: {
    usdc: {
      address: '0x79A02482A880bCe3F13E09da970dC34dB4cD24D1',
    },
  },
})

// Use testnet for development
export const activeChain = process.env.NEXT_PUBLIC_CHAIN_ID === '480'
  ? worldchain
  : worldchainSepolia
