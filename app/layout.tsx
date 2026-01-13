import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Max Craic Poker - World App',
  description: 'Win tournament profit equity - get paid when assigned tournaments cash',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
