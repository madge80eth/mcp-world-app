import { NextRequest, NextResponse } from 'next/server'
import { Redis } from '@upstash/redis'
import { checkAndResetSession } from '@/lib/session'
import { updateUserStats, isWorldIDVerified } from '@/lib/redis'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

interface EntryRequest {
  walletAddress: string
  nullifierHash?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: EntryRequest = await request.json()
    const { walletAddress, nullifierHash } = body

    if (!walletAddress) {
      return NextResponse.json({
        success: false,
        error: 'Wallet address required'
      }, { status: 400 })
    }

    // Auto-reset if session changed
    await checkAndResetSession()

    // Block entries if winners already drawn
    const winnersData = await redis.get('raffle_winners')
    if (winnersData) {
      return NextResponse.json({
        success: false,
        error: 'Draw has already been completed. Cannot enter after winners are selected.'
      }, { status: 400 })
    }

    // Check if already entered
    const existingEntry = await redis.hget('raffle_entries', walletAddress)
    if (existingEntry) {
      const entry = typeof existingEntry === 'string'
        ? JSON.parse(existingEntry)
        : existingEntry

      return NextResponse.json({
        success: true,
        message: 'Already entered!',
        alreadyEntered: true,
        entry
      })
    }

    // Verify World ID (optional but recommended)
    let worldIdVerified = false
    if (nullifierHash) {
      worldIdVerified = await isWorldIDVerified(nullifierHash)
    }

    // Create entry
    const entry = {
      walletAddress,
      platform: 'world',
      timestamp: Date.now(),
      ticketCount: 1, // Basic 1 entry (can enhance with ticket system later)
      worldIdVerified
    }

    // Store entry in current draw pool
    await redis.hset('raffle_entries', { [walletAddress]: JSON.stringify(entry) })

    console.log(`🎫 ${walletAddress} entered draw${worldIdVerified ? ' (World ID verified)' : ''}`)

    // Update persistent entry history
    const historyKey = 'entry_history'
    const existingHistory = await redis.hget(historyKey, walletAddress)

    let historyData
    if (existingHistory) {
      const parsed = typeof existingHistory === 'string' ? JSON.parse(existingHistory) : existingHistory
      historyData = {
        totalEntries: parsed.totalEntries + 1,
        lastEntry: new Date().toISOString(),
        firstEntry: parsed.firstEntry,
        sessions: [...(parsed.sessions || []), new Date().toISOString()]
      }
    } else {
      historyData = {
        totalEntries: 1,
        lastEntry: new Date().toISOString(),
        firstEntry: new Date().toISOString(),
        sessions: [new Date().toISOString()]
      }
    }

    await redis.hset(historyKey, { [walletAddress]: JSON.stringify(historyData) })

    // Get total entries count
    const totalEntries = await redis.hlen('raffle_entries')

    // Get sessionId for draw tracking
    const tournamentsPath = require('path').join(process.cwd(), 'public', 'tournaments.json')
    let drawId = `draw-${Date.now()}`
    try {
      const tournamentsFile = require('fs').readFileSync(tournamentsPath, 'utf-8')
      const tournamentsData = JSON.parse(tournamentsFile)
      drawId = tournamentsData.sessionId || drawId
    } catch (e) {
      // Fallback to timestamp-based ID
    }

    // Update user stats for streak tracking
    await updateUserStats(walletAddress, drawId)

    return NextResponse.json({
      success: true,
      message: 'Successfully entered!',
      entry,
      totalEntries,
      worldIdVerified
    })

  } catch (error) {
    console.error('Entry error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: String(error)
    }, { status: 500 })
  }
}
