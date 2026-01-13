'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [drawResult, setDrawResult] = useState<any>(null)

  const handleDraw = async () => {
    try {
      setLoading(true)
      setMessage(null)

      const res = await fetch('/api/draw', { method: 'POST' })
      const data = await res.json()

      if (data.success) {
        setDrawResult(data)
        setMessage({ type: 'success', text: `Draw completed! ${data.winners.length} winners selected.` })
      } else {
        setMessage({ type: 'error', text: data.message || 'Draw failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to execute draw' })
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    if (!adminKey) {
      setMessage({ type: 'error', text: 'Admin key required' })
      return
    }

    try {
      setLoading(true)
      setMessage(null)

      const res = await fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey })
      })

      const data = await res.json()

      if (data.success) {
        setMessage({ type: 'success', text: 'Raffle reset successfully!' })
        setDrawResult(null)
      } else {
        setMessage({ type: 'error', text: data.message || 'Reset failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to reset raffle' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Admin Dashboard</h1>

        {/* Status Messages */}
        {message && (
          <div className={`p-4 rounded-lg mb-6 ${
            message.type === 'success' ? 'bg-green-500/20 border border-green-500 text-green-100' : 'bg-red-500/20 border border-red-500 text-red-100'
          }`}>
            {message.text}
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Execute Draw</h2>
            <p className="text-purple-200 text-sm mb-4">
              Select 6 winners from current raffle entries
            </p>
            <button
              onClick={handleDraw}
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Drawing...
                </>
              ) : (
                'Execute Draw'
              )}
            </button>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Reset Raffle</h2>
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Admin Key"
              className="w-full bg-white/10 border border-purple-500/30 rounded-lg px-4 py-2 text-white placeholder-purple-300/50 mb-3 focus:outline-none focus:border-purple-500"
            />
            <button
              onClick={handleReset}
              disabled={loading || !adminKey}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Resetting...
                </>
              ) : (
                'Reset Raffle'
              )}
            </button>
          </div>
        </div>

        {/* Draw Results */}
        {drawResult && drawResult.winners && (
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <h2 className="text-2xl font-semibold text-white mb-4">Winners</h2>
            <div className="space-y-3">
              {drawResult.winners.map((winner: any, idx: number) => (
                <div key={idx} className="bg-white/5 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-purple-300 text-sm">Position {winner.position}</span>
                      <div className="text-white font-mono text-sm mt-1">{winner.walletAddress}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-400 font-semibold">{winner.finalPercentage}%</div>
                      <div className="text-purple-300 text-xs">{winner.assignedTournament}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-purple-200 text-sm">
              Total Entries: {drawResult.totalEntries}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
