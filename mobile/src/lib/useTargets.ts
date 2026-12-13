import { useCallback } from 'react'
import { api, query } from './api'
import { useAuth } from './auth'
import { addDays, missingProfile, targetsFor, weightOn, type Goal, type Measurement, type StepCount, type Targets, type WeightGoal, type WorkoutDaySummary } from './shared'
import { useAsync } from './useAsync'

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
    (date: string): Targets | null => {
      const weightKg = weightOn(date, weights)
      if (weightKg == null || !raw) return null
      return targetsFor({ profile, weightKg, date, goal: weightGoal, steps, workouts: raw.workouts })
    },
    [raw, user],
  )

  return {
    ...state,
    data: raw
      ? {
          targetsOn,
          goal,
          latestWeight: weights[0] ? { date: weights[0].date, weightKg: weights[0].weightKg } : null,
          missing: missingProfile(profile),
        }
      : null,
  }
}
