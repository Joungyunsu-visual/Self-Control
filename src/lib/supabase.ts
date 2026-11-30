import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && key)

// PKCE: 매직링크가 ?code= 로 돌아와서 HashRouter의 # 과 충돌하지 않는다.
export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
