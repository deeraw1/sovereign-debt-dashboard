import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Sovereign Debt Dashboard',
  description: 'IMF-aligned debt sustainability analysis — multi-country comparison, trajectory, and risk flags',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
