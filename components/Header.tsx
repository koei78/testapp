"use client"
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { useEffect, useState } from 'react'
import { DarkModeToggle } from './theme/DarkModeToggle'
import { ensureUserRow } from '@/lib/users'

export function Header() {
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (uid) await ensureUserRow()
    })
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      const uid = s?.user?.id ?? null
      setUserId(uid)
      if (uid) await ensureUserRow()
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <header className="border-b border-gray-200 dark:border-gray-800">
      <div className="container flex items-center justify-between py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-bold">地域お手伝いマッチング</Link>
          <nav className="hidden sm:flex items-center gap-3 text-sm">
            <Link className="hover:underline" href="/jobs/new">依頼を掲載</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <DarkModeToggle />
          {userId ? (
            <>
              <Link className="text-sm underline" href={`/profile/${userId}`}>プロフィール</Link>
              <button className="bg-gray-700 hover:bg-gray-800" onClick={() => supabase.auth.signOut()}>ログアウト</button>
            </>
          ) : (
            <Link className="bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded text-white" href="/auth">ログイン</Link>
          )}
        </div>
      </div>
    </header>
  )
}
