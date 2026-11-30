import { supabase } from './supabase'

export type SeedResult = 'ok' | 'no-schema' | 'error'

const ALL = [0, 1, 2, 3, 4, 5, 6]

const ROUTINES = [
  { name: '09:00 전 기상', days: ALL, meta: null },
  { name: '크로스핏', days: [1, 3, 5], meta: '주 3회' },
  { name: '작업 블록 4시간', days: [1, 2, 3, 4, 5], meta: null },
  { name: '00:30 이후 폰 내려놓기', days: ALL, meta: null },
]

const VARIABLE = ['식비', '카페/간식', '전기차 충전', '대중교통', '하이패스', '주차', '담배', '술/유흥', '미용/의류', '여행', '생활/쇼핑', '기타']
const FIXED = ['주거(월세·관리비)', '대출이자', '보험/연금', '적금', '세무', '통신/구독', '운동']

// 금액은 0원 — 설정에서 사용자가 채운다. 카드 결제는 이미 기록한 지출의 정산이라 자동 기록하지 않는다.
const RECURRING: { name: string; day: number; category: string | null; auto: boolean }[] = [
  { name: '월세·관리비', day: 1, category: '주거(월세·관리비)', auto: true },
  { name: '국민연금·건강보험', day: 10, category: '보험/연금', auto: true },
  { name: '카드 결제', day: 10, category: null, auto: false },
  { name: '세무비', day: 20, category: '세무', auto: true },
  { name: '대출이자', day: 20, category: '대출이자', auto: true },
  { name: '작업실', day: 30, category: '주거(월세·관리비)', auto: true },
  { name: '청년미래적금', day: 30, category: '적금', auto: true },
]

let running: Promise<SeedResult> | null = null

/** 로그인 후 첫 실행 시 기본 데이터 생성. settings 행 생성이 성공한 경우에만 나머지를 만든다 (중복 방지). */
export function ensureSeed(): Promise<SeedResult> {
  running ??= doSeed().finally(() => { running = null })
  return running
}

async function doSeed(): Promise<SeedResult> {
  const existing = await supabase.from('settings').select('user_id').maybeSingle()
  if (existing.error) return isMissingTable(existing.error) ? 'no-schema' : 'error'
  if (existing.data) return 'ok'

  const created = await supabase.from('settings').insert({})
  if (created.error) return created.error.code === '23505' ? 'ok' : 'error'

  const r1 = await supabase.from('routines').insert(ROUTINES.map((r, i) => ({ ...r, sort: i })))
  const r2 = await supabase.from('expense_categories').insert([
    ...VARIABLE.map((name, i) => ({ name, is_fixed: false, sort: i })),
    ...FIXED.map((name, i) => ({ name, is_fixed: true, sort: 100 + i })),
  ])
  const cats = await supabase.from('expense_categories').select('id, name')
  const idOf = new Map((cats.data ?? []).map((c) => [c.name as string, c.id as string]))
  const r3 = await supabase.from('recurring_payments').insert(
    RECURRING.map((p) => ({
      name: p.name, day_of_month: p.day, amount: 0,
      category_id: p.category ? idOf.get(p.category) ?? null : null,
      auto_record: p.auto,
    })),
  )
  return r1.error || r2.error || r3.error ? 'error' : 'ok'
}

function isMissingTable(e: { code?: string; message?: string }) {
  return e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message ?? '')
}
