"use client"
import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

type Message = { id: string; job_id: string; sender_id: string; content: string; created_at: string }

export function Chat({ jobId }: { jobId: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [content, setContent] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('job_id', jobId)
        .order('created_at', { ascending: true })
      setMessages((data || []) as Message[])
    }
    load()
    const channel = supabase
      .channel(`messages-${jobId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `job_id=eq.${jobId}` }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message])
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [jobId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || !userId) return
    const { error } = await supabase.from('messages').insert({ job_id: jobId, sender_id: userId, content })
    if (!error) setContent('')
  }

  return (
    <div className="card p-3 h-[70vh] flex flex-col">
      <div className="font-semibold mb-2">チャット</div>
      <div className="flex-1 overflow-y-auto space-y-2">
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] p-2 rounded ${m.sender_id === userId ? 'bg-blue-600 text-white ml-auto' : 'bg-gray-200 dark:bg-gray-800'}`}>
            <div className="text-xs opacity-75">{new Date(m.created_at).toLocaleTimeString()}</div>
            <div>{m.content}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form className="mt-2 flex gap-2" onSubmit={send}>
        <input value={content} onChange={(e) => setContent(e.target.value)} placeholder="メッセージを入力" />
        <button type="submit">送信</button>
      </form>
    </div>
  )
}

