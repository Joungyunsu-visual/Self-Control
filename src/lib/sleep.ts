import type { SleepLog } from './db'
import { DOW_KO, addDays, clockToNight, dowOf, nightMin, nightToClock, seoulDate, timeToMin } from './time'

export interface Night {
  log: SleepLog
  day: string // 깬 날짜 (서울)
  bedN: number // 밤 축 분 (22:00 = 0)
  wakeN: number
  durMin: number
}

/** 완료된 기록을 밤 데이터로. 같은 날 여러 개면 가장 먼저 잠든 기록(본잠)을 쓴다. */
export function toNights(logs: SleepLog[]): Night[] {
  const byDay = new Map<string, Night>()
  for (const log of logs) {
    if (!log.woke_at) continue
    const slept = new Date(log.slept_at)
    const woke = new Date(log.woke_at)
    const durMin = (woke.getTime() - slept.getTime()) / 60000
    if (durMin <= 0) continue
    const bedN = nightMin(slept)
    const n: Night = { log, day: seoulDate(woke), bedN, wakeN: bedN + durMin, durMin }
    const prev = byDay.get(n.day)
    if (!prev || slept.getTime() < new Date(prev.log.slept_at).getTime()) byDay.set(n.day, n)
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
}

export function goalNight(bedGoal: string, wakeGoal: string) {
  const bed = clockToNight(timeToMin(bedGoal))
  let wake = clockToNight(timeToMin(wakeGoal))
  if (wake <= bed) wake += 1440
  return { bed, wake, dur: wake - bed }
}

/** 목표보다 늦게 잔 날: 목표 +30분 초과 (점수 기준과 동일) */
export const LATE_TOLERANCE = 30

export interface SleepStats {
  avgBedN: number
  avgDur: number
  stdBed: number
}

export function sleepStats(nights: Night[]): SleepStats | null {
  if (nights.length === 0) return null
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const beds = nights.map((n) => n.bedN)
  const avgBedN = mean(beds)
  const stdBed = Math.sqrt(mean(beds.map((b) => (b - avgBedN) ** 2)))
  return { avgBedN, avgDur: mean(nights.map((n) => n.durMin)), stdBed }
}

/** 규칙 기반 패턴 문장 1개 */
export function patternSentence(nights: Night[], goalBedN: number): string {
  if (nights.length < 3) return '기록이 3일 이상 쌓이면 수면 패턴을 알려드릴게요.'
  const stats = sleepStats(nights)!
  const latest = nights.reduce((a, b) => (b.bedN > a.bedN ? b : a))
  // 깬 날 기준이라 잠든 요일은 그 전날
  const bedDow = DOW_KO[dowOf(addDays(latest.day, -1))]
  const vsAvg = Math.round(latest.bedN - stats.avgBedN)
  const late = Math.round(stats.avgBedN - goalBedN)
  let s = `${bedDow}요일 밤에 가장 늦게 잤어요(${nightToClock(latest.bedN)}). 평균보다 ${vsAvg}분 늦어요.`
  if (late > LATE_TOLERANCE) s += ` 평균 취침이 목표보다 ${late}분 늦으니, 이번 주는 30분만 당겨보세요.`
  else if (stats.stdBed > 60) s += ' 평균은 괜찮지만 취침 시각이 들쭉날쭉해요. 같은 시간에 눕는 게 먼저예요.'
  else s += ' 목표 근처를 잘 지키고 있어요.'
  return s
}
