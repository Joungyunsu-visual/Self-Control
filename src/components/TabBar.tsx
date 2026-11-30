import { NavLink, useLocation } from 'react-router-dom'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 } as const

const tabs = [
  { to: '/', label: '오늘', match: (p: string) => p === '/' || p === '/settings',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...P} aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg> },
  { to: '/sleep', label: '수면', match: (p: string) => p.startsWith('/sleep'),
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...P} aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg> },
  { to: '/calendar', label: '캘린더', match: (p: string) => p.startsWith('/calendar'),
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...P} aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg> },
  { to: '/money', label: '지출', match: (p: string) => p.startsWith('/money'),
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...P} aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /><circle cx="16.5" cy="14.5" r="1.2" /></svg> },
  { to: '/stats', label: '기록', match: (p: string) => p.startsWith('/stats'),
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...P} aria-hidden="true"><path d="M5 19V11M12 19V5M19 19v-6" /></svg> },
]

export default function TabBar() {
  const { pathname } = useLocation()
  return (
    <nav className="tabbar">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} className={() => (t.match(pathname) ? 'active' : '')}>
          {t.icon}
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
