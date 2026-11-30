import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/useSession'
import { supabaseConfigured } from './lib/supabase'
import { ensureSeed, type SeedResult } from './lib/seed'
import TabBar from './components/TabBar'
import Login from './pages/Login'
import Today from './pages/Today'
import Sleep from './pages/Sleep'
import CalendarMonth from './pages/CalendarMonth'
import CalendarWeek from './pages/CalendarWeek'
import Money from './pages/Money'
import Stats from './pages/Stats'
import Settings from './pages/Settings'

export default function App() {
  const { session, loading } = useSession()
  const [seed, setSeed] = useState<SeedResult | null>(null)
  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return
    setSeed(null)
    ensureSeed().then(setSeed)
  }, [userId])

  if (!supabaseConfigured) {
    return <Notice text="Supabase 설정이 없어요. .env.local 또는 GitHub Secrets를 확인해주세요." />
  }
  if (loading) return <div className="screen" />
  if (!session) return <Login />
  if (seed === null) return <div className="screen" />
  if (seed === 'no-schema') {
    return <Notice text="데이터베이스 표가 아직 없어요. Supabase SQL Editor에서 supabase/schema.sql을 실행한 뒤 새로고침해주세요." />
  }

  return (
    <HashRouter>
      <div className="app">
        {seed === 'error' && (
          <div style={{ padding: '8px 20px', fontSize: 12, color: 'var(--warn)', background: 'var(--surface)' }}>
            기본 데이터를 만드는 중 문제가 생겼어요. 새로고침해보세요.
          </div>
        )}
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/sleep" element={<Sleep />} />
          <Route path="/calendar" element={<CalendarMonth />} />
          <Route path="/calendar/week" element={<CalendarWeek />} />
          <Route path="/money" element={<Money />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <TabBar />
      </div>
    </HashRouter>
  )
}

function Notice({ text }: { text: string }) {
  return (
    <div className="screen" style={{ justifyContent: 'center' }}>
      <p className="empty">{text}</p>
    </div>
  )
}
