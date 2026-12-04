// The exercise library: about 750 exercises from the public-domain free-exercise-db,
// served as /exercises.json and loaded the first time someone opens the picker.

import type { ExerciseKind } from '../api/types'

export type ExerciseCategory = 'strength' | 'calisthenics' | 'cardio'

export type Muscle =
  | 'abdominals'
  | 'abductors'
  | 'adductors'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'forearms'
  | 'glutes'
  | 'hamstrings'
  | 'lats'
  | 'lower back'
  | 'middle back'
  | 'neck'
  | 'quadriceps'
  | 'shoulders'
  | 'traps'
  | 'triceps'

export interface LibraryExercise {
  id: string
  name: string
  category: ExerciseCategory
  equipment: string | null
  level: 'beginner' | 'intermediate' | 'expert'
  primary: Muscle[]
  secondary: Muscle[]
  instructions: string[]
  /** Start and end position photos, relative to {@link IMAGE_BASE}. Empty for the few hand-added cardio entries. */
  images: string[]
}

export const IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'

export const categories: { value: ExerciseCategory; label: string }[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'calisthenics', label: 'Calisthenics' },
  { value: 'cardio', label: 'Cardio' },
]

export const kindOf = (category: ExerciseCategory): ExerciseKind => (category === 'cardio' ? 'Cardio' : 'Strength')

export const imageUrl = (path: string) => IMAGE_BASE + path

let cache: Promise<LibraryExercise[]> | null = null

/** `base` is the server's address for apps that are not served from it, e.g. the phone app. */
export function loadExercises(base = ''): Promise<LibraryExercise[]> {
  cache ??= fetch(`${base}/exercises.json`)
    .then((response) => {
      if (!response.ok) throw new Error('The exercise list did not load.')
      return response.json() as Promise<LibraryExercise[]>
    })
    .catch((error) => {
      cache = null // try again next time
      throw error
    })
  return cache
}

/** Matches every word of the query, in any order: "press bench" finds "Bench Press". */
export function searchExercises(list: LibraryExercise[], query: string, category: ExerciseCategory | null): LibraryExercise[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return list.filter((x) => {
    if (category && x.category !== category) return false
    const haystack = `${x.name} ${x.equipment ?? ''} ${x.primary.join(' ')}`.toLowerCase()
    return words.every((w) => haystack.includes(w))
  })
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
