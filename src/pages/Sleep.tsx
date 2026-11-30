import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSettings, type SleepLog } from '../lib/db'
import { LATE_TOLERANCE, goalNight, patternSentence, sleepStats, toNights, type Night } from '../lib/sleep'
import { DOW_KO, addDays, dowOf, fmtDur, fmtHM, fromLocalInput, logicalDay, nightToClock, seoulAt, seoulDate, timeToMin, toLocalInput } from '../lib/time'
import Sheet from '../components/Sheet'

const CHART_H = 220
const CHART_SPAN = 720 // 22:00 ~ 10:00

type Editing =
  | { mode: 'wake'; open: SleepLog | null }
  | { mode: 'edit'; log: SleepLog }

export default function Sleep() {
  const { settings } = useSettings()
  const goal = goalNight(settings.bed_goal, settings.wake_goal)
  const today = logicalDay(new Date(), timeToMin(settings.day_starts_at))
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const firstDay = days[0]

  const [nights, setNights] = useState<Night[]>([])
  const [open, setOpen] = useState<SleepLog | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [editing, setEditing] = useState<Editing | null>(null)

  const load = useCallback(async () => {
    const [w, o] = await Promise.all([
      supabase.from('sleep_logs').select('*').gte('woke_at', seoulAt(firstDay).toISOString()).order('slept_at'),
      supabase.from('sleep_logs').select('*').is('woke_at', null).order('slept_at', { ascending: false }).limit(1),
    ])
    setNights(toNights((w.data ?? []) as SleepLog[]))
    setOpen(((o.data ?? []) as SleepLog[])[0] ?? null)
    setLoaded(true)
  }, [firstDay])

  useEffect(() => { load() }, [load])

  const toggleSleep = async () => {
    if (open) {
      setOpen(null)
      await supabase.from('sleep_logs').delete().eq('id', open.id)
    } else {
      const { data } = await supabase.from('sleep_logs').insert({ slept_at: new Date().toISOString() }).select().single()
      if (data) setOpen(data as SleepLog)
    }
  }

  const stats = sleepStats(nights)
  const byDay = new Map(nights.map((n) => [n.day, n]))
  const px = CHART_H / CHART_SPAN
  const y = (n: number) => Math.min(Math.max(n, 0), CHART_SPAN) * px
  const bedDiff = stats ? Math.round(stats.avgBedN - goal.bed) : 0

  return (
    <main className="screen">
      <div className="screen-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="sub">최근 7일</span>
          <h1>수면</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <button
          onClick={toggleSleep} disabled={!loaded}
          style={{
            all: 'unset', cursor: 'pointer', boxSizing: 'border-box', minHeight: 64, borderRadius: 16, padding: '0 16px',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2,
            background: open ? 'var(--line)' : 'var(--sleep)', color: open ? 'var(--sleep)' : 'var(--bg)',
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700 }}>{open ? '잠자는 중' : '지금 잠들기'}</span>
          <span style={{ fontSize: 11, opacity: 0.8 }}>{open ? `${fmtHM(new Date(open.slept_at))}부터 · 탭해서 취소` : '취침 시각 기록'}</span>
        </button>
        <button
          onClick={() => setEditing({ mode: 'wake', open })} disabled={!loaded}
          style={{
            all: 'unset', cursor: 'pointer', boxSizing: 'border-box', minHeight: 64, borderRadius: 16, padding: '0 16px',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2,
            background: open ? 'var(--accent)' : 'var(--surface)', color: open ? 'var(--bg)' : 'var(--text)',
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700 }}>기상 체크인</span>
          <span style={{ fontSize: 11, opacity: open ? 0.8 : 1, color: open ? undefined : 'var(--sub)' }}>
            {open ? '컨디션 함께 기록' : '잠든 시각도 직접 입력'}
          </span>
        </button>
      </div>

      <div className="card" style={{ padding: '14px 12px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>잠든 시간 · 깬 시간</span>
          <span style={{ fontSize: 11, color: 'var(--sub)' }}>목표 {nightToClock(goal.bed)}~{nightToClock(goal.wake)}</span>
        </div>
        {loaded && nights.length === 0 ? (
          <p className="empty" style={{ margin: 4, fontSize: 13 }}>
            아직 수면 기록이 없어요. 오늘 밤 '지금 잠들기'를 눌러보세요.
          </p>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 6 }}>
              <div className="num" style={{ width: 34, height: CHART_H, position: 'relative', fontSize: 10, color: 'var(--sub)' }}>
                {[0, 180, 360, 540, 720].map((n) => (
                  <span key={n} style={{ position: 'absolute', top: y(n) - 6, right: 0 }}>{nightToClock(n).slice(0, 2)}시</span>
                ))}
              </div>
              <div style={{ flexGrow: 1, height: CHART_H, position: 'relative', borderLeft: '1px solid var(--line)' }}>
                <div style={{
                  position: 'absolute', left: 0, right: 0, top: y(goal.bed), height: y(goal.wake) - y(goal.bed),
                  background: 'rgba(143,180,255,0.07)', borderTop: '1px dashed var(--sleep)', borderBottom: '1px dashed var(--sleep)',
                }} />
                <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', columnGap: 8, padding: '0 6px' }}>
                  {days.map((d) => {
                    const n = byDay.get(d)
                    return (
                      <div key={d} style={{ position: 'relative', height: CHART_H }}>
                        {n && (
                          <button
                            aria-label={`${d} 수면 기록 수정`} onClick={() => setEditing({ mode: 'edit', log: n.log })}
                            style={{
                              all: 'unset', cursor: 'pointer', position: 'absolute', left: 0, right: 0, borderRadius: 6,
                              top: y(n.bedN), height: Math.max(4, y(n.wakeN) - y(n.bedN)),
                              background: n.bedN - goal.bed > LATE_TOLERANCE ? 'var(--warn)' : 'var(--sleep)',
                            }}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <div style={{ width: 34 }} />
              <div style={{ flexGrow: 1, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', columnGap: 8, padding: '0 6px', fontSize: 11, textAlign: 'center' }}>
                {days.map((d) => (
                  <span key={d} style={{ color: d === today ? 'var(--accent)' : 'var(--sub)' }}>{DOW_KO[dowOf(d)]}</span>
                ))}
              </div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--sub)', padding: '0 4px' }}>막대를 누르면 시각을 고칠 수 있어요.</span>
          </>
        )}
      </div>

      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          <div className="stat">
            <span className="label">평균 취침</span>
            <span className="value">{nightToClock(stats.avgBedN)}</span>
            <span className="note" style={{ color: bedDiff > 0 ? 'var(--warn)' : 'var(--accent)' }}>
              {bedDiff > 0 ? `목표 +${bedDiff}분` : '목표 이내'}
            </span>
          </div>
          <div className="stat">
            <span className="label">평균 수면</span>
            <span className="value">{fmtDur(stats.avgDur)}</span>
            <span className="note" style={{ color: stats.avgDur >= goal.dur - 15 ? 'var(--accent)' : 'var(--warn)' }}>목표 {fmtDur(goal.dur)}</span>
          </div>
          <div className="stat">
            <span className="label">규칙성</span>
            <span className="value">±{Math.round(stats.stdBed)}분</span>
            <span className="note" style={{ color: 'var(--sub)' }}>취침 편차</span>
          </div>
        </div>
      )}

      {loaded && (
        <div className="card" style={{ gap: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--sleep)', fontWeight: 500 }}>이번 주 패턴</span>
          <span style={{ fontSize: 14, lineHeight: 1.6 }}>{patternSentence(nights, goal.bed)}</span>
        </div>
      )}

      {editing && (
        <SleepSheet
          editing={editing} goalBedClock={nightToClock(goal.bed)}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </main>
  )
}

function SleepSheet({ editing, goalBedClock, onClose, onSaved }: {
  editing: Editing; goalBedClock: string; onClose: () => void; onSaved: () => void
}) {
  const base = editing.mode === 'edit' ? editing.log : editing.open
  // 열린 기록 없이 기상 체크인: 잠든 시각 기본값 = 어젯밤 목표 취침
  const defaultSlept = () => {
    const now = new Date()
    const [h, m] = goalBedClock.split(':').map(Number)
    const cal = seoulDate(now)
    return seoulAt(h >= 12 ? addDays(cal, -1) : cal, h * 60 + m)
  }
  const [slept, setSlept] = useState(() => toLocalInput(base ? new Date(base.slept_at) : defaultSlept()))
  const [woke, setWoke] = useState(() => toLocalInput(base?.woke_at ? new Date(base.woke_at) : new Date()))
  const [condition, setCondition] = useState<number | null>(base?.condition ?? null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const save = async () => {
    const s = fromLocalInput(slept)
    const w = fromLocalInput(woke)
    const dur = (w.getTime() - s.getTime()) / 60000
    if (!(dur > 0)) return setMsg('깬 시각이 잠든 시각보다 뒤여야 해요.')
    if (dur > 20 * 60) return setMsg('수면이 20시간을 넘어요. 시각을 확인해주세요.')
    setBusy(true)
    const row = { slept_at: s.toISOString(), woke_at: w.toISOString(), condition }
    const { error } = base
      ? await supabase.from('sleep_logs').update(row).eq('id', base.id)
      : await supabase.from('sleep_logs').insert(row)
    setBusy(false)
    if (error) setMsg('저장하지 못했어요. 다시 시도해주세요.')
    else onSaved()
  }

  const remove = async () => {
    if (!base || !confirm('이 수면 기록을 삭제할까요?')) return
    await supabase.from('sleep_logs').delete().eq('id', base.id)
    onSaved()
  }

  return (
    <Sheet title={editing.mode === 'edit' ? '수면 기록 수정' : '기상 체크인'} onClose={onClose}>
      <label className="field">잠든 시각
        <input className="input num" type="datetime-local" value={slept} onChange={(e) => setSlept(e.target.value)} />
      </label>
      <label className="field">깬 시각
        <input className="input num" type="datetime-local" value={woke} onChange={(e) => setWoke(e.target.value)} />
      </label>
      <div className="field">
        <span>컨디션 (1 나쁨 ~ 5 최고)</span>
        <div className="seg">
          {[1, 2, 3, 4, 5].map((c) => (
            <button key={c} aria-pressed={condition === c} onClick={() => setCondition(condition === c ? null : c)}>{c}</button>
          ))}
        </div>
      </div>
      {msg && <span style={{ fontSize: 13, color: 'var(--warn)' }}>{msg}</span>}
      <button className="btn" disabled={busy} onClick={save}>{busy ? '저장 중' : editing.mode === 'edit' ? '저장' : '일어났어요'}</button>
      {editing.mode === 'edit' && <button className="btn danger" onClick={remove}>기록 삭제</button>}
    </Sheet>
  )
}
