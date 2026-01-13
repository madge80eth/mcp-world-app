import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import crypto from 'crypto'

export async function GET() {
  try {
    // Generate cryptographically secure nonce (min 8 alphanumeric characters)
    const nonce = crypto.randomUUID().replace(/-/g, '')

    // Store in HTTP-only secure cookie
    const cookieStore = await cookies()
    cookieStore.set('siwe', nonce, {
      secure: true,
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 // 24 hours
    })

    return NextResponse.json({ nonce })
  } catch (error) {
    console.error('Nonce generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate nonce' },
      { status: 500 }
    )
  }
}
