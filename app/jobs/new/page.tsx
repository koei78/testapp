"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import { uploadJobPhoto } from '@/lib/storage'
import { MapEmbed } from '@/components/MapEmbed'

export default function NewJobPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState<number>(0)
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('ログインが必要です')

      let photo_url: string | null = null
      if (file) {
        photo_url = await uploadJobPhoto(file, user.id)
      }

      const { data, error } = await supabase
        .from('jobs')
        .insert({ title, description, price, location, photo_url, user_id: user.id })
        .select()
        .single()
      if (error) throw error

      router.push(`/jobs/${data.id}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">依頼の掲載</h1>
      <form className="space-y-4 max-w-xl" onSubmit={onSubmit}>
        <div>
          <label className="block mb-1">タイトル</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div>
          <label className="block mb-1">詳細説明</label>
          <textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} required />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block mb-1">金額 (円)</label>
            <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} min={0} required />
          </div>
          <div className="flex-1">
            <label className="block mb-1">希望日時</label>
            <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block mb-1">場所</label>
          <input placeholder="住所やランドマーク" value={location} onChange={(e) => setLocation(e.target.value)} required />
          {location && (
            <div className="mt-2">
              <MapEmbed address={location} />
            </div>
          )}
        </div>
        <div>
          <label className="block mb-1">写真</label>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        {error && <p className="text-red-600">{error}</p>}
        <button disabled={submitting}>{submitting ? '投稿中...' : '掲載する'}</button>
      </form>
    </div>
  )
}

