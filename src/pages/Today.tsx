import { Link } from 'react-router-dom'
import Placeholder from '../components/Placeholder'

export default function Today() {
  const d = new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long' })
  return (
    <>
      <Link
        to="/settings" className="icon-btn" aria-label="설정"
        style={{ position: 'absolute', right: 8, top: 'calc(12px + env(safe-area-inset-top))' }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
        </svg>
      </Link>
      <Placeholder title="오늘" sub={d} />
    </>
  )
}
