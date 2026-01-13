# Max Craic Poker - World App Version
## Technical Specification Document

**Created:** December 26, 2025
**Objective:** Port MCP to World App ecosystem for $50K Spark Track grant
**Timeline:** 7 days (Speed over perfection)
**Priority:** Working MVP with real users

---

## 1. EXECUTIVE SUMMARY

### What We're Building
A World App version of Max Craic Poker that leverages:
- **World ID** for sybil-resistant raffle entries (proof-of-human via iris scanning)
- **World Chain** (Ethereum L2 built on OP Stack) for low-cost USDC payouts
- **21M+ verified users** in World App ecosystem
- **Shared Redis backend** with Base version for unified data

### Key Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Network** | World Chain Sepolia Testnet | Safe testing for grant demo, easy migration to mainnet |
| **Authentication** | SIWE (Sign-In with Ethereum) + World ID verification | Standard wallet auth + proof-of-human for raffle integrity |
| **Database** | Shared Upstash Redis instance | Instant data sharing with Base version, no migration needed |
| **Framework** | Next.js 14+ (App Router) | Matches Base version, modern patterns, excellent Vercel deployment |
| **SDK** | @worldcoin/minikit-js | Official World App integration library |

---

## 2. ARCHITECTURE OVERVIEW

### Project Structure
```
/mcp-world-app/
├── app/
│   ├── api/
│   │   ├── enter/route.ts          # Raffle entry (reuse Base logic)
│   │   ├── status/route.ts         # Tournament status (reuse)
│   │   ├── draw/route.ts           # Winner selection (reuse)
│   │   ├── reset/route.ts          # Admin reset (reuse)
│   │   ├── verify/route.ts         # NEW: World ID verification
│   │   └── siwe-nonce/route.ts     # NEW: SIWE nonce generation
│   ├── mini-app/
│   │   ├── page.tsx                # Entry point (MiniKit init)
│   │   ├── home/page.tsx           # Main raffle interface
│   │   ├── draw/page.tsx           # Winner display
│   │   └── layout.tsx              # MiniKitProvider wrapper
│   ├── admin/
│   │   └── page.tsx                # Tournament management (port from Base)
│   ├── layout.tsx                  # Root layout with MiniKitProvider
│   └── globals.css                 # Tailwind styles (reuse)
├── components/
│   ├── WorldIDButton.tsx           # NEW: World ID verification UI
│   ├── WalletConnect.tsx           # NEW: SIWE wallet auth
│   ├── RaffleCard.tsx              # Port from Base (modify for World ID)
│   ├── CountdownTimer.tsx          # Reuse from Base
│   └── WinnerCard.tsx              # Reuse from Base
├── lib/
│   ├── redis.ts                    # REUSE: Same Redis instance
│   ├── worldchain.ts               # NEW: World Chain config
│   ├── minikit.ts                  # NEW: MiniKit helpers
│   └── session.ts                  # REUSE: Raffle logic
├── public/
│   ├── manifest.json               # NEW: World App manifest
│   ├── tournaments.json            # REUSE: Same data source
│   └── mcp-logo.png                # Reuse assets
├── package.json
├── next.config.js
├── .env.local
└── README.md
```

### Data Flow
```
User opens Mini App in World App
  ↓
MiniKit SDK initializes
  ↓
User authenticates with SIWE (wallet)
  ↓
User verifies with World ID (proof-of-human)
  ↓
User enters raffle → stored in Redis (key: raffle_entries)
  ↓
Admin triggers draw → selects 6 winners
  ↓
Winners stored in Redis (key: raffle_winners)
  ↓
USDC payouts sent on World Chain
```

---

## 3. CORE INTEGRATIONS

### 3.1 World MiniKit SDK

**Installation:**
```bash
pnpm install @worldcoin/minikit-js
```

**Provider Setup (app/layout.tsx):**
```typescript
import { MiniKitProvider } from '@worldcoin/minikit-js/minikit-provider'

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <MiniKitProvider>
        <body>{children}</body>
      </MiniKitProvider>
    </html>
  )
}
```

**Detection:**
```typescript
import { MiniKit } from '@worldcoin/minikit-js'

if (MiniKit.isInstalled()) {
  // Running inside World App
}
```

### 3.2 World ID Verification

**Setup:**
1. Create incognito action at [developer.worldcoin.org](https://developer.worldcoin.org)
2. Get `app_id` and `action` ID
3. Store in environment variables

**Client Implementation:**
```typescript
import { MiniKit, VerifyCommandInput, VerificationLevel } from '@worldcoin/minikit-js'

const verifyPayload: VerifyCommandInput = {
  action: process.env.NEXT_PUBLIC_WORLD_ID_ACTION!,
  verification_level: VerificationLevel.Orb // Iris scan required
}

const { finalPayload } = await MiniKit.commandsAsync.verify(verifyPayload)

if (finalPayload.status === 'success') {
  // Send proof to backend for verification
  await fetch('/api/verify', {
    method: 'POST',
    body: JSON.stringify({ payload: finalPayload })
  })
}
```

**Server Verification (app/api/verify/route.ts):**
```typescript
import { verifyCloudProof } from '@worldcoin/minikit-js'

export async function POST(req: NextRequest) {
  const { payload } = await req.json()

  const verifyRes = await verifyCloudProof(
    payload,
    process.env.WORLD_APP_ID as `app_${string}`,
    process.env.NEXT_PUBLIC_WORLD_ID_ACTION!
  )

  if (verifyRes.success) {
    // User is verified human - store in Redis
    await redis.hset('verified_users', {
      [payload.nullifier_hash]: JSON.stringify({
        verified: true,
        timestamp: Date.now()
      })
    })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ success: false }, { status: 400 })
}
```

### 3.3 Wallet Authentication (SIWE)

**Nonce Generation (app/api/siwe-nonce/route.ts):**
```typescript
import { cookies } from 'next/headers'
import crypto from 'crypto'

export async function GET() {
  const nonce = crypto.randomUUID().replace(/-/g, '')
  cookies().set('siwe', nonce, { secure: true, httpOnly: true })
  return NextResponse.json({ nonce })
}
```

**Client Wallet Connect:**
```typescript
import { MiniKit } from '@worldcoin/minikit-js'

// Get nonce from backend
const { nonce } = await fetch('/api/siwe-nonce').then(r => r.json())

// Request wallet auth
const { finalPayload } = await MiniKit.commandsAsync.walletAuth({
  nonce,
  expirationTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
  statement: 'Sign in to Max Craic Poker to enter raffles'
})

if (finalPayload.status === 'success') {
  const walletAddress = finalPayload.address
  // Store session, enable raffle entry
}
```

### 3.4 World Chain Configuration

**Network Details:**
- **Chain ID:** 4801 (Sepolia Testnet) | 480 (Mainnet)
- **RPC URL:** `https://worldchain-sepolia.g.alchemy.com/public`
- **Block Explorer:** `https://worldchain-sepolia.explorer.alchemy.com`
- **Native Token:** ETH
- **USDC Contract:** `0x66145f38cBAC35Ca6F1Dfb4914dF98F1614aeA88` (Testnet)

**Viem Configuration (lib/worldchain.ts):**
```typescript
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
```

---

## 4. REDIS DATA MODELS

**Reusing Base Version Schema:**

### Raffle Entries (Hash)
**Key:** `raffle_entries`
**Structure:**
```typescript
{
  [walletAddress]: JSON.stringify({
    walletAddress: string,
    platform: 'world',
    timestamp: number,
    ticketCount: number,
    worldIdVerified: boolean // NEW FIELD
  })
}
```

### Raffle Winners (String)
**Key:** `raffle_winners`
**Structure:** Same as Base version
```typescript
{
  drawId: string,
  timestamp: number,
  winners: Winner[]
}
```

### Verified Users (Hash) - NEW
**Key:** `verified_users`
**Purpose:** Track World ID verified users by nullifier hash
```typescript
{
  [nullifierHash]: JSON.stringify({
    verified: true,
    timestamp: number,
    walletAddress?: string // Optional linkage
  })
}
```

### Tournaments Data
**Source:** `public/tournaments.json` (shared with Base version)

---

## 5. API ROUTES

### 5.1 Reuse from Base (No Changes)
- `POST /api/enter` - Raffle entry logic
- `GET /api/status` - Tournament status
- `POST /api/draw` - Winner selection
- `POST /api/reset` - Admin reset

### 5.2 New World-Specific Routes

**POST /api/verify** - World ID verification
```typescript
// Input: { payload: WorldIDProof }
// Output: { success: boolean }
// Logic: Verify proof with verifyCloudProof(), store in Redis
```

**GET /api/siwe-nonce** - SIWE nonce generation
```typescript
// Output: { nonce: string }
// Logic: Generate UUID, store in cookie
```

---

## 6. ENVIRONMENT VARIABLES

```env
# Redis (SHARED with Base version)
UPSTASH_REDIS_REST_URL=https://moving-skink-24407.upstash.io
UPSTASH_REDIS_REST_TOKEN=AV9XAAIncDE3OGQ3OTdhMGY3NGI0YzY4YjU4ZTJkZWE0NzJjMDk1MXAxMjQ0MDc

# World App Configuration
WORLD_APP_ID=app_staging_xxxxx
NEXT_PUBLIC_WORLD_ID_ACTION=raffle-entry-verification
NEXT_PUBLIC_APP_URL=https://mcp-world.vercel.app

# World Chain Network
NEXT_PUBLIC_CHAIN_ID=4801
NEXT_PUBLIC_RPC_URL=https://worldchain-sepolia.g.alchemy.com/public
NEXT_PUBLIC_USDC_CONTRACT=0x66145f38cBAC35Ca6F1Dfb4914dF98F1614aeA88

# Admin
ADMIN_RESET_KEY=h3j29fk18u
```

---

## 7. MANIFEST.JSON

**File:** `public/manifest.json`

```json
{
  "name": "Max Craic Poker",
  "version": "1.0.0",
  "description": "Win real money from poker tournament profits through transparent raffles",
  "icon_url": "https://mcp-world.vercel.app/mcp-logo.png",
  "home_url": "https://mcp-world.vercel.app/mini-app",
  "privacy_policy_url": "https://mcp-world.vercel.app/privacy",
  "terms_of_service_url": "https://mcp-world.vercel.app/terms",
  "supported_platforms": ["world_app"],
  "permissions": {
    "verify": true,
    "wallet_auth": true
  }
}
```

---

## 8. KEY DIFFERENCES FROM BASE VERSION

| Feature | Base Version | World Version |
|---------|--------------|---------------|
| **Auth** | Farcaster MiniApp SDK | SIWE (World Wallet) |
| **Verification** | Farcaster account | World ID (Orb verification) |
| **Chain** | Base (Chain ID: 8453) | World Chain (Chain ID: 4801) |
| **SDK** | @farcaster/miniapp-sdk | @worldcoin/minikit-js |
| **Wallet** | Coinbase Smart Wallet | World Wallet |
| **Sybil Resistance** | 1 entry per Farcaster account | 1 entry per World ID (iris scan) |
| **USDC Contract** | Base mainnet USDC | World Chain USDC |
| **Entry Platform Tag** | `platform: 'farcaster'` or `'base'` | `platform: 'world'` |

---

## 9. IMPLEMENTATION PHASES

### Phase 1: Project Setup (Day 1)
- [x] Research World Mini Apps docs
- [ ] Create project structure
- [ ] Install dependencies
- [ ] Configure MiniKitProvider
- [ ] Set up environment variables

### Phase 2: Authentication (Day 2)
- [ ] Implement SIWE wallet auth
- [ ] Create nonce API route
- [ ] Build wallet connect UI
- [ ] Test authentication flow

### Phase 3: World ID Integration (Day 2-3)
- [ ] Set up Developer Portal action
- [ ] Implement verification UI
- [ ] Create verification API route
- [ ] Test proof verification

### Phase 4: Core Features (Day 3-4)
- [ ] Port raffle entry logic
- [ ] Adapt Redis schema for World
- [ ] Port countdown timer
- [ ] Port winner display
- [ ] Test raffle flow end-to-end

### Phase 5: Admin & Payouts (Day 4-5)
- [ ] Port admin dashboard
- [ ] Configure World Chain USDC
- [ ] Implement payout logic
- [ ] Test draw mechanism

### Phase 6: Deployment (Day 5-6)
- [ ] Create Vercel project
- [ ] Configure environment vars
- [ ] Deploy to production
- [ ] Create manifest.json
- [ ] Submit to World App (if required)

### Phase 7: Testing & Launch (Day 6-7)
- [ ] Test in World App
- [ ] Fix critical bugs
- [ ] Get initial users
- [ ] Document for grant application

---

## 10. TESTING CHECKLIST

### Pre-Deployment
- [ ] MiniKit SDK initializes without errors
- [ ] World App detection works (MiniKit.isInstalled())
- [ ] SIWE authentication completes successfully
- [ ] World ID verification proof validates
- [ ] Raffle entry stores in Redis
- [ ] Entry count increments correctly
- [ ] Countdown timer displays accurately

### In World App
- [ ] Mini App loads without purple screen hang
- [ ] Wallet connection prompts appear
- [ ] World ID verification drawer opens
- [ ] Entry submission succeeds
- [ ] Winner display renders correctly
- [ ] Admin dashboard accessible
- [ ] Draw executes without errors
- [ ] USDC contract address resolves

### Edge Cases
- [ ] Duplicate entry prevention
- [ ] Entry after draw completed (should fail)
- [ ] Invalid World ID proof rejection
- [ ] Network errors handled gracefully
- [ ] Missing environment variables caught

---

## 11. SUCCESS METRICS FOR GRANT

### Technical Deliverables
- ✅ Live app deployed on Vercel
- ✅ Accessible via World App
- ✅ World ID verification functional
- ✅ USDC payouts on World Chain
- ✅ Admin controls working
- ✅ Open-source code on GitHub

### User Metrics (Target)
- **Minimum:** 10 verified users
- **Goal:** 50+ verified users
- **Stretch:** 100+ entries across multiple draws

### Documentation
- [ ] README with setup instructions
- [ ] API documentation
- [ ] Deployment guide
- [ ] Video demo (optional but recommended)

---

## 12. RISKS & MITIGATIONS

| Risk | Impact | Mitigation |
|------|--------|------------|
| World ID setup complexity | High | Use Developer Portal guides, start early |
| SIWE implementation bugs | Medium | Use tested libraries (verifySiweMessage) |
| World Chain RPC issues | Medium | Use public Alchemy RPC, have backup |
| Manifest validation fails | Low | Follow official schema exactly |
| Redis conflicts with Base | High | Use platform-specific keys, test thoroughly |
| USDC contract on testnet | Low | Verify address on worldscan.org explorer |

---

## 13. POST-GRANT ROADMAP

### After Winning $50K Grant

**Immediate (Week 1-2):**
- Migrate to World Chain mainnet
- Implement real USDC payouts
- Add transaction history
- Improve error handling

**Short-term (Month 1-2):**
- A/B test raffle mechanics
- Add leaderboards for verified users
- Implement referral system (World ID verified refs)
- Integration with live streaming platforms

**Long-term (Month 3+):**
- White-label toolkit for other creators
- Token launch on World Chain
- Cross-chain raffle aggregation
- DAO governance for prize pools

---

## 14. REFERENCES

### Documentation
- [World Mini Apps Docs](https://docs.world.org/mini-apps)
- [World Chain Info](https://docs.world.org/world-chain/quick-start/info)
- [MiniKit SDK GitHub](https://github.com/worldcoin/minikit-js)
- [World Developer Portal](https://developer.worldcoin.org)

### Contract Addresses
- [World Chain USDC on WorldScan](https://worldscan.org/address/0x79a02482a880bce3f13e09da970dc34db4cd24d1)
- [USDC Contract Addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses)
- [Circle World Chain Announcement](https://www.circle.com/blog/now-live-native-usdc-and-cctp-v2-on-world-chain)

### RPC Providers
- [Alchemy World Chain](https://www.alchemy.com/rpc/worldchain)
- [World Chain on ChainList](https://chainlist.org/chain/480)

---

## 15. QUICK START COMMANDS

```bash
# Clone and setup
git clone <repo-url> mcp-world-app
cd mcp-world-app
pnpm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials

# Development
pnpm dev

# Build for production
pnpm build

# Deploy to Vercel
vercel --prod
```

---

**Document Status:** Ready for implementation
**Last Updated:** December 26, 2025
**Next Action:** Begin Phase 1 - Project Setup
