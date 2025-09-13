"use client"
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { JobCard } from '@/components/JobCard'
import { geocodeAddress, haversineDistanceKm } from '@/lib/maps'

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

export default function HomePage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'new' | 'price' | 'distance'>('new')
  const [query, setQuery] = useState('')
  const [originLatLng, setOriginLatLng] = useState<{ lat: number; lng: number } | null>(null)
  const [geocodeCache, setGeocodeCache] = useState<Record<string, { lat: number; lng: number }>>({})

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })
      if (!error && data) setJobs(data as Job[])
      setLoading(false)
    }
    load()
  }, [])

  const distances = useMemo(() => {
    const map: Record<string, number> = {}
    if (!originLatLng) return map
    const compute = async () => {
      const cache = { ...(geocodeCache || {}) }
      for (const j of jobs) {
        if (!cache[j.location]) {
          const geo = await geocodeAddress(j.location)
          if (geo) cache[j.location] = geo
        }
        const dest = cache[j.location]
        if (dest) map[j.id] = haversineDistanceKm(originLatLng.lat, originLatLng.lng, dest.lat, dest.lng)
      }
      setGeocodeCache(cache)
    }
    compute()
    return map
  }, [originLatLng, jobs])

  const sorted = useMemo(() => {
    let list = jobs.filter(j => !query || j.location.includes(query) || j.title.includes(query))
    if (sortBy === 'new') list = [...list].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    if (sortBy === 'price') list = [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'distance' && originLatLng) list = [...list].sort((a, b) => (distances[a.id] ?? Infinity) - (distances[b.id] ?? Infinity))
    return list
  }, [jobs, sortBy, query, originLatLng, distances])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query) return setOriginLatLng(null)
    const geo = await geocodeAddress(query)
    if (geo) setOriginLatLng(geo)
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex gap-2">
        <input placeholder="場所で検索 (例: 渋谷駅)" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="w-40" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
          <option value="new">新着順</option>
          <option value="price">金額順</option>
          <option value="distance">距離順</option>
        </select>
        <button type="submit">検索</button>
      </form>

      {loading ? (
        <div>読み込み中...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((j) => (
            <JobCard key={j.id} job={j} distanceKm={originLatLng ? distances[j.id] : undefined} />
          ))}
        </div>
      )}
    </div>
  )
}

