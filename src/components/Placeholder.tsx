import type { ReactNode } from 'react'

export default function Placeholder({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <main className="screen">
      <div className="screen-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {sub && <span className="sub">{sub}</span>}
          <h1>{title}</h1>
        </div>
      </div>
      {children ?? (
        <div className="card">
          <p className="empty" style={{ margin: 0 }}>준비 중인 화면이에요.</p>
        </div>
      )}
    </main>
  )
}
