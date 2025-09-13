"use client"
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useParams } from 'next/navigation'

type Review = { id: string; rating: number; comment: string; created_at: string; reviewer_id: string }
type Job = { id: string; title: string; price: number; created_at: string }
type User = { id: string; name: string | null; avatar_url: string | null }

export default function ProfilePage() {
  const params = useParams<{ id: string }>()
  const userId = params.id
  const [user, setUser] = useState<User | null>(null)
  const [history, setHistory] = useState<Job[]>([])
  const [reviews, setReviews] = useState<Review[]>([])

  useEffect(() => {
    const load = async () => {
      const { data: u } = await supabase.from('users').select('id, name, avatar_url').eq('id', userId).single()
      setUser(u as User)
      const { data: jobs } = await supabase
        .from('jobs')
        .select('id, title, price, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      setHistory((jobs || []) as Job[])
      const { data: revs } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at, reviewer_id, reviewee_id')
        .eq('reviewee_id', userId)
        .order('created_at', { ascending: false })
      setReviews((revs || []) as Review[])
    }
    load()
  }, [userId])

  const avg = useMemo(() => {
    if (!reviews.length) return 0
    return Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10
  }, [reviews])

  return (
    <div className="space-y-6">
      <div className="card p-4 flex items-center gap-4">
        <img src={user?.avatar_url || `https://api.dicebear.com/8.x/identicon/svg?seed=${userId}`} alt="avatar" className="w-16 h-16 rounded-full" />
        <div>
          <h1 className="text-2xl font-bold">{user?.name || 'ユーザー'}</h1>
          <p className="text-sm text-gray-500">レビュー平均: {avg} / 5（{reviews.length}件）</p>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">過去の受託履歴</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {history.map((j) => (
            <div key={j.id} className="card p-3">
              <div className="font-semibold">{j.title}</div>
              <div className="text-sm text-gray-500">{new Date(j.created_at).toLocaleDateString()} ・ {j.price.toLocaleString()}円</div>
            </div>
          ))}
          {!history.length && <p className="text-sm text-gray-500">履歴はありません</p>}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">レビュー一覧</h2>
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="card p-3">
              <div className="font-semibold">評価: {r.rating} / 5</div>
              <div className="text-sm text-gray-500">{new Date(r.created_at).toLocaleString()}</div>
              <p className="mt-1 whitespace-pre-wrap">{r.comment}</p>
            </div>
          ))}
          {!reviews.length && <p className="text-sm text-gray-500">レビューはまだありません</p>}
        </div>
      </section>
    </div>
  )
}

