import { describe, expect, it } from 'vitest'
import { addDays, clockToNight, fmtDur, logicalDay, nightMin, seoulDate } from './time'
import { goalNight, toNights } from './sleep'

describe('time', () => {
  it('서울 날짜', () => {
    // 2026-12-01 16:00 UTC = 12-02 01:00 KST
    expect(seoulDate(new Date('2026-12-01T16:00:00Z'))).toBe('2026-12-02')
  })
  it('새벽 5시 전은 전날', () => {
    expect(logicalDay(new Date('2026-12-02T02:00:00+09:00'))).toBe('2026-12-01')
    expect(logicalDay(new Date('2026-12-02T05:00:00+09:00'))).toBe('2026-12-02')
  })
  it('밤 축', () => {
    expect(nightMin(new Date('2026-12-02T01:00:00+09:00'))).toBe(180)
    expect(nightMin(new Date('2026-12-01T23:30:00+09:00'))).toBe(90)
    expect(clockToNight(21 * 60)).toBe(-60)
  })
  it('날짜 더하기', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'))
  it('시간 포맷', () => expect(fmtDur(450)).toBe('7h 30m'))
})

describe('sleep', () => {
  it('목표', () => expect(goalNight('01:00:00', '09:00:00')).toEqual({ bed: 180, wake: 660, dur: 480 }))
  it('깬 날짜 귀속 + 본잠 선택', () => {
    const nights = toNights([
      { id: 'a', slept_at: '2026-12-02T01:40:00+09:00', woke_at: '2026-12-02T09:10:00+09:00', condition: null, note: null },
      { id: 'b', slept_at: '2026-12-02T14:00:00+09:00', woke_at: '2026-12-02T14:30:00+09:00', condition: null, note: null },
      { id: 'c', slept_at: '2026-12-03T00:00:00+09:00', woke_at: null, condition: null, note: null },
    ])
    expect(nights).toHaveLength(1)
    expect(nights[0].day).toBe('2026-12-02')
    expect(nights[0].bedN).toBe(220)
    expect(nights[0].durMin).toBe(450)
  })
})
