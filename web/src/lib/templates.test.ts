import { describe, expect, it } from 'vitest'
import type { Workout } from '../api/types'
import { exerciseSummary, templateFromWorkout } from './templates'

describe('templates', () => {
  it('takes the exercises, kg and reps of a workout', () => {
    const workout = {
      exercises: [
        {
          id: 'x',
          position: 0,
          name: 'Squat',
          exerciseId: 'Barbell_Squat',
          kind: 'Strength',
          durationSeconds: null,
          distanceKm: null,
          sets: [{ position: 0, reps: 5, weightKg: 100 }],
        },
      ],
    } as unknown as Workout
    expect(templateFromWorkout(workout, 'Legs')).toEqual({
      name: 'Legs',
      exercises: [{ name: 'Squat', exerciseId: 'Barbell_Squat', kind: 'Strength', durationSeconds: null, distanceKm: null, sets: [{ reps: 5, weightKg: 100 }] }],
    })
  })

  it('summarizes long lists', () => {
    expect(exerciseSummary([{ name: 'A' }, { name: 'B' }])).toBe('A, B')
    expect(exerciseSummary([{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }])).toBe('A, B, C and 2 more')
  })
})
