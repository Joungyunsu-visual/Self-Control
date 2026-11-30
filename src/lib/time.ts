// 모든 시간 계산은 Asia/Seoul(UTC+9, 서머타임 없음) 기준.
const OFFSET_MS = 9 * 60 * 60 * 1000
const pad = (n: number) => String(n).padStart(2, '0')

export function seoulParts(d: Date) {
  const s = new Date(d.getTime() + OFFSET_MS)
  return {
    y: s.getUTCFullYear(), m: s.getUTCMonth() + 1, d: s.getUTCDate(),
    h: s.getUTCHours(), min: s.getUTCMinutes(), dow: s.getUTCDay(),
  }
}

/** 서울 달력 날짜 'YYYY-MM-DD' */
export function seoulDate(d: Date): string {
  const p = seoulParts(d)
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`
}

export function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** 분 → 'HH:MM' (24시간 넘어가면 감아서) */
export function hm(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export function fmtHM(d: Date): string {
  const p = seoulParts(d)
  return `${pad(p.h)}:${pad(p.min)}`
}

/** 앱의 '하루': 새벽 경계(기본 05:00) 이전은 전날로 친다. */
export function logicalDay(d: Date = new Date(), startMin = 300): string {
  return seoulDate(new Date(d.getTime() - startMin * 60000))
}

/** 날짜의 서울 시각 → Date. day='2026-12-01', min=300 → 12/1 05:00 KST */
export function seoulAt(day: string, min = 0): Date {
  return new Date(new Date(`${day}T00:00:00+09:00`).getTime() + min * 60000)
}

export function addDays(day: string, n: number): string {
  const t = new Date(`${day}T00:00:00Z`)
  t.setUTCDate(t.getUTCDate() + n)
  return t.toISOString().slice(0, 10)
}

export function dowOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay()
}

export const DOW_KO = ['일', '월', '화', '수', '목', '금', '토']

/** '12월 1일 화요일' */
export function koDate(day: string): string {
  const [, m, d] = day.split('-').map(Number)
  return `${m}월 ${d}일 ${DOW_KO[dowOf(day)]}요일`
}

/** 밤 축: 22:00 = 0분. 01:00 → 180, 21:00 → -60. 12:00~21:59 는 음수. */
export function nightMin(d: Date): number {
  const p = seoulParts(d)
  return clockToNight(p.h * 60 + p.min)
}
export function clockToNight(clockMin: number): number {
  return clockMin >= 720 ? clockMin - 1320 : clockMin + 120
}
export function nightToClock(n: number): string {
  return hm(n + 1320)
}

/** 분 → '7h 30m' */
export function fmtDur(min: number): string {
  const t = Math.max(0, Math.round(min))
  return `${Math.floor(t / 60)}h ${t % 60}m`
}

/** datetime-local 입력값 변환 (서울 기준) */
export function toLocalInput(d: Date): string {
  return `${seoulDate(d)}T${fmtHM(d)}`
}
export function fromLocalInput(s: string): Date {
  return new Date(`${s}:00+09:00`)
}
