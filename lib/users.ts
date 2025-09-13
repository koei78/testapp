import { supabase } from './supabaseClient'

export async function ensureUserRow() {
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return
  const name = (user.user_metadata as any)?.full_name || (user.user_metadata as any)?.name || user.email?.split('@')[0] || 'ユーザー'
  const avatar_url = (user.user_metadata as any)?.avatar_url || null
  await supabase.from('users').upsert({ id: user.id, name, avatar_url }, { onConflict: 'id' })
}

