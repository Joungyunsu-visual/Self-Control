import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

export interface Settings {
  bed_goal: string // 'HH:MM:SS'
  wake_goal: string
  monthly_budget: number
  day_starts_at: string
}

export interface SleepLog {
  id: string
  slept_at: string
  woke_at: string | null
  condition: number | null
  note: string | null
}

export interface Routine {
  id: string
  name: string
  days: number[]
  meta: string | null
  sort: number
  archived: boolean
}

export interface EventRow {
  id: string
  title: string
  kind: 'event' | 'work' | 'workout' | 'other'
  starts_at: string
  ends_at: string | null
  all_day: boolean
  status: 'planned' | 'done' | 'skipped'
  done_at: string | null
}

export const DEFAULT_SETTINGS: Settings = {
  bed_goal: '01:00:00',
  wake_goal: '09:00:00',
  monthly_budget: 3000000,
  day_starts_at: '05:00:00',
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const reload = useCallback(async () => {
    const { data } = await supabase.from('settings').select('bed_goal, wake_goal, monthly_budget, day_starts_at').maybeSingle()
    if (data) setSettings(data as Settings)
  }, [])
  useEffect(() => { reload() }, [reload])
  return { settings, reload }
}
