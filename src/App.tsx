import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/useSession'
import { supabaseConfigured } from './lib/supabase'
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

  if (!supabaseConfigured) {
    return (
      <div className="screen">
        <p className="empty">Supabase 설정이 없어요. .env.local 또는 GitHub Secrets를 확인해주세요.</p>
      </div>
    )
  }
  if (loading) return <div className="screen" />
  if (!session) return <Login />

  return (
    <HashRouter>
      <div className="app">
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
