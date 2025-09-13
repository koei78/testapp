import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceKey) {
      return NextResponse.json({ error: 'Missing Supabase configs' }, { status: 500 })
    }
    const admin = createClient(url, serviceKey)

    const form = await request.formData()
    const file = form.get('file') as File | null
    const userId = (form.get('userId') as string | null) || 'anonymous'
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })

    const name = (file as any).name || 'upload'
    const ext = name.includes('.') ? name.split('.').pop() : 'bin'
    const filePath = `${userId}/${Date.now()}.${ext}`

    const { error } = await admin.storage.from('job-photos').upload(filePath, file, { upsert: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const { data } = admin.storage.from('job-photos').getPublicUrl(filePath)
    return NextResponse.json({ url: data.publicUrl, path: filePath })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Upload failed' }, { status: 500 })
  }
}

