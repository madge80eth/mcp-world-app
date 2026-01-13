# Max Craic Poker - World App Version

A World App mini app that enables poker streamers to share tournament profits with their community through transparent, sybil-resistant raffles powered by World ID.

## Overview

This is the World App version of Max Craic Poker, built to apply for the World Foundation Spark Track grant ($50K). It leverages:

- **World ID** for proof-of-human verification (iris scanning)
- **World Chain** (Ethereum L2) for low-cost USDC payouts
- **21M+ verified users** in World App ecosystem
- **Shared Redis backend** with Base version for unified data

## Quick Start

### Prerequisites

- Node.js 18+
- World App installed (for testing)
- Upstash Redis account
- World App Developer account

### Installation

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials

# Run development server
npm run dev
```

### Environment Setup

1. **Redis (Shared with Base version)**
   - Get from: https://console.upstash.com/redis
   - Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

2. **World App Credentials**
   - Go to: https://developer.worldcoin.org
   - Create new incognito action for raffle verification
   - Copy `WORLD_APP_ID` and action ID to `.env.local`

3. **Configure Network**
   - Default: World Chain Sepolia Testnet (Chain ID: 4801)
   - For production: Switch to mainnet (Chain ID: 480)

## Architecture

### Tech Stack

- **Framework:** Next.js 15 (App Router)
- **SDK:** @worldcoin/minikit-js
- **Database:** Upstash Redis (shared with Base version)
- **Chain:** World Chain Sepolia Testnet
- **Auth:** SIWE (Sign-In with Ethereum) + World ID
- **Styling:** Tailwind CSS

### Project Structure

```
/mcp-world-app/
├── app/
│   ├── api/              # API routes
│   │   ├── enter/        # Raffle entry
│   │   ├── draw/         # Winner selection
│   │   ├── status/       # Tournament status
│   │   ├── verify/       # World ID verification
│   │   └── siwe-nonce/   # SIWE nonce generation
│   ├── mini-app/         # Main app pages
│   │   └── home/         # Raffle interface
│   └── admin/            # Admin dashboard
├── lib/
│   ├── redis.ts          # Redis client & helpers
│   ├── worldchain.ts     # World Chain config
│   └── session.ts        # Raffle session logic
├── public/
│   ├── manifest.json     # World App manifest
│   └── tournaments.json  # Tournament data
└── types/                # TypeScript types
```

## Features

### Core Functionality

- ✅ World ID verification (proof-of-human)
- ✅ SIWE wallet authentication
- ✅ Free raffle entries
- ✅ Automated winner selection (6 winners per draw)
- ✅ Tournament profit sharing
- ✅ USDC payouts on World Chain
- ✅ Admin dashboard for tournament management

### Sybil Resistance

- World ID Orb verification ensures 1 entry = 1 unique human
- Nullifier hashing prevents duplicate entries
- On-chain proof verification via Worldcoin cloud

## Development

### Running Locally

```bash
npm run dev
# Open http://localhost:3000
```

Note: MiniKit SDK features (World ID, wallet) only work inside World App. For local testing:
- Test API routes directly
- Use mock data for World ID responses
- Deploy to staging for full World App testing

### Testing in World App

1. Deploy to Vercel (staging or production)
2. Update `manifest.json` with your deployment URL
3. Open the deployed URL in World App
4. Test full authentication and raffle flow

## Deployment

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Configure environment variables in Vercel dashboard
```

### Environment Variables (Production)

Required for Vercel deployment:

```env
UPSTASH_REDIS_REST_URL=your_redis_url
UPSTASH_REDIS_REST_TOKEN=your_redis_token
WORLD_APP_ID=app_xxxx
NEXT_PUBLIC_WORLD_ID_ACTION=raffle-entry-verification
NEXT_PUBLIC_APP_URL=https://mcp-world.vercel.app
NEXT_PUBLIC_CHAIN_ID=4801
ADMIN_RESET_KEY=your_secret_key
```

## API Routes

### Public Endpoints

- `POST /api/enter` - Enter raffle (requires wallet + optional World ID)
- `GET /api/status` - Get raffle status and entry count
- `GET /api/draw` - Get current draw results
- `GET /api/siwe-nonce` - Get SIWE nonce for wallet auth
- `POST /api/verify` - Verify World ID proof

### Admin Endpoints

- `POST /api/draw` - Trigger winner selection
- `POST /api/reset` - Reset raffle (requires admin key)

## World Chain Configuration

### Testnet (Default)

- **Chain ID:** 4801
- **RPC:** https://worldchain-sepolia.g.alchemy.com/public
- **Explorer:** https://worldchain-sepolia.explorer.alchemy.com
- **USDC:** 0x66145f38cBAC35Ca6F1Dfb4914dF98F1614aeA88

### Mainnet

- **Chain ID:** 480
- **RPC:** https://worldchain-mainnet.g.alchemy.com/public
- **Explorer:** https://worldscan.org
- **USDC:** 0x79A02482A880bCe3F13E09da970dC34dB4cD24D1

## Redis Data Models

### Raffle Entries
```typescript
Key: raffle_entries (Hash)
{
  [walletAddress]: {
    walletAddress: string
    platform: 'world'
    timestamp: number
    ticketCount: number
    worldIdVerified: boolean
  }
}
```

### Winners
```typescript
Key: raffle_winners (String)
{
  drawId: string
  timestamp: number
  winners: Winner[]
}
```

### Verified Users
```typescript
Key: verified_users (Hash)
{
  [nullifierHash]: {
    verified: true
    timestamp: number
    walletAddress?: string
  }
}
```

## Differences from Base Version

| Feature | Base Version | World Version |
|---------|--------------|---------------|
| Auth | Farcaster SDK | SIWE (World Wallet) |
| Verification | Farcaster account | World ID (Orb) |
| Chain | Base (8453) | World Chain (4801) |
| SDK | @farcaster/miniapp-sdk | @worldcoin/minikit-js |
| Sybil Resistance | 1 per Farcaster | 1 per World ID |

## Grant Application

### Technical Deliverables

- ✅ Live app deployed on Vercel
- ✅ World ID verification functional
- ✅ USDC payouts on World Chain configured
- ✅ Open-source code on GitHub
- ✅ Comprehensive documentation

### Success Metrics

- **Minimum:** 10 verified users
- **Goal:** 50+ verified users
- **Stretch:** 100+ entries across multiple draws

## Contributing

This project is currently in active development for the World Foundation grant application. Contributions welcome after initial launch.

## Resources

- [World Mini Apps Docs](https://docs.world.org/mini-apps)
- [World Chain Info](https://docs.world.org/world-chain/quick-start/info)
- [MiniKit SDK](https://github.com/worldcoin/minikit-js)
- [Developer Portal](https://developer.worldcoin.org)

## License

MIT License - See LICENSE file for details

## Contact

- **Website:** https://maxcraicpoker.com
- **Twitter:** [@maxcraicpoker](https://twitter.com/maxcraicpoker)
- **Farcaster:** [@maxcraicpoker](https://warpcast.com/maxcraicpoker)

Built for the World Foundation Spark Track 🌍
