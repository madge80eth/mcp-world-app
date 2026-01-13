import { NextRequest, NextResponse } from 'next/server'
import { verifyCloudProof } from '@worldcoin/minikit-js'
import { storeWorldIDVerification } from '@/lib/redis'

interface VerifyRequest {
  payload: any
  action: string
  signal?: string
  walletAddress?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: VerifyRequest = await request.json()
    const { payload, action, signal, walletAddress } = body

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Payload required' },
        { status: 400 }
      )
    }

    // Verify proof with Worldcoin cloud verification
    const app_id = process.env.WORLD_APP_ID as `app_${string}`

    if (!app_id || !app_id.startsWith('app_')) {
      console.error('Invalid WORLD_APP_ID:', app_id)
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const verifyRes = await verifyCloudProof(
      payload,
      app_id,
      action || process.env.NEXT_PUBLIC_WORLD_ID_ACTION!,
      signal
    )

    if (verifyRes.success) {
      // Store verification in Redis
      const nullifierHash = payload.nullifier_hash
      await storeWorldIDVerification(nullifierHash, walletAddress)

      console.log('✅ World ID verification successful:', nullifierHash)

      return NextResponse.json({
        success: true,
        nullifier_hash: nullifierHash
      })
    } else {
      console.log('❌ World ID verification failed:', verifyRes)

      return NextResponse.json(
        {
          success: false,
          error: 'Verification failed',
          code: verifyRes.code,
          detail: verifyRes.detail
        },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Verify error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        details: String(error)
      },
      { status: 500 }
    )
  }
}
