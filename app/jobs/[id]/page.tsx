"use client"
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useParams, useRouter } from 'next/navigation'
import { MapEmbed } from '@/components/MapEmbed'
import { Chat } from '@/components/Chat'

type Job = {
  id: string
  title: string
  description: string
  price: number
  location: string
  photo_url: string | null
  user_id: string
  created_at: string
}

export default function JobDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('jobs').select('*').eq('id', params.id).single()
      setJob(data as Job)
      setLoading(false)
    }
    load()
  }, [params.id])

  const handleComplete = () => {
    router.push(`/reviews/${params.id}`)
  }

  if (loading) return <div>読み込み中...</div>
  if (!job) return <div>見つかりませんでした。</div>

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="card p-4">
          <div className="flex gap-4">
            {job.photo_url && (
              <img src={job.photo_url} alt={job.title} className="w-40 h-40 object-cover rounded" />
            )}
            <div className="flex-1">
              <h1 className="text-2xl font-bold mb-2">{job.title}</h1>
              <p className="text-sm text-gray-500 mb-2">{new Date(job.created_at).toLocaleString()}</p>
              <p className="whitespace-pre-wrap mb-4">{job.description}</p>
              <p className="font-semibold">金額: {job.price.toLocaleString()} 円</p>
              <p className="">場所: {job.location}</p>
            </div>
          </div>
          <div className="mt-4">
            <MapEmbed address={job.location} />
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">現地払い対応</h2>
            <button onClick={handleComplete}>完了してレビューへ</button>
          </div>
          <p className="text-sm text-gray-500">支払いは現地対応。アプリ上は記録のみ。</p>
        </div>
      </div>
      <div className="lg:col-span-1">
        <Chat jobId={params.id} />
      </div>
    </div>
  )
}

