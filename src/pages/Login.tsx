import { useState } from 'react'
import { supabase } from '../lib/supabase'

// 혼자 쓰는 앱: Supabase 대시보드에서 만든 계정으로 이메일 + 비밀번호 로그인.
// (아이폰 홈 화면 앱은 사파리와 저장 공간이 달라 매직링크가 맞지 않는다.)
export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const canSubmit = email.trim() !== '' && password !== '' && !busy

  const login = async () => {
    if (!canSubmit) return
    setBusy(true)
    setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setMsg('이메일 또는 비밀번호가 맞지 않아요.')
  }

  return (
    <main className="screen" style={{ justifyContent: 'center', maxWidth: 480, margin: '0 auto', width: '100%', height: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--sub)' }}>jngys.log</span>
        <h1 style={{ margin: 0, fontSize: 26, letterSpacing: -0.5 }}>로그인</h1>
      </div>
      <form
        className="card" style={{ gap: 12 }}
        onSubmit={(e) => { e.preventDefault(); login() }}
      >
        <input
          className="input" type="email" inputMode="email" autoComplete="username" placeholder="이메일"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="input" type="password" autoComplete="current-password" placeholder="비밀번호"
          value={password} onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn" type="submit" disabled={!canSubmit}>
          {busy ? '로그인 중' : '로그인'}
        </button>
        {msg && <span style={{ fontSize: 13, color: 'var(--warn)' }}>{msg}</span>}
      </form>
    </main>
  )
}
