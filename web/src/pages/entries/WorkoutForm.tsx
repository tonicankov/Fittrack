import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api/client'
import type { ExerciseKind, Workout, WorkoutRequest, WorkoutTemplate } from '../../api/types'
import DurationInput from '../../components/DurationInput'
import ExerciseDetail from '../../components/ExerciseDetail'
import ExercisePicker, { ExerciseThumb, useExerciseLibrary } from '../../components/ExercisePicker'
import { ErrorAlert, fieldError } from '../../components/Form'
import { CheckIcon, ClockIcon, CloseIcon, PencilIcon, PlusIcon } from '../../components/Icons'
import Sheet from '../../components/Sheet'
import { kindOf, type LibraryExercise } from '../../lib/exercises'
import { formatClock, noonOf, parseNumber, toDateString, today } from '../../lib/format'

interface SetDraft {
  weightKg: string
  reps: string
  done: boolean
}

interface ExerciseDraft {
  key: number
  name: string
  exerciseId: string | null
  kind: ExerciseKind
  sets: SetDraft[]
  seconds: number | null
  distanceKm: string
}

/** What a workout in progress looks like in local storage, so a reload or a locked phone loses nothing. */
interface Draft {
  startedAt: string
  name: string
  date: string
  /** Set once the time is typed in by hand; the stopwatch then stops. */
  manualSeconds: number | null
  notes: string
  exercises: ExerciseDraft[]
}

const DRAFT_KEY = 'fittrack.activeWorkout'

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}

function saveDraft(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // storage unavailable: the workout then only lives as long as the page
  }
}

let nextKey = Date.now()

const emptySet = (): SetDraft => ({ weightKg: '', reps: '', done: false })

/** A template's exercises, with its kg and reps filled in but no set ticked off yet. */
function fromTemplate(template: WorkoutTemplate): ExerciseDraft[] {
  return template.exercises.map((x) => ({
    key: nextKey++,
    name: x.name,
    exerciseId: x.exerciseId,
    kind: x.kind,
    sets: x.sets.map((s) => ({ weightKg: s.weightKg ? String(s.weightKg) : '', reps: String(s.reps), done: false })),
    seconds: x.durationSeconds,
    distanceKm: x.distanceKm == null ? '' : String(x.distanceKm),
  }))
}

/** Makes a template the workout in progress; the editor then opens with it. Replaces any running workout. */
export function startFromTemplate(template: WorkoutTemplate) {
  saveDraft({ startedAt: new Date().toISOString(), name: template.name, date: today(), manualSeconds: null, notes: '', exercises: fromTemplate(template) })
}

function fromWorkout(workout: Workout): ExerciseDraft[] {
  return workout.exercises.map((x) => ({
    key: nextKey++,
    name: x.name,
    exerciseId: x.exerciseId,
    kind: x.kind,
    sets: x.sets.map((s) => ({ weightKg: s.weightKg ? String(s.weightKg) : '', reps: String(s.reps), done: true })),
    seconds: x.durationSeconds,
    distanceKm: x.distanceKm == null ? '' : String(x.distanceKm),
  }))
}

/** Seconds since the start, ticking once a second. */
function useStopwatch(startedAt: string | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!startedAt) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [startedAt])
  return startedAt ? Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) : 0
}

interface Props {
  /** Leave out to log a new workout. */
  workout?: Workout
  /** Name for a new workout, e.g. "Workout 12". */
  defaultName: string
  onSaved: (workout: Workout) => void
  onDiscard: () => void
  onDelete?: () => void
}

export default function WorkoutForm({ workout, defaultName, onSaved, onDiscard, onDelete }: Props) {
  const isNew = !workout
  const [draft, setDraft] = useState<Draft>(() => {
    if (workout) {
      return {
        startedAt: workout.performedAt,
        name: workout.name,
        date: toDateString(new Date(workout.performedAt)),
        manualSeconds: workout.durationSeconds,
        notes: workout.notes ?? '',
        exercises: fromWorkout(workout),
      }
    }
    return loadDraft() ?? { startedAt: new Date().toISOString(), name: defaultName, date: today(), manualSeconds: null, notes: '', exercises: [] }
  })
  const [picking, setPicking] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [info, setInfo] = useState<LibraryExercise | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const library = useExerciseLibrary()

  const running = isNew && draft.manualSeconds === null
  const elapsed = useStopwatch(running ? draft.startedAt : null)
  const seconds = draft.manualSeconds ?? elapsed

  // Keep a new workout in local storage while it is being logged
  useEffect(() => {
    if (isNew) saveDraft(draft)
  }, [isNew, draft])

  const change = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const changeExercise = (key: number, patch: Partial<ExerciseDraft>) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((x) => (x.key === key ? { ...x, ...patch } : x)) }))
  const changeSet = (key: number, index: number, patch: Partial<SetDraft>) =>
    setDraft((d) => ({
      ...d,
      exercises: d.exercises.map((x) => (x.key === key ? { ...x, sets: x.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)) } : x)),
    }))

  function addExercise(exercise: LibraryExercise) {
    const kind = kindOf(exercise.category)
    setDraft((d) => ({
      ...d,
      exercises: [
        ...d.exercises,
        { key: nextKey++, name: exercise.name, exerciseId: exercise.id, kind, sets: kind === 'Strength' ? [emptySet()] : [], seconds: null, distanceKm: '' },
      ],
    }))
    setPicking(false)
  }

  // A new set starts with the numbers of the one before it: most sets repeat them
  const addSet = (x: ExerciseDraft) => {
    const last = x.sets.at(-1)
    changeExercise(x.key, { sets: [...x.sets, last ? { ...last, done: false } : emptySet()] })
  }

  const toggleDone = (x: ExerciseDraft, index: number) => {
    const set = x.sets[index]
    if (!set.done && !(Number(set.reps) > 0)) return
    changeSet(x.key, index, { done: !set.done })
  }

  const unticked = draft.exercises.filter((x) => x.kind === 'Strength').reduce((n, x) => n + x.sets.filter((s) => !s.done).length, 0)

  async function submit(event: FormEvent) {
    event.preventDefault()

    // Only ticked-off sets count; exercises left without any are dropped
    const exercises = draft.exercises
      .map((x) => ({ ...x, sets: x.kind === 'Strength' ? x.sets.filter((s) => s.done) : [] }))
      .filter((x) => x.kind === 'Cardio' || x.sets.length > 0)

    const fail = (message: string) => {
      setError(new Error(message))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    if (exercises.length === 0) {
      fail(draft.exercises.length === 0 ? 'Add an exercise first.' : 'Tick off the sets you did before finishing.')
      return
    }
    const emptyCardio = exercises.find((x) => x.kind === 'Cardio' && !x.seconds && parseNumber(x.distanceKm) == null)
    if (emptyCardio) {
      fail(`Enter a time or a distance for ${emptyCardio.name}.`)
      return
    }

    const keepTime = workout && toDateString(new Date(workout.performedAt)) === draft.date
    const performedAt = workout && keepTime
      ? workout.performedAt
      : isNew && draft.date === toDateString(new Date(draft.startedAt))
        ? draft.startedAt
        : noonOf(draft.date)

    const body: WorkoutRequest = {
      name: draft.name.trim() || defaultName,
      performedAt,
      durationSeconds: Math.max(1, seconds),
      notes: draft.notes.trim() || null,
      exercises: exercises.map((x) => ({
        name: x.name,
        exerciseId: x.exerciseId,
        kind: x.kind,
        durationSeconds: x.kind === 'Cardio' ? x.seconds : null,
        distanceKm: x.kind === 'Cardio' ? parseNumber(x.distanceKm) : null,
        sets: x.sets.map((s) => ({ reps: Number(s.reps), weightKg: parseNumber(s.weightKg) ?? 0 })),
      })),
    }

    setBusy(true)
    setError(null)
    try {
      const saved = workout ? await api.put<Workout>(`/api/workouts/${workout.id}`, body) : await api.post<Workout>('/api/workouts', body)
      if (isNew) saveDraft(null)
      onSaved(saved)
    } catch (err) {
      setError(err)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setBusy(false)
    }
  }

  function discard() {
    if (isNew && draft.exercises.length > 0 && !confirm('Discard this workout? Nothing will be saved.')) return
    if (isNew) saveDraft(null)
    onDiscard()
  }

  return (
    <form className="workout-form" onSubmit={submit} noValidate>
      <div className="workout-bar">
        <input
          className="workout-name"
          aria-label="Workout name"
          maxLength={100}
          value={draft.name}
          onChange={(e) => change({ name: e.target.value })}
          onFocus={(e) => e.target.select()}
        />
        <button
          type="button"
          className={`clock${running ? ' is-running' : ''}`}
          onClick={() => setEditingTime((v) => !v)}
          aria-expanded={editingTime}
          aria-label={`Duration ${formatClock(seconds)}. Change it`}
        >
          <ClockIcon size={18} />
          <span>{formatClock(seconds)}</span>
          <PencilIcon size={14} />
        </button>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : isNew ? 'Finish' : 'Save'}
        </button>
      </div>

      {editingTime && (
        <div className="card time-editor">
          <span className="field-label">Duration</span>
          <DurationInput label="Duration" value={seconds} onChange={(s) => change({ manualSeconds: s ?? 0 })} invalid={Boolean(fieldError(error, 'durationSeconds'))} />
          {isNew && draft.manualSeconds !== null && (
            <button type="button" className="btn-link" onClick={() => change({ manualSeconds: null })}>
              Go back to the stopwatch
            </button>
          )}
        </div>
      )}

      <ErrorAlert error={error} />

      <div className="field date-field">
        <label htmlFor="workout-date">Date</label>
        <input id="workout-date" type="date" max={today()} value={draft.date} onChange={(e) => e.target.value && change({ date: e.target.value })} />
      </div>

      {draft.exercises.length === 0 && (
        <div className="empty">
          <p>Add the first exercise. The stopwatch is already running.</p>
        </div>
      )}

      {draft.exercises.map((x, i) => {
        const fromLibrary = x.exerciseId ? library.byId.get(x.exerciseId) : undefined
        return (
          <section key={x.key} className="exercise-card" aria-label={x.name}>
            <header className="exercise-head">
              <button
                type="button"
                className="exercise-title"
                onClick={() => fromLibrary && setInfo(fromLibrary)}
                disabled={!fromLibrary}
                aria-label={fromLibrary ? `${x.name}: how to do it` : x.name}
              >
                <ExerciseThumb exercise={fromLibrary} />
                <span>{x.name}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${x.name}`}
                onClick={() => change({ exercises: draft.exercises.filter((e) => e.key !== x.key) })}
              >
                <CloseIcon size={18} />
              </button>
            </header>

            {x.kind === 'Strength' ? (
              <>
                {fieldError(error, `exercises[${i}].sets`) && <span className="field-error">{fieldError(error, `exercises[${i}].sets`)}</span>}
                <div className="set-table" role="table" aria-label={`Sets of ${x.name}`}>
                  <div className="set-row set-head" role="row">
                    <span role="columnheader">Set</span>
                    <span role="columnheader">kg</span>
                    <span role="columnheader">Reps</span>
                    <span role="columnheader" className="visually-hidden">
                      Done
                    </span>
                    <span role="columnheader" className="visually-hidden">
                      Remove
                    </span>
                  </div>
                  {x.sets.map((s, j) => (
                    <div key={j} className={`set-row${s.done ? ' is-done' : ''}`} role="row">
                      <span role="cell" className="set-number">
                        {j + 1}
                      </span>
                      <span role="cell">
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label={`Set ${j + 1}, kg`}
                          placeholder="0"
                          value={s.weightKg}
                          onChange={(e) => changeSet(x.key, j, { weightKg: e.target.value.replace(/[^\d.,]/g, '') })}
                        />
                      </span>
                      <span role="cell">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Set ${j + 1}, reps`}
                          placeholder="0"
                          value={s.reps}
                          onChange={(e) => changeSet(x.key, j, { reps: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                        />
                      </span>
                      <span role="cell">
                        <button
                          type="button"
                          className="tick"
                          aria-pressed={s.done}
                          aria-label={`Set ${j + 1} done`}
                          disabled={!s.done && !(Number(s.reps) > 0)}
                          onClick={() => toggleDone(x, j)}
                        >
                          <CheckIcon size={18} />
                        </button>
                      </span>
                      <span role="cell">
                        <button
                          type="button"
                          className="icon-btn icon-btn-small"
                          aria-label={`Remove set ${j + 1}`}
                          onClick={() => changeExercise(x.key, { sets: x.sets.filter((_, k) => k !== j) })}
                        >
                          <CloseIcon size={14} />
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-secondary btn-block btn-small" onClick={() => addSet(x)}>
                  <PlusIcon size={16} /> Add set
                </button>
              </>
            ) : (
              <div className="cardio-row">
                <div className="field">
                  <span className="field-label">Time</span>
                  <DurationInput
                    label={`${x.name} time`}
                    value={x.seconds}
                    onChange={(s) => changeExercise(x.key, { seconds: s })}
                    invalid={Boolean(fieldError(error, `exercises[${i}].durationSeconds`))}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`distance-${x.key}`}>Distance (km)</label>
                  <input
                    id={`distance-${x.key}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    value={x.distanceKm}
                    onChange={(e) => changeExercise(x.key, { distanceKm: e.target.value.replace(/[^\d.,]/g, '') })}
                  />
                </div>
                {fieldError(error, `exercises[${i}].durationSeconds`) && (
                  <span className="field-error">{fieldError(error, `exercises[${i}].durationSeconds`)}</span>
                )}
              </div>
            )}
          </section>
        )
      })}

      <button type="button" className="btn btn-block add-exercise" onClick={() => setPicking(true)}>
        <PlusIcon size={18} /> Add exercise
      </button>

      <div className="field">
        <label htmlFor="workout-notes">Notes</label>
        <textarea id="workout-notes" maxLength={1000} rows={2} value={draft.notes} onChange={(e) => change({ notes: e.target.value })} />
      </div>

      {unticked > 0 && (
        <p className="small muted">
          {unticked} set{unticked === 1 ? ' is' : 's are'} not ticked off and will be left out.
        </p>
      )}

      <div className="actions form-foot">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : isNew ? 'Finish workout' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={discard}>
          {isNew ? 'Discard' : 'Cancel'}
        </button>
        {onDelete && (
          <button type="button" className="btn btn-danger btn-push" onClick={onDelete}>
            Delete workout
          </button>
        )}
      </div>

      <ExercisePicker open={picking} onClose={() => setPicking(false)} onPick={addExercise} />
      <Sheet title={info?.name ?? ''} open={info !== null} onClose={() => setInfo(null)}>
        {info && <ExerciseDetail exercise={info} />}
      </Sheet>
    </form>
  )
}
