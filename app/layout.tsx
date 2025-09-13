import './globals.css'
import type { Metadata } from 'next'
import { Header } from '@/components/Header'

export const metadata: Metadata = {
  title: '地域お手伝いマッチング',
  description: '地域の助け合いを支えるマッチングアプリ',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="min-h-screen">
        <Header />
        <main className="container py-6">{children}</main>
      </body>
    </html>
  )
}

