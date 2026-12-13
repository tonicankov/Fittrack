// Daily calorie and macro targets, worked out from the profile, the latest weight,
// logged steps and logged workouts. The only goal a member sets is a target weight;
// everything here follows from it and the chosen diet style.

import type { ActivityLevel, DietStyle, Sex } from '../api/types'
import { addDays, parseDate } from './format'

export type Direction = 'lose' | 'gain' | 'maintain'

export interface BodyProfile {
  sex: Sex | null
  birthYear: number | null
  heightCm: number | null
  activityLevel: ActivityLevel | null
  /** Balanced when not chosen. */
  dietStyle?: DietStyle | null
}

export interface WorkoutLoad {
  date: string
  durationSeconds: number
  cardioSeconds: number
}

export interface WeightGoal {
  targetKg: number
  targetDate: string | null
}

export interface Targets {
  direction: Direction
  /** Resting energy (Mifflin-St Jeor). */
  bmr: number
  /** Resting energy plus everyday movement: steps if logged, otherwise the activity level. */
  dailyLife: number
  /** Average per day over the last 7 days of logged workouts. */
  exercise: number
  /** Calories that keep the weight where it is. */
  maintenance: number
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
  diet: DietStyle
  /** True when the everyday movement came from logged steps. */
  usedSteps: boolean
}

export const activityLevels: { value: ActivityLevel; label: string; hint: string; factor: number }[] = [
  { value: 'Sedentary', label: 'Mostly sitting', hint: 'Desk job, little walking', factor: 1.2 },
  { value: 'Light', label: 'Lightly active', hint: 'Some walking and standing', factor: 1.3 },
  { value: 'Active', label: 'On my feet', hint: 'Standing or walking most of the day', factor: 1.45 },
  { value: 'VeryActive', label: 'Physical work', hint: 'Lifting and carrying all day', factor: 1.6 },
]

/**
 * How the calories are split. Protein follows body weight, fat is a share of the calories
 * and carbs fill the rest.
 */
export const dietStyles: { value: DietStyle; label: string; hint: string; proteinPerKg: number; fatShare: number }[] = [
  { value: 'Balanced', label: 'Balanced', hint: 'A bit of everything', proteinPerKg: 1.8, fatShare: 0.3 },
  { value: 'HighProtein', label: 'High protein', hint: 'More protein, fewer carbs', proteinPerKg: 2.2, fatShare: 0.25 },
  { value: 'LowFat', label: 'Low fat', hint: 'Less fat, more carbs', proteinPerKg: 1.8, fatShare: 0.2 },
]

/** Grams of protein, carbs and fat for a day's calories. */
export function macroTargets(calories: number, weightKg: number, style: DietStyle | null | undefined) {
  const diet = dietStyles.find((d) => d.value === style) ?? dietStyles[0]
  const proteinG = Math.round(diet.proteinPerKg * weightKg)
  const fatG = Math.round((calories * diet.fatShare) / 9)
  const carbsG = Math.max(0, Math.round((calories - proteinG * 4 - fatG * 9) / 4))
  return { diet: diet.value, proteinG, carbsG, fatG }
}

/** The profile fields still missing before targets can be worked out. */
export function missingProfile(profile: BodyProfile): string[] {
  const missing: string[] = []
  if (!profile.sex) missing.push('sex')
  if (!profile.birthYear) missing.push('birth year')
  if (!profile.heightCm) missing.push('height')
  if (!profile.activityLevel) missing.push('activity level')
  return missing
}

export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'Male' ? 5 : -161)
}

/** Walking burns roughly 0.0005 kcal per step per kg. The first 2,000 steps are already in the resting baseline. */
export function stepCalories(steps: number, weightKg: number): number {
  return Math.max(0, steps - 2000) * 0.0005 * weightKg
}

/**
 * Extra calories of one workout above resting, from MET values:
 * strength training about 5 MET, cardio about 7 MET.
 */
export function workoutCalories(workout: Pick<WorkoutLoad, 'durationSeconds' | 'cardioSeconds'>, weightKg: number): number {
  const cardioHours = Math.min(workout.cardioSeconds, workout.durationSeconds) / 3600
  const strengthHours = Math.max(0, workout.durationSeconds - workout.cardioSeconds) / 3600
  return (5 - 1) * weightKg * strengthHours + (7 - 1) * weightKg * cardioHours
}

export function directionFor(currentKg: number, goal: WeightGoal | null): Direction {
  if (!goal) return 'maintain'
  const gap = goal.targetKg - currentKg
  if (gap <= -0.5) return 'lose'
  if (gap >= 0.5) return 'gain'
  return 'maintain'
}

const KCAL_PER_KG = 7700

/**
 * Daily surplus or deficit. Without a date: 500 kcal under to lose, 300 over to gain.
 * With a date: whatever reaches the target in time, kept within safe limits.
 */
export function adjustment(currentKg: number, goal: WeightGoal | null, date: string): number {
  const direction = directionFor(currentKg, goal)
  if (direction === 'maintain' || !goal) return 0

  const daysLeft = goal.targetDate ? Math.round((parseDate(goal.targetDate).getTime() - parseDate(date).getTime()) / 86_400_000) : 0
  const needed = daysLeft > 0 ? (Math.abs(goal.targetKg - currentKg) * KCAL_PER_KG) / daysLeft : null

  if (direction === 'lose') return -clamp(needed ?? 500, 250, 1000)
  return clamp(needed ?? 300, 150, 500)
}

interface TargetInputs {
  profile: BodyProfile
  weightKg: number
  /** The day the targets are for, "2026-12-04". */
  date: string
  goal: WeightGoal | null
  /** Step counts by date; the 7 days up to and including `date` are used. */
  steps: Map<string, number>
  /** Workouts of any period; the 7 days up to and including `date` are used. */
  workouts: WorkoutLoad[]
}

export function targetsFor({ profile, weightKg, date, goal, steps, workouts }: TargetInputs): Targets | null {
  if (missingProfile(profile).length > 0) return null
  const sex = profile.sex!
  const birthYear = profile.birthYear!
  const heightCm = profile.heightCm!
  const activityLevel = profile.activityLevel!

  const age = parseDate(date).getFullYear() - birthYear
  const resting = bmr(sex, weightKg, heightCm, age)

  const windowStart = addDays(date, -6)
  const inWindow = (d: string) => d >= windowStart && d <= date

  const loggedSteps = [...steps.entries()].filter(([d]) => inWindow(d)).map(([, s]) => s)
  const usedSteps = loggedSteps.length > 0
  const dailyLife = usedSteps
    ? resting * 1.2 + stepCalories(average(loggedSteps), weightKg)
    : resting * (activityLevels.find((a) => a.value === activityLevel)?.factor ?? 1.2)

  const exercise = workouts.filter((w) => inWindow(w.date)).reduce((sum, w) => sum + workoutCalories(w, weightKg), 0) / 7

  const maintenance = dailyLife + exercise
  const floor = sex === 'Female' ? 1200 : 1500
  const calories = roundTo(Math.max(floor, maintenance + adjustment(weightKg, goal, date)), 10)

  return {
    direction: directionFor(weightKg, goal),
    bmr: Math.round(resting),
    dailyLife: Math.round(dailyLife),
    exercise: Math.round(exercise),
    maintenance: roundTo(maintenance, 10),
    calories,
    ...macroTargets(calories, weightKg, profile.dietStyle),
    usedSteps,
  }
}

/**
 * The calorie range that counts as on track. Gaining: anything from 10% under the target up,
 * since eating more never hurts a bulk. Losing: anything up to 10% over, however far under.
 */
export function calorieBand(target: number, direction: Direction): [number, number] {
  switch (direction) {
    case 'gain':
      return [target * 0.9, Infinity]
    case 'lose':
      return [0, target * 1.1]
    default:
      return [target * 0.9, target * 1.1]
  }
}

/** A day is on track when protein reaches 85% of its target and calories stay in the band. */
export function onTrack(eaten: { calories: number; proteinG: number }, targets: Pick<Targets, 'calories' | 'proteinG' | 'direction'>): boolean {
  const [low, high] = calorieBand(targets.calories, targets.direction)
  return eaten.proteinG >= targets.proteinG * 0.85 && eaten.calories >= low && eaten.calories <= high
}

/** The latest weight on or before `date`, or the earliest one if all are later. */
export function weightOn(date: string, weights: { date: string; weightKg: number }[]): number | null {
  if (weights.length === 0) return null
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date))
  const before = sorted.filter((w) => w.date <= date)
  return (before.at(-1) ?? sorted[0]).weightKg
}

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const roundTo = (value: number, step: number) => Math.round(value / step) * step
