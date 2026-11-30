import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const send = async () => {
    setBusy(true)
    setMsg('')
    const redirect = window.location.origin + window.location.pathname
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect } })
    setBusy(false)
    if (error) setMsg('메일을 보내지 못했어요. 잠시 후 다시 시도해주세요.')
    else setSent(true)
  }

  // 아이폰 홈 화면 앱은 사파리와 저장 공간이 달라서 링크 대신 코드 입력으로 로그인한다.
  const verify = async () => {
    setBusy(true)
    setMsg('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setMsg('코드가 맞지 않거나 만료됐어요.')
  }

  return (
    <main className="screen" style={{ justifyContent: 'center', maxWidth: 480, margin: '0 auto', width: '100%', height: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--sub)' }}>셀프 컨트롤</span>
        <h1 style={{ margin: 0, fontSize: 26, letterSpacing: -0.5 }}>로그인</h1>
      </div>
      <div className="card" style={{ gap: 12 }}>
        {!sent ? (
          <>
            <input
              className="input" type="email" inputMode="email" autoComplete="email" placeholder="이메일"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && email) send() }}
            />
            <button className="btn" disabled={!email || busy} onClick={send}>
              {busy ? '보내는 중' : '로그인 메일 받기'}
            </button>
          </>
        ) : (
          <>
            <p className="empty" style={{ margin: 0 }}>
              {email}로 메일을 보냈어요. 메일의 링크를 누르거나, 홈 화면 앱에서는 메일에 적힌 코드를 입력하세요.
            </p>
            <input
              className="input num" inputMode="numeric" autoComplete="one-time-code" placeholder="6자리 코드" maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => { if (e.key === 'Enter' && code.length >= 6) verify() }}
            />
            <button className="btn" disabled={code.length < 6 || busy} onClick={verify}>
              {busy ? '확인 중' : '코드로 로그인'}
            </button>
            <button className="btn ghost" onClick={() => { setSent(false); setCode('') }}>이메일 다시 입력</button>
          </>
        )}
        {msg && <span style={{ fontSize: 13, color: 'var(--warn)' }}>{msg}</span>}
      </div>
    </main>
  )
}
