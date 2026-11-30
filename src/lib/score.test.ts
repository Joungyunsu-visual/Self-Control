import { describe, expect, it } from 'vitest'
import { controlScore, planPoints, routinePoints, sleepPoints } from './score'

describe('sleepPoints', () => {
  it('기록 없으면 0', () => expect(sleepPoints(null)).toBe(0))
  it('목표 ±30분 이내 40', () => {
    expect(sleepPoints(0)).toBe(40)
    expect(sleepPoints(30)).toBe(40)
    expect(sleepPoints(-30)).toBe(40)
  })
  it('일찍 자면 감점 없음', () => expect(sleepPoints(-120)).toBe(40))
  it('이후 30분마다 -10', () => {
    expect(sleepPoints(31)).toBe(30)
    expect(sleepPoints(60)).toBe(30)
    expect(sleepPoints(61)).toBe(20)
    expect(sleepPoints(90)).toBe(20)
    expect(sleepPoints(120)).toBe(10)
    expect(sleepPoints(150)).toBe(0)
  })
  it('최소 0', () => expect(sleepPoints(600)).toBe(0))
})

describe('routinePoints', () => {
  it('비율 × 40', () => {
    expect(routinePoints(2, 4)).toBe(20)
    expect(routinePoints(4, 4)).toBe(40)
    expect(routinePoints(0, 4)).toBe(0)
  })
  it('대상 없으면 40', () => expect(routinePoints(0, 0)).toBe(40))
})

describe('planPoints', () => {
  it('비율 × 20', () => expect(planPoints(1, 2)).toBe(10))
  it('지나간 일정 없으면 20', () => expect(planPoints(0, 0)).toBe(20))
})

describe('controlScore', () => {
  it('합계 반올림', () => {
    // 수면 40분 늦음 30 + 루틴 2/4 20 + 계획 2/3 13.33 = 63.33
    expect(controlScore({ bedLateMin: 40, routinesDone: 2, routinesTotal: 4, pastEventsDone: 2, pastEventsTotal: 3 })).toBe(63)
  })
  it('만점 100', () => {
    expect(controlScore({ bedLateMin: 0, routinesDone: 4, routinesTotal: 4, pastEventsDone: 0, pastEventsTotal: 0 })).toBe(100)
  })
})
