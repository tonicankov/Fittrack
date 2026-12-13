import { describe, expect, it } from 'vitest'
import { adjustment, bmr, calorieBand, directionFor, macroTargets, onTrack, stepCalories, targetsFor, weightOn, workoutCalories, type BodyProfile } from './nutrition'

const profile: BodyProfile = { sex: 'Male', birthYear: 1996, heightCm: 180, activityLevel: 'Sedentary' }

describe('bmr', () => {
  it('follows Mifflin-St Jeor', () => {
    expect(bmr('Male', 80, 180, 30)).toBe(1780)
    expect(bmr('Female', 60, 165, 30)).toBeCloseTo(1320.25)
  })
})

describe('everyday movement and workouts', () => {
  it('counts steps beyond the first 2,000', () => {
    expect(stepCalories(1500, 80)).toBe(0)
    expect(stepCalories(12000, 80)).toBe(400)
  })

  it('weighs cardio more than strength training', () => {
    expect(workoutCalories({ durationSeconds: 3600, cardioSeconds: 0 }, 80)).toBe(320)
    expect(workoutCalories({ durationSeconds: 3600, cardioSeconds: 3600 }, 80)).toBe(480)
  })
})

describe('direction and adjustment', () => {
  it('reads the direction from current and target weight', () => {
    expect(directionFor(80, { targetKg: 75, targetDate: null })).toBe('lose')
    expect(directionFor(70, { targetKg: 75, targetDate: null })).toBe('gain')
    expect(directionFor(75.2, { targetKg: 75, targetDate: null })).toBe('maintain')
    expect(directionFor(80, null)).toBe('maintain')
  })

  it('uses fixed steps without a date and keeps dated goals within limits', () => {
    expect(adjustment(80, { targetKg: 75, targetDate: null }, '2026-12-01')).toBe(-500)
    expect(adjustment(70, { targetKg: 75, targetDate: null }, '2026-12-01')).toBe(300)
    // 1 kg in 7 days would need 1,100 kcal a day: capped at 1,000
    expect(adjustment(80, { targetKg: 79, targetDate: '2026-12-08' }, '2026-12-01')).toBe(-1000)
    // 2 kg in 100 days needs 154 kcal: raised to 250
    expect(adjustment(80, { targetKg: 78, targetDate: '2027-03-11' }, '2026-12-01')).toBe(-250)
  })
})

describe('targetsFor', () => {
  it('needs a complete profile', () => {
    expect(targetsFor({ profile: { ...profile, heightCm: null }, weightKg: 80, date: '2026-12-01', goal: null, steps: new Map(), workouts: [] })).toBeNull()
  })

  it('maintains with the activity level when nothing else is logged', () => {
    const t = targetsFor({ profile, weightKg: 80, date: '2026-12-01', goal: null, steps: new Map(), workouts: [] })!
    expect(t.bmr).toBe(1780)
    expect(t.calories).toBe(2140) // 1780 × 1.2 = 2136
    expect(t.proteinG).toBe(144)
    expect(t.diet).toBe('Balanced')
    expect(t.usedSteps).toBe(false)
  })

  it('splits the calories by diet style', () => {
    // Balanced: 1.8 g/kg protein, 30% of calories from fat, carbs fill the rest
    expect(macroTargets(2000, 80, null)).toEqual({ diet: 'Balanced', proteinG: 144, fatG: 67, carbsG: 205 })
    expect(macroTargets(2000, 80, 'HighProtein')).toEqual({ diet: 'HighProtein', proteinG: 176, fatG: 56, carbsG: 198 })
    expect(macroTargets(2000, 80, 'LowFat')).toEqual({ diet: 'LowFat', proteinG: 144, fatG: 44, carbsG: 257 })
  })

  it('adds the last 7 days of workouts and steps, and subtracts the deficit', () => {
    const t = targetsFor({
      profile,
      weightKg: 80,
      date: '2026-12-07',
      goal: { targetKg: 75, targetDate: null },
      steps: new Map([
        ['2026-12-06', 10000],
        ['2026-12-07', 14000],
        ['2026-11-20', 30000], // outside the window
      ]),
      workouts: [
        { date: '2026-12-02', durationSeconds: 3600, cardioSeconds: 0 },
        { date: '2026-12-05', durationSeconds: 3600, cardioSeconds: 0 },
        { date: '2026-11-25', durationSeconds: 3600, cardioSeconds: 0 }, // outside the window
      ],
    })!
    // 1780 × 1.2 + 12,000 avg steps → 400 kcal; 2 × 320 / 7 ≈ 91 kcal; minus 500
    expect(t.usedSteps).toBe(true)
    expect(t.exercise).toBe(91)
    expect(t.maintenance).toBe(2630)
    expect(t.calories).toBe(2130)
    expect(t.direction).toBe('lose')
  })

  it('never goes below a safe minimum', () => {
    const t = targetsFor({
      profile: { sex: 'Female', birthYear: 1960, heightCm: 150, activityLevel: 'Sedentary' },
      weightKg: 50,
      date: '2026-12-01',
      goal: { targetKg: 45, targetDate: null },
      steps: new Map(),
      workouts: [],
    })!
    expect(t.calories).toBe(1200)
  })
})

describe('onTrack', () => {
  const target = { calories: 2000, proteinG: 150 }

  it('counts any amount over the target when gaining', () => {
    expect(calorieBand(2000, 'gain')).toEqual([1800, Infinity])
    expect(onTrack({ calories: 3500, proteinG: 130 }, { ...target, direction: 'gain' })).toBe(true)
    expect(onTrack({ calories: 1750, proteinG: 130 }, { ...target, direction: 'gain' })).toBe(false)
    expect(onTrack({ calories: 2350, proteinG: 130 }, { ...target, direction: 'lose' })).toBe(false)
  })

  it('counts any amount under the target when losing', () => {
    expect(calorieBand(2000, 'lose')).toEqual([0, 2200])
    expect(onTrack({ calories: 1200, proteinG: 140 }, { ...target, direction: 'lose' })).toBe(true)
    expect(onTrack({ calories: 2250, proteinG: 140 }, { ...target, direction: 'lose' })).toBe(false)
    expect(onTrack({ calories: 1650, proteinG: 140 }, { ...target, direction: 'gain' })).toBe(false)
  })

  it('needs 85% of the protein', () => {
    expect(onTrack({ calories: 2000, proteinG: 127 }, { ...target, direction: 'maintain' })).toBe(false)
    expect(onTrack({ calories: 2000, proteinG: 128 }, { ...target, direction: 'maintain' })).toBe(true)
  })
})

describe('weightOn', () => {
  const weights = [
    { date: '2026-11-01', weightKg: 82 },
    { date: '2026-11-15', weightKg: 81 },
  ]

  it('takes the latest weight up to the day, or the first one before any weigh-in', () => {
    expect(weightOn('2026-11-20', weights)).toBe(81)
    expect(weightOn('2026-11-10', weights)).toBe(82)
    expect(weightOn('2026-10-01', weights)).toBe(82)
    expect(weightOn('2026-10-01', [])).toBeNull()
  })
})
