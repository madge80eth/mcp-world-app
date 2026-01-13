import { NextRequest, NextResponse } from 'next/server'
import { Redis } from '@upstash/redis'
import { checkAndResetSession, getTournamentsData } from '@/lib/session'
import { getUserStats, incrementTournamentsAssigned } from '@/lib/redis'
import { Winner, DrawResult } from '@/types'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

export async function POST(request: NextRequest) {
  try {
    await checkAndResetSession()

    const entries = await redis.hgetall('raffle_entries')

    if (!entries || Object.keys(entries).length === 0) {
      return NextResponse.json(
        { success: false, message: 'No entries found' },
        { status: 400 }
      )
    }

    // Convert entries to array
    const entryArray: any[] = []
    for (const [address, data] of Object.entries(entries)) {
      try {
        if (typeof data === 'string' && !data.startsWith('{')) continue
        const parsed = typeof data === 'string' ? JSON.parse(data) : data
        entryArray.push({
          walletAddress: address,
          ...parsed
        })
      } catch (parseErr) {
        console.error(`Failed to parse entry for ${address}:`, parseErr)
      }
    }

    if (entryArray.length < 6) {
      return NextResponse.json(
        { success: false, message: `Need at least 6 entries for draw. Currently have ${entryArray.length}` },
        { status: 400 }
      )
    }

    // Load tournaments data
    const tournamentsData = await getTournamentsData()
    if (!tournamentsData || !tournamentsData.tournaments) {
      return NextResponse.json({
        success: false,
        message: 'No tournaments data available'
      }, { status: 500 })
    }

    const tournaments = tournamentsData.tournaments
    if (!Array.isArray(tournaments) || tournaments.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No tournaments available'
      }, { status: 500 })
    }

    // Shuffle and select 6 unique winners
    const shuffled = [...entryArray].sort(() => Math.random() - 0.5)
    const uniqueWinners = Array.from(new Set(shuffled.map(e => e.walletAddress)))
      .slice(0, 6)
      .map(address => shuffled.find(e => e.walletAddress === address)!)

    // Prize structure
    const prizeStructure = [
      { position: 1 as const, basePercent: 6 },
      { position: 2 as const, basePercent: 5 },
      { position: 3 as const, basePercent: 4.5 },
      { position: 4 as const, basePercent: 4 },
      { position: 5 as const, basePercent: 3.5 },
      { position: 6 as const, basePercent: 3 }
    ]

    const shuffledTournaments = [...tournaments].sort(() => Math.random() - 0.5)

    // Create winner objects
    const winners: Winner[] = await Promise.all(
      uniqueWinners.map(async (entry, idx) => {
        const stats = await getUserStats(entry.walletAddress)
        const hasStreak = stats.currentStreak === 3

        const basePercent = prizeStructure[idx].basePercent
        const streakMultiplier = hasStreak ? 1.5 : 1
        const finalPercent = basePercent * streakMultiplier

        await incrementTournamentsAssigned(entry.walletAddress)

        return {
          walletAddress: entry.walletAddress,
          position: prizeStructure[idx].position,
          assignedTournament: shuffledTournaments[idx]?.name || 'TBD',
          basePercentage: basePercent,
          sharingBonus: 0,
          streakMultiplier,
          finalPercentage: finalPercent,
          tournamentResult: 'pending' as const,
          payout: 0
        }
      })
    )

    const drawResult: DrawResult = {
      drawId: `draw-${Date.now()}`,
      timestamp: Date.now(),
      winners
    }

    // Store draw result
    await redis.set('raffle_winners', JSON.stringify(drawResult))

    console.log('✅ Draw completed successfully')

    return NextResponse.json({
      success: true,
      winners,
      totalEntries: entryArray.length,
      message: 'Winners drawn successfully!'
    })

  } catch (error) {
    console.error('Draw error:', error)
    return NextResponse.json(
      { success: false, message: 'Draw failed', error: String(error) },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const winnersData = await redis.get('raffle_winners')

    if (!winnersData) {
      return NextResponse.json(
        { success: false, message: 'No winners drawn yet' },
        { status: 404 }
      )
    }

    const parsed = typeof winnersData === 'string' ? JSON.parse(winnersData) : winnersData

    return NextResponse.json({
      success: true,
      ...parsed
    })

  } catch (error) {
    console.error('Get winners error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to get winners' },
      { status: 500 }
    )
  }
}
