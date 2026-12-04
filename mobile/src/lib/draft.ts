import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ExerciseKind } from './shared'

export interface SetDraft {
  weightKg: string
  reps: string
  done: boolean
}

export interface ExerciseDraft {
  key: number
  name: string
  exerciseId: string | null
  kind: ExerciseKind
  sets: SetDraft[]
  seconds: number | null
  distanceKm: string
}

/** A workout being logged. Kept on the phone so closing the app loses nothing. */
export interface Draft {
  startedAt: string
  name: string
  date: string
  /** Set once the time is typed in by hand; the stopwatch then stops. */
  manualSeconds: number | null
  notes: string
  exercises: ExerciseDraft[]
}

const KEY = 'fittrack.activeWorkout'

export async function loadDraft(): Promise<Draft | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}

export function saveDraft(draft: Draft | null) {
  const write = draft ? AsyncStorage.setItem(KEY, JSON.stringify(draft)) : AsyncStorage.removeItem(KEY)
  write.catch(() => undefined)
}
