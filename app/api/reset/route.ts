import { NextRequest, NextResponse } from 'next/server'
import { Redis } from '@upstash/redis'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { adminKey } = body

    // Verify admin key
    if (adminKey !== process.env.ADMIN_RESET_KEY) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Clear raffle data
    await redis.del('raffle_entries')
    await redis.del('raffle_winners')

    console.log('✅ Raffle reset complete')

    return NextResponse.json({
      success: true,
      message: 'Raffle reset successfully'
    })

  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json(
      { success: false, message: 'Reset failed', error: String(error) },
      { status: 500 }
    )
  }
}
