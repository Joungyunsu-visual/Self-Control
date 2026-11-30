import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import Placeholder from '../components/Placeholder'

export default function Settings() {
  const { session } = useSession()
  return (
    <Placeholder title="설정">
      <div className="card">
        <span style={{ fontSize: 13, color: 'var(--sub)' }}>로그인 계정</span>
        <span>{session?.user.email}</span>
        <button className="btn ghost" style={{ border: '1px solid var(--line)' }} onClick={() => supabase.auth.signOut()}>
          로그아웃
        </button>
      </div>
    </Placeholder>
  )
}
