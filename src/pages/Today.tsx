import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSettings, type EventRow, type Routine, type SleepLog } from '../lib/db'
import { controlScore } from '../lib/score'
import { goalNight, toNights, type Night } from '../lib/sleep'
import { addDays, dowOf, fmtDur, fmtHM, koDate, logicalDay, nightToClock, seoulAt, timeToMin } from '../lib/time'

const BAR_SPAN = 840 // 22:00 ~ 12:00

export default function Today() {
  const { settings } = useSettings()
  const startMin = timeToMin(settings.day_starts_at)
  const [now, setNow] = useState(() => new Date())
  const day = logicalDay(now, startMin)

  const [night, setNight] = useState<Night | null>(null)
  const [events, setEvents] = useState<EventRow[]>([])
  const [routines, setRoutines] = useState<Routine[]>([])
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const load = useCallback(async () => {
    const [s, e, r, c] = await Promise.all([
      supabase.from('sleep_logs').select('*')
        .gte('woke_at', seoulAt(day).toISOString()).lt('woke_at', seoulAt(addDays(day, 1)).toISOString()),
      supabase.from('events').select('*')
        .gte('starts_at', seoulAt(day, startMin).toISOString()).lt('starts_at', seoulAt(addDays(day, 1), startMin).toISOString())
        .order('starts_at'),
      supabase.from('routines').select('*').eq('archived', false).order('sort'),
      supabase.from('routine_checks').select('routine_id').eq('day', day),
    ])
    setNight(toNights((s.data ?? []) as SleepLog[])[0] ?? null)
    setEvents((e.data ?? []) as EventRow[])
    setRoutines(((r.data ?? []) as Routine[]).filter((x) => x.days.includes(dowOf(day))))
    setChecked(new Set((c.data ?? []).map((x) => x.routine_id as string)))
    setLoaded(true)
  }, [day, startMin])

  useEffect(() => { load() }, [load])

  const toggleRoutine = async (id: string) => {
    const on = checked.has(id)
    const next = new Set(checked)
    if (on) next.delete(id)
    else next.add(id)
    setChecked(next)
    const { error } = on
      ? await supabase.from('routine_checks').delete().eq('routine_id', id).eq('day', day)
      : await supabase.from('routine_checks').insert({ routine_id: id, day })
    if (error) load()
  }

  const toggleEvent = async (ev: EventRow) => {
    const done = ev.status !== 'done'
    const patch = done ? { status: 'done', done_at: new Date().toISOString() } : { status: 'planned', done_at: null }
    setEvents((xs) => xs.map((x) => (x.id === ev.id ? ({ ...x, ...patch } as EventRow) : x)))
    const { error } = await supabase.from('events').update(patch).eq('id', ev.id)
    if (error) load()
  }

  const goal = goalNight(settings.bed_goal, settings.wake_goal)
  const past = events.filter((e) => !e.all_day && new Date(e.starts_at) <= now)
  const score = controlScore({
    bedLateMin: night ? night.bedN - goal.bed : null,
    routinesDone: routines.filter((r) => checked.has(r.id)).length,
    routinesTotal: routines.length,
    pastEventsDone: past.filter((e) => e.status === 'done').length,
    pastEventsTotal: past.length,
  })
  const doneCount = routines.filter((r) => checked.has(r.id)).length

  return (
    <main className="screen">
      <div className="screen-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="sub">{koDate(day)}</span>
          <h1>오늘</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
            <span style={{ fontSize: 11, color: 'var(--sub)' }}>컨트롤 점수</span>
            <span className="num" style={{ fontSize: 30, fontWeight: 700, color: 'var(--accent)', lineHeight: 1 }}>
              {loaded ? score : '–'}
            </span>
          </div>
          <Link to="/settings" className="icon-btn" aria-label="설정" style={{ marginRight: -10 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
            </svg>
          </Link>
        </div>
      </div>

      <SleepCard night={night} goalBed={goal.bed} loaded={loaded} />

      <div className="card" style={{ gap: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>타임라인</span>
          <span style={{ fontSize: 11, color: 'var(--sub)' }}>계획 / 실제</span>
        </div>
        <Timeline events={events} now={now} bedGoal={nightToClock(goal.bed)} onToggle={toggleEvent} />
        {loaded && events.length === 0 && (
          <p className="empty" style={{ margin: '6px 0 0', fontSize: 13 }}>오늘 일정이 없어요. 캘린더에서 일정을 추가하면 여기에 보여요.</p>
        )}
      </div>

      <div className="card" style={{ gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>오늘의 규칙</span>
          <span className="num" style={{ fontSize: 12, color: 'var(--sub)' }}>{doneCount} / {routines.length}</span>
        </div>
        {loaded && routines.length === 0 && <p className="empty" style={{ margin: 0, fontSize: 13 }}>오늘 해당하는 규칙이 없어요.</p>}
        {routines.map((r) => {
          const done = checked.has(r.id)
          return (
            <button
              key={r.id} aria-pressed={done} onClick={() => toggleRoutine(r.id)}
              style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, fontSize: 14, color: done ? 'var(--sub)' : 'var(--text)' }}
            >
              <span style={{
                width: 22, height: 22, borderRadius: 7, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: `1.5px solid ${done ? 'var(--accent)' : 'var(--muted-border)'}`, background: done ? 'var(--accent)' : 'transparent',
              }}>
                {done && (
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#0F1012" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span style={{ flexGrow: 1 }}>{r.name}</span>
              {r.meta && <span style={{ fontSize: 11, color: 'var(--sub)' }}>{r.meta}</span>}
            </button>
          )
        })}
      </div>
    </main>
  )
}

function SleepCard({ night, goalBed, loaded }: { night: Night | null; goalBed: number; loaded: boolean }) {
  const pct = (n: number) => `${(Math.min(Math.max(n, 0), BAR_SPAN) / BAR_SPAN) * 100}%`
  const late = night ? Math.round(night.bedN - goalBed) : 0
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: 'var(--sleep)', fontWeight: 500 }}>어젯밤 수면</span>
        {night && (
          <span style={{ fontSize: 12, color: late > 0 ? 'var(--warn)' : 'var(--accent)' }}>
            {late > 0 ? `목표보다 ${late}분 늦게 잠듦` : late === 0 ? '목표 시각에 잠듦' : `목표보다 ${-late}분 일찍 잠듦`}
          </span>
        )}
      </div>
      {!night ? (
        <p className="empty" style={{ margin: 0, fontSize: 13 }}>
          {loaded ? <>아직 수면 기록이 없어요. 오늘 밤 <Link to="/sleep">지금 잠들기</Link>를 눌러보세요.</> : ' '}
        </p>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span className="num" style={{ fontSize: 28, fontWeight: 700 }}>{fmtDur(night.durMin)}</span>
            <span className="num" style={{ fontSize: 14, color: 'var(--sub)' }}>
              {fmtHM(new Date(night.log.slept_at))} → {fmtHM(new Date(night.log.woke_at!))}
            </span>
          </div>
          <div style={{ position: 'relative', height: 8, background: 'var(--line)', borderRadius: 4 }}>
            <div style={{ position: 'absolute', left: pct(night.bedN), width: `calc(${pct(night.wakeN)} - ${pct(night.bedN)})`, top: 0, bottom: 0, background: 'var(--sleep)', borderRadius: 4 }} />
            <div style={{ position: 'absolute', left: pct(goalBed), top: -3, width: 2, height: 14, background: 'var(--text)' }} />
          </div>
          <div className="num" style={{ position: 'relative', height: 12, fontSize: 10, color: 'var(--sub)' }}>
            <span style={{ position: 'absolute', left: 0 }}>22:00</span>
            <span style={{ position: 'absolute', left: pct(goalBed), transform: 'translateX(-50%)' }}>목표 {nightToClock(goalBed)}</span>
            <span style={{ position: 'absolute', left: pct(480), transform: 'translateX(-50%)' }}>06:00</span>
            <span style={{ position: 'absolute', right: 0 }}>12:00</span>
          </div>
        </>
      )}
    </div>
  )
}

function Timeline({ events, now, bedGoal, onToggle }: {
  events: EventRow[]; now: Date; bedGoal: string; onToggle: (e: EventRow) => void
}) {
  const nowIdx = events.findIndex((e) => !e.all_day && new Date(e.starts_at) > now)
  const current = events.find((e) => !e.all_day && new Date(e.starts_at) <= now && e.ends_at && new Date(e.ends_at) > now)
  const nowRow = (
    <Fragment key="now">
      <span className="num" style={{ color: 'var(--accent)', fontWeight: 700 }}>{fmtHM(now)}</span>
      <span style={{ width: 12, height: 2, background: 'var(--accent)' }} />
      <span style={{ color: 'var(--accent)', fontWeight: 500 }}>지금{current ? ` · ${current.title}` : ''}</span>
      <span />
    </Fragment>
  )
  const rows: ReactNode[] = []
  events.forEach((e, i) => {
    if (i === nowIdx) rows.push(nowRow)
    const start = new Date(e.starts_at)
    const done = e.status === 'done'
    const doneAt = e.done_at ? new Date(e.done_at) : null
    rows.push(
      <button key={e.id} className="row-btn" onClick={() => onToggle(e)} aria-pressed={done} aria-label={`${e.title} ${done ? '완료 취소' : '완료로 표시'}`}>
        <span className="num" style={{ color: 'var(--sub)' }}>{e.all_day ? '종일' : fmtHM(start)}</span>
        <span style={{
          width: 8, height: 8, borderRadius: 4, boxSizing: 'border-box',
          ...(done ? { background: 'var(--accent)' } : { border: '1.5px solid var(--muted-border)' }),
        }} />
        <span style={{ color: e.status === 'skipped' ? 'var(--sub)' : undefined, textDecoration: e.status === 'skipped' ? 'line-through' : undefined, minHeight: 24, display: 'flex', alignItems: 'center' }}>
          {e.title}
        </span>
        {done ? (
          doneAt ? (
            <span className="num" style={{ fontSize: 11, color: doneAt.getTime() - start.getTime() > 5 * 60000 ? 'var(--warn)' : 'var(--accent)' }}>{fmtHM(doneAt)}</span>
          ) : <span style={{ fontSize: 11, color: 'var(--accent)' }}>완료</span>
        ) : <span />}
      </button>,
    )
  })
  if (nowIdx === -1) rows.push(nowRow)
  rows.push(
    <Fragment key="bed">
      <span className="num" style={{ color: 'var(--sleep)' }}>{bedGoal}</span>
      <span style={{ width: 8, height: 8, borderRadius: 4, border: '1.5px solid var(--sleep)', boxSizing: 'border-box' }} />
      <span style={{ color: 'var(--sleep)' }}>취침 목표</span>
      <span />
    </Fragment>,
  )
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '44px 12px minmax(0, 1fr) auto', columnGap: 8, rowGap: 9, alignItems: 'center', fontSize: 13 }}>
      {rows}
    </div>
  )
}
