import AsyncStorage from '@react-native-async-storage/async-storage'
import { today, type ExerciseKind, type WorkoutTemplate } from './shared'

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

/** Makes a template the workout in progress, with its kg and reps filled in and no set ticked off. */
export async function startFromTemplate(template: WorkoutTemplate) {
  let key = Date.now()
  const draft: Draft = {
    startedAt: new Date().toISOString(),
    name: template.name,
    date: today(),
    manualSeconds: null,
    notes: '',
    exercises: template.exercises.map((x) => ({
      key: key++,
      name: x.name,
      exerciseId: x.exerciseId,
      kind: x.kind,
      sets: x.sets.map((s) => ({ weightKg: s.weightKg ? String(s.weightKg) : '', reps: String(s.reps), done: false })),
      seconds: x.durationSeconds,
      distanceKm: x.distanceKm == null ? '' : String(x.distanceKm),
    })),
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(draft))
}
