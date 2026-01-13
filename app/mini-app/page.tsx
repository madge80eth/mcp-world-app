'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MiniKit } from '@worldcoin/minikit-js'

export default function MiniAppEntry() {
  const router = useRouter()

  useEffect(() => {
    // Signal to World App that we're ready
    if (typeof window !== 'undefined' && MiniKit.isInstalled()) {
      console.log('✅ MiniKit detected, app is running in World App')
    }

    // Redirect to home page
    router.push('/mini-app/home')
  }, [router])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-purple-800 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
        <p className="text-white text-xl">Loading Max Craic Poker...</p>
      </div>
    </div>
  )
}
