import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { useSettings } from '../lib/db'
import Placeholder from '../components/Placeholder'

export default function Settings() {
  const { session } = useSession()
  const { settings, reload } = useSettings()
  const [bed, setBed] = useState('')
  const [wake, setWake] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setBed(settings.bed_goal.slice(0, 5))
    setWake(settings.wake_goal.slice(0, 5))
  }, [settings])

  const dirty = bed !== settings.bed_goal.slice(0, 5) || wake !== settings.wake_goal.slice(0, 5)

  const save = async () => {
    const { error } = await supabase.from('settings')
      .update({ bed_goal: bed, wake_goal: wake, updated_at: new Date().toISOString() })
      .eq('user_id', session!.user.id)
    setMsg(error ? '저장하지 못했어요.' : '저장했어요.')
    if (!error) reload()
  }

  return (
    <Placeholder title="설정">
      <div className="card" style={{ gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>수면 목표</span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label className="field">목표 취침
            <input className="input num" type="time" value={bed} onChange={(e) => { setBed(e.target.value); setMsg('') }} />
          </label>
          <label className="field">목표 기상
            <input className="input num" type="time" value={wake} onChange={(e) => { setWake(e.target.value); setMsg('') }} />
          </label>
        </div>
        <button className="btn" disabled={!dirty || !bed || !wake} onClick={save}>저장</button>
        {msg && <span style={{ fontSize: 13, color: 'var(--sub)' }}>{msg}</span>}
      </div>
      <div className="card">
        <span style={{ fontSize: 13, color: 'var(--sub)' }}>로그인 계정</span>
        <span>{session?.user.email}</span>
        <button className="btn ghost" style={{ border: '1px solid var(--line)' }} onClick={() => supabase.auth.signOut()}>
          로그아웃
        </button>
      </div>
      <p style={{ fontSize: 12, color: 'var(--sub)', margin: 0 }}>루틴·카테고리·고정비·알림 관리는 다음 단계에서 추가돼요.</p>
    </Placeholder>
  )
}
