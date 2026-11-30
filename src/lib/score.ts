// 컨트롤 점수 (0~100) — docs/SPEC.md 1. 오늘 > 컨트롤 점수

/**
 * 수면 40점. bedLateMin = 실제 취침 - 목표 취침 (분, 일찍 자면 음수).
 * 목표 +30분 이내 40점, 이후 30분마다 -10점, 최소 0. 기록 없으면 0.
 * 일찍 잔 것은 감점하지 않는다.
 */
export function sleepPoints(bedLateMin: number | null): number {
  if (bedLateMin == null) return 0
  const over = bedLateMin - 30
  if (over <= 0) return 40
  return Math.max(0, 40 - 10 * Math.ceil(over / 30))
}

/** 루틴 40점: 체크 수 / 대상 수. 대상 루틴이 없으면 만점. */
export function routinePoints(done: number, total: number): number {
  if (total <= 0) return 40
  return (Math.min(done, total) / total) * 40
}

/** 계획 20점: 지나간 일정 중 완료 비율. 지나간 일정이 없으면 만점. */
export function planPoints(pastDone: number, pastTotal: number): number {
  if (pastTotal <= 0) return 20
  return (Math.min(pastDone, pastTotal) / pastTotal) * 20
}

export interface ScoreInput {
  bedLateMin: number | null
  routinesDone: number
  routinesTotal: number
  pastEventsDone: number
  pastEventsTotal: number
}

export function controlScore(i: ScoreInput): number {
  return Math.round(
    sleepPoints(i.bedLateMin) +
      routinePoints(i.routinesDone, i.routinesTotal) +
      planPoints(i.pastEventsDone, i.pastEventsTotal),
  )
}
