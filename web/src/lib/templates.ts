// Workout templates: saved routines to start a workout from.

import type { TemplateExercise, Workout } from '../api/types'

/** The body to save a finished workout as a template: its exercises with the kg and reps done. */
export function templateFromWorkout(workout: Workout, name: string) {
  return {
    name,
    exercises: workout.exercises.map((x) => ({
      name: x.name,
      exerciseId: x.exerciseId,
      kind: x.kind,
      durationSeconds: x.durationSeconds,
      distanceKm: x.distanceKm,
      sets: x.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg })),
    })),
  }
}

/** "Bench Press, Squat and 3 more" */
export function exerciseSummary(exercises: Pick<TemplateExercise, 'name'>[], shown = 3): string {
  const names = exercises.map((x) => x.name)
  if (names.length <= shown) return names.join(', ')
  return `${names.slice(0, shown).join(', ')} and ${names.length - shown} more`
}
