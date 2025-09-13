export async function uploadJobPhoto(file: File, userId: string): Promise<string> {
  // Prefer server-side upload via API route (bypasses RLS using service role)
  const form = new FormData()
  form.append('file', file)
  form.append('userId', userId)
  const res = await fetch('/api/upload', { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Upload failed')
  }
  const json = await res.json()
  return json.url as string
}
