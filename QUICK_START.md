# Quick Start Guide - Max Craic Poker World App

## 🚀 60-Second Deployment

### Prerequisites
- Node.js 18+ installed
- Vercel account
- World App Developer account

### Deploy in 3 Commands

```bash
# 1. Install dependencies (already done)
cd mcp-world-app

# 2. Deploy to Vercel
vercel --prod

# 3. Configure environment in Vercel Dashboard
# Add WORLD_APP_ID from developer.worldcoin.org
```

---

## 📋 Essential Environment Variables

Copy these to Vercel Dashboard → Settings → Environment Variables:

```env
# Already Configured (from Base version)
UPSTASH_REDIS_REST_URL=https://moving-skink-24407.upstash.io
UPSTASH_REDIS_REST_TOKEN=AV9XAAIncDE3OGQ3OTdhMGY3NGI0YzY4YjU4ZTJkZWE0NzJjMDk1MXAxMjQ0MDc
ADMIN_RESET_KEY=h3j29fk18u

# YOU NEED TO ADD:
WORLD_APP_ID=app_xxxxx  # Get from developer.worldcoin.org
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app

# Pre-configured (testnet):
NEXT_PUBLIC_WORLD_ID_ACTION=raffle-entry-verification
NEXT_PUBLIC_CHAIN_ID=4801
NEXT_PUBLIC_RPC_URL=https://worldchain-sepolia.g.alchemy.com/public
NEXT_PUBLIC_USDC_CONTRACT=0x66145f38cBAC35Ca6F1Dfb4914dF98F1614aeA88
```

---

## 🔐 Get Your World App ID

1. Go to https://developer.worldcoin.org
2. Sign in with World ID
3. Create New Project
4. Go to "Incognito Actions" → Create Action
   - Name: `raffle-entry-verification`
   - Type: On-chain
5. Copy the `App ID` (starts with `app_`)

---

## ✅ Test in World App

1. Open World App on your phone
2. Go to Mini Apps
3. Enter: `https://your-app.vercel.app/mini-app`
4. Complete flow:
   - Connect Wallet (SIWE)
   - Verify with World ID
   - Enter Raffle

---

## 🎯 Grant Application Metrics

**Minimum Requirements:**
- ✅ Live deployment
- ✅ World ID verification working
- ⏳ 10+ unique verified users

**How to Track:**
```bash
# Check total entries
curl https://your-app.vercel.app/api/status

# View in admin dashboard
https://your-app.vercel.app/admin
```

---

## 📖 Full Documentation

- **Technical Details:** [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md)
- **Deployment Steps:** [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- **Project Overview:** [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
- **Setup Guide:** [README.md](README.md)

---

## 🆘 Quick Troubleshooting

**Build fails:**
```bash
npm run build
# Check for TypeScript errors
```

**World ID fails:**
- Verify `WORLD_APP_ID` matches Developer Portal
- Check action ID is correct
- Ensure app URL is whitelisted

**No entries showing:**
- Check Redis connection (UPSTASH credentials)
- View Vercel logs: `vercel logs --prod`

---

## 📞 Key URLs

- **Developer Portal:** https://developer.worldcoin.org
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Upstash Console:** https://console.upstash.com
- **World Chain Explorer:** https://worldscan.org

---

## ⏱️ Timeline

- **Setup World ID:** 30 minutes
- **Deploy to Vercel:** 15 minutes
- **Test in World App:** 30 minutes
- **First Users:** 24 hours
- **Grant Metrics:** 3-7 days

---

## 🎉 Success Checklist

- [ ] Vercel deployment live
- [ ] World ID action created
- [ ] Environment variables configured
- [ ] App loads in World App
- [ ] SIWE authentication works
- [ ] World ID verification works
- [ ] Raffle entry successful
- [ ] 10+ verified users acquired
- [ ] Grant application submitted

---

**Status:** ✅ READY TO DEPLOY
**Next Step:** Deploy to Vercel → Configure World ID → Test → Launch!
