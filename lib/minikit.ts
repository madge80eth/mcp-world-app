import { MiniKit } from '@worldcoin/minikit-js'

export function isMiniKit(): boolean {
  if (typeof window === 'undefined') return false
  return MiniKit.isInstalled()
}
