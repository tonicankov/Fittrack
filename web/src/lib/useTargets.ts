import { useCallback } from 'react'
import { api, query } from '../api/client'
import type { Goal, Measurement, StepCount, WorkoutDaySummary } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { addDays } from './format'
import { missingProfile, targetsFor, weightOn, type Targets, type WeightGoal } from './nutrition'
import { useAsync } from './useAsync'

export interface TargetData {
  /** The targets of a day in the loaded range, or null without a profile or weigh-in. */
  targetsOn: (date: string) => Targets | null
  goal: Goal | null
  latestWeight: { date: string; weightKg: number } | null
  steps: Map<string, number>
  missing: string[]
}

/** Loads what the calorie and protein targets need for the days from `from` to `to`. */
export function useTargets(from: string, to: string) {
  const { user } = useAuth()

  const state = useAsync(async () => {
    const range = query({ from: addDays(from, -6), to })
    const [measurements, steps, workouts, goals] = await Promise.all([
      api.get<Measurement[]>('/api/measurements'),
      api.get<StepCount[]>(`/api/steps${range}`),
      api.get<WorkoutDaySummary[]>(`/api/workouts/summary${range}`),
      api.get<Goal[]>('/api/goals'),
    ])
    return { measurements, steps, workouts, goals }
  }, [from, to])

  const profile = {
    sex: user?.sex ?? null,
    birthYear: user?.birthYear ?? null,
    heightCm: user?.heightCm ?? null,
    activityLevel: user?.activityLevel ?? null,
    dietStyle: user?.dietStyle ?? null,
  }

  const raw = state.data
  const goal = raw?.goals.find((g) => g.metric === 'BodyWeight' && g.status === 'Active') ?? null
  const weightGoal: WeightGoal | null = goal ? { targetKg: goal.targetValue, targetDate: goal.targetDate } : null
  const steps = new Map((raw?.steps ?? []).map((s) => [s.date, s.steps]))
  const weights = raw?.measurements ?? []

  const targetsOn = useCallback(
    (date: string) => {
      const weightKg = weightOn(date, weights)
      if (weightKg == null || !raw) return null
      return targetsFor({ profile, weightKg, date, goal: weightGoal, steps, workouts: raw.workouts })
    },
    // Recomputed whenever the data or the profile changes
    [raw, user],
  )

  const data: TargetData = {
    targetsOn,
    goal,
    latestWeight: weights[0] ? { date: weights[0].date, weightKg: weights[0].weightKg } : null,
    steps,
    missing: missingProfile(profile),
  }

  return { ...state, data: raw ? data : null }
}
