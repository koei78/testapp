"use client"
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function ReviewPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const router = useRouter()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [targetUserId, setTargetUserId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: job } = await supabase.from('jobs').select('user_id').eq('id', jobId).single()
      if (job) setTargetUserId((job as any).user_id)
    }
    load()
  }, [jobId])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return setError('コメントは必須です')
    setError(null)
    setSubmitting(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('ログインが必要です')
      const { error } = await supabase.from('reviews').insert({
        job_id: jobId,
        reviewer_id: user.id,
        reviewee_id: targetUserId,
        rating,
        comment,
      })
      if (error) throw error
      router.push(`/jobs/${jobId}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold mb-4">レビューを投稿</h1>
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="block mb-1">星 (1〜5)</label>
          <input type="range" min={1} max={5} value={rating} onChange={(e) => setRating(Number(e.target.value))} />
          <div className="text-sm text-gray-500">選択: {rating}</div>
        </div>
        <div>
          <label className="block mb-1">コメント</label>
          <textarea rows={5} value={comment} onChange={(e) => setComment(e.target.value)} required />
        </div>
        {error && <p className="text-red-600">{error}</p>}
        <button disabled={submitting}>{submitting ? '送信中...' : 'レビューを送信'}</button>
      </form>
    </div>
  )
}

