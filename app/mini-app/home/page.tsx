'use client'

import { useEffect, useState } from 'react'
import { MiniKit, VerifyCommandInput, VerificationLevel } from '@worldcoin/minikit-js'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

export default function HomePage() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [isVerified, setIsVerified] = useState(false)
  const [hasEntered, setHasEntered] = useState(false)
  const [totalEntries, setTotalEntries] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nullifierHash, setNullifierHash] = useState<string | null>(null)

  useEffect(() => {
    checkStatus()
  }, [])

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/status')
      const data = await res.json()
      if (data.success) {
        setTotalEntries(data.totalEntries)
      }
    } catch (err) {
      console.error('Failed to fetch status:', err)
    }
  }

  const handleWalletConnect = async () => {
    if (!MiniKit.isInstalled()) {
      setError('Please open this app in World App')
      return
    }

    try {
      setLoading(true)
      setError(null)

      // Get nonce from backend
      const nonceRes = await fetch('/api/siwe-nonce')
      const { nonce } = await nonceRes.json()

      // Request wallet auth
      const { finalPayload } = await MiniKit.commandsAsync.walletAuth({
        nonce,
        expirationTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        statement: 'Sign in to Max Craic Poker for tournament rewards'
      })

      if (finalPayload.status === 'success') {
        setWalletAddress(finalPayload.address)
        console.log('✅ Wallet connected:', finalPayload.address)
      } else {
        setError('Wallet connection failed')
      }
    } catch (err) {
      console.error('Wallet connect error:', err)
      setError('Failed to connect wallet')
    } finally {
      setLoading(false)
    }
  }

  const handleWorldIDVerify = async () => {
    if (!MiniKit.isInstalled()) {
      setError('Please open this app in World App')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const verifyPayload: VerifyCommandInput = {
        action: process.env.NEXT_PUBLIC_WORLD_ID_ACTION || 'raffle-entry-verification',
        verification_level: VerificationLevel.Orb
      }

      const { finalPayload } = await MiniKit.commandsAsync.verify(verifyPayload)

      if (finalPayload.status === 'success') {
        // Send proof to backend
        const verifyRes = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payload: finalPayload,
            action: process.env.NEXT_PUBLIC_WORLD_ID_ACTION,
            walletAddress
          })
        })

        const verifyData = await verifyRes.json()

        if (verifyData.success) {
          setIsVerified(true)
          setNullifierHash(verifyData.nullifier_hash)
          console.log('✅ World ID verified')
        } else {
          setError('World ID verification failed')
        }
      } else {
        setError('World ID verification cancelled')
      }
    } catch (err) {
      console.error('World ID verify error:', err)
      setError('Failed to verify World ID')
    } finally {
      setLoading(false)
    }
  }

  const handleEnter = async () => {
    if (!walletAddress) {
      setError('Please connect wallet first')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const enterRes = await fetch('/api/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          nullifierHash: isVerified ? nullifierHash : undefined
        })
      })

      const enterData = await enterRes.json()

      if (enterData.success) {
        setHasEntered(true)
        setTotalEntries(enterData.totalEntries)
        console.log('✅ Entry confirmed!')
      } else {
        setError(enterData.error || 'Failed to enter')
      }
    } catch (err) {
      console.error('Entry error:', err)
      setError('Failed to enter')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-purple-800 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Max Craic Poker</h1>
          <p className="text-purple-200">Win real money from tournament profits</p>
        </div>

        {/* Main Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 mb-6">
          <div className="text-center mb-6">
            <div className="text-5xl font-bold text-white mb-2">{totalEntries}</div>
            <div className="text-purple-200">Total Entries</div>
          </div>

          {/* Status Messages */}
          {error && (
            <div className="bg-red-500/20 border border-red-500 rounded-lg p-4 mb-4 flex items-start gap-2">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
              <p className="text-red-100 text-sm">{error}</p>
            </div>
          )}

          {hasEntered && (
            <div className="bg-green-500/20 border border-green-500 rounded-lg p-4 mb-4 flex items-start gap-2">
              <CheckCircle2 className="text-green-500 flex-shrink-0 mt-0.5" size={20} />
              <p className="text-green-100 text-sm">You're entered! Winners announced before tournament starts.</p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            {!walletAddress && (
              <button
                onClick={handleWalletConnect}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Connecting...
                  </>
                ) : (
                  'Connect Wallet'
                )}
              </button>
            )}

            {walletAddress && !isVerified && (
              <button
                onClick={handleWorldIDVerify}
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Verifying...
                  </>
                ) : (
                  'Verify with World ID'
                )}
              </button>
            )}

            {walletAddress && !hasEntered && (
              <button
                onClick={handleEnter}
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Entering...
                  </>
                ) : (
                  'Enter for Tournament Rewards (Free!)'
                )}
              </button>
            )}
          </div>

          {/* Wallet Status */}
          {walletAddress && (
            <div className="mt-6 p-4 bg-white/5 rounded-lg">
              <div className="text-sm text-purple-200 mb-1">Connected Wallet</div>
              <div className="text-white font-mono text-xs break-all">
                {walletAddress}
              </div>
              {isVerified && (
                <div className="mt-2 flex items-center gap-2 text-green-400 text-sm">
                  <CheckCircle2 size={16} />
                  World ID Verified
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info Card */}
        <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6">
          <h3 className="text-white font-semibold mb-3">How it works</h3>
          <ul className="space-y-2 text-purple-200 text-sm">
            <li>🎰 Enter free for tournament profit equity</li>
            <li>🔒 World ID verification for sybil resistance</li>
            <li>🏆 6 winners assigned to upcoming tournaments</li>
            <li>💰 Winners get % of profits if tournament cashes</li>
            <li>📊 100% transparent on-chain results</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
