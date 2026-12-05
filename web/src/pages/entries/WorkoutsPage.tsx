import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, query } from '../../api/client'
import type { ExerciseDto, Page, Workout, WorkoutTemplate } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import ExerciseDetail from '../../components/ExerciseDetail'
import { ExerciseThumb, useExerciseLibrary } from '../../components/ExercisePicker'
import { Empty, ErrorAlert } from '../../components/Form'
import { ChevronLeftIcon, ClockIcon, PencilIcon, PlusIcon } from '../../components/Icons'
import Sheet from '../../components/Sheet'
import type { LibraryExercise } from '../../lib/exercises'
import { formatDate, formatDuration, formatLength, formatNumber, toDateString } from '../../lib/format'
import { exerciseSummary, templateFromWorkout } from '../../lib/templates'
import { useAsync } from '../../lib/useAsync'
import WorkoutForm, { loadDraft, startFromTemplate } from './WorkoutForm'

const dateOf = (workout: Workout) => formatDate(toDateString(new Date(workout.performedAt)))

function setsText(x: ExerciseDto): string {
  if (x.kind === 'Cardio') {
    return [x.durationSeconds ? formatDuration(x.durationSeconds) : null, x.distanceKm ? `${formatNumber(x.distanceKm, 2)} km` : null]
      .filter(Boolean)
      .join(', ')
  }
  return `${x.sets.length} set${x.sets.length === 1 ? '' : 's'}`
}

/** A workout in a list; opens the full workout. */
export function WorkoutCard({ workout }: { workout: Workout }) {
  const volume = workout.exercises.reduce((sum, x) => sum + x.sets.reduce((s, set) => s + set.reps * set.weightKg, 0), 0)
  return (
    <li className="entry entry-link" data-kind="workout">
      <Link to={`/workouts/${workout.id}`} className="entry-cover" aria-label={`${workout.name}, ${dateOf(workout)}`} />
      <div className="entry-head">
        <h3 className="entry-title">{workout.name}</h3>
        <span className="entry-meta">{dateOf(workout)}</span>
      </div>
      <div className="figures">
        <span>
          <strong>{formatLength(workout.durationSeconds)}</strong>
        </span>
        <span>
          <strong>{workout.exercises.length}</strong> exercise{workout.exercises.length === 1 ? '' : 's'}
        </span>
        {volume > 0 && (
          <span>
            <strong>{formatNumber(volume, 0)}</strong> kg lifted
          </span>
        )}
      </div>
      <ul className="sets">
        {workout.exercises.slice(0, 4).map((x) => (
          <li key={x.id}>
            <span>{x.name}</span>
            <span className="muted">{setsText(x)}</span>
          </li>
        ))}
        {workout.exercises.length > 4 && <li className="muted">and {workout.exercises.length - 4} more</li>}
      </ul>
    </li>
  )
}

/** Saved routines: tap one to start a workout with its exercises, kg and reps filled in. */
function Templates({ workoutRunning }: { workoutRunning: boolean }) {
  const navigate = useNavigate()
  const { data: templates, reload } = useAsync(() => api.get<WorkoutTemplate[]>('/api/templates'), [])
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<unknown>(null)

  if (!templates || templates.length === 0) return null

  function start(template: WorkoutTemplate) {
    if (workoutRunning && !confirm('A workout is still running. Discard it and start this template?')) return
    startFromTemplate(template)
    navigate('/log/workouts/new')
  }

  async function rename(template: WorkoutTemplate) {
    try {
      await api.put(`/api/templates/${template.id}`, { name, exercises: template.exercises })
      setEditing(null)
      await reload()
    } catch (err) {
      setError(err)
    }
  }

  async function remove(template: WorkoutTemplate) {
    if (!confirm(`Delete the template "${template.name}"? Workouts done with it stay.`)) return
    try {
      await api.delete(`/api/templates/${template.id}`)
      setEditing(null)
      await reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <section className="templates">
      <h2>Templates</h2>
      <ErrorAlert error={error} />
      <ul className="entries">
        {templates.map((t) =>
          editing === t.id ? (
            <li key={t.id} className="card form">
              <div className="field">
                <label htmlFor={`template-${t.id}`}>Name</label>
                <input id={`template-${t.id}`} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="actions">
                <button className="btn" type="button" onClick={() => rename(t)}>
                  Save
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => setEditing(null)}>
                  Cancel
                </button>
                <button className="btn btn-danger btn-push" type="button" onClick={() => remove(t)}>
                  Delete template
                </button>
              </div>
            </li>
          ) : (
            <li key={t.id} className="entry template" data-kind="workout">
              <button type="button" className="template-start" onClick={() => start(t)}>
                <span className="entry-title">{t.name}</span>
                <span className="entry-meta template-exercises">{exerciseSummary(t.exercises)}</span>
              </button>
              <button
                type="button"
                className="icon-btn icon-btn-small"
                aria-label={`Rename or delete ${t.name}`}
                onClick={() => {
                  setEditing(t.id)
                  setName(t.name)
                }}
              >
                <PencilIcon size={16} />
              </button>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}

export default function WorkoutsPage() {
  const [older, setOlder] = useState<Workout[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const inProgress = loadDraft()
  const { data, loading } = useAsync(async () => {
    const page = await api.get<Page<Workout>>('/api/workouts')
    setOlder([])
    setCursor(page.nextBefore)
    return page.items
  }, [])

  async function loadOlder() {
    if (!cursor) return
    try {
      const page = await api.get<Page<Workout>>(`/api/workouts${query({ before: cursor })}`)
      setOlder((list) => [...list, ...page.items])
      setCursor(page.nextBefore)
    } catch (err) {
      setError(err)
    }
  }

  const workouts = [...(data ?? []), ...older]

  return (
    <>
      {inProgress ? (
        <Link className="resume" to="/log/workouts/new">
          <ClockIcon />
          <span>
            <strong>{inProgress.name}</strong> is still running
          </span>
          <span className="resume-action">Resume</span>
        </Link>
      ) : (
        <Link className="btn btn-block btn-large" to="/log/workouts/new">
          <PlusIcon size={20} /> Start a workout
        </Link>
      )}
      <Templates workoutRunning={inProgress !== null} />
      {workouts.length > 0 && <h2 className="list-heading">History</h2>}
      <ErrorAlert error={error} />
      {!loading && workouts.length === 0 && (
        <Empty>
          <p>No workouts yet.</p>
        </Empty>
      )}
      <ul className="entries">
        {workouts.map((w) => (
          <WorkoutCard key={w.id} workout={w} />
        ))}
      </ul>
      {cursor && (
        <div className="actions" style={{ marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={loadOlder}>
            Show older workouts
          </button>
        </div>
      )}
    </>
  )
}

export function WorkoutEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const { data, error, loading } = useAsync(async () => {
    if (id) return { workout: await api.get<Workout>(`/api/workouts/${id}`), count: 0 }
    const { count } = await api.get<{ count: number }>('/api/workouts/count')
    return { workout: null, count }
  }, [id])

  if (loading) return null
  if (error || !data) return <ErrorAlert error={error} />

  async function remove(workout: Workout) {
    if (!confirm(`Delete "${workout.name}"? This cannot be undone.`)) return
    try {
      await api.delete(`/api/workouts/${workout.id}`)
      navigate('/log/workouts')
    } catch (err) {
      setDeleteError(err)
    }
  }

  const { workout, count } = data
  return (
    <>
      <ErrorAlert error={deleteError} />
      <WorkoutForm
        workout={workout ?? undefined}
        defaultName={`Workout ${count + 1}`}
        onSaved={(saved) => navigate(`/workouts/${saved.id}`, { replace: true })}
        onDiscard={() => navigate(workout ? `/workouts/${workout.id}` : '/log/workouts')}
        onDelete={workout ? () => remove(workout) : undefined}
      />
    </>
  )
}

/** One workout with every set: your own or a friend's. */
export function WorkoutDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const library = useExerciseLibrary()
  const [info, setInfo] = useState<LibraryExercise | null>(null)
  const { data: workout, error, loading } = useAsync(() => api.get<Workout>(`/api/workouts/${id}`), [id])
  const [templateName, setTemplateName] = useState<string | null>(null)
  const [templateSaved, setTemplateSaved] = useState<string | null>(null)
  const [templateError, setTemplateError] = useState<unknown>(null)

  async function saveTemplate(workout: Workout, name: string) {
    setTemplateError(null)
    try {
      await api.post('/api/templates', templateFromWorkout(workout, name))
      setTemplateName(null)
      setTemplateSaved(`Saved as the template "${name.trim()}". Start it from Log → Workouts.`)
    } catch (err) {
      setTemplateError(err)
    }
  }

  if (loading) return <main className="page" />
  if (error || !workout) {
    return (
      <main className="page">
        <ErrorAlert error={error} />
      </main>
    )
  }

  const mine = workout.userId === user?.id
  return (
    <main className="page">
      <div className="page-header">
        <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeftIcon />
        </button>
        <div className="page-title">
          <h1>{workout.name}</h1>
          <span className="muted">{dateOf(workout)}</span>
        </div>
        {mine && (
          <Link className="btn btn-secondary btn-small" to={`/log/workouts/${workout.id}/edit`}>
            <PencilIcon size={16} /> Edit
          </Link>
        )}
      </div>

      <div className="figures figures-large" data-kind="workout">
        <span>
          <strong>{formatLength(workout.durationSeconds)}</strong> duration
        </span>
        <span>
          <strong>{workout.exercises.reduce((n, x) => n + x.sets.length, 0)}</strong> sets
        </span>
        <span>
          <strong>{formatNumber(workout.exercises.reduce((sum, x) => sum + x.sets.reduce((s, set) => s + set.reps * set.weightKg, 0), 0), 0)}</strong> kg lifted
        </span>
      </div>

      {workout.exercises.map((x) => {
        const fromLibrary = x.exerciseId ? library.byId.get(x.exerciseId) : undefined
        return (
          <section key={x.id} className="exercise-card">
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
            </header>
            {x.kind === 'Strength' ? (
              <table className="set-list">
                <thead>
                  <tr>
                    <th scope="col">Set</th>
                    <th scope="col">kg</th>
                    <th scope="col">Reps</th>
                  </tr>
                </thead>
                <tbody>
                  {x.sets.map((s) => (
                    <tr key={s.position}>
                      <td>{s.position + 1}</td>
                      <td>{s.weightKg > 0 ? formatNumber(s.weightKg, 2) : '–'}</td>
                      <td>{s.reps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="cardio-summary">{setsText(x) || 'No time or distance'}</p>
            )}
          </section>
        )
      })}

      {workout.notes && <p className="notes">{workout.notes}</p>}

      {mine && (
        <div className="save-template">
          <ErrorAlert error={templateError} />
          {templateSaved && (
            <div className="notice" role="status">
              {templateSaved}
            </div>
          )}
          {templateName === null ? (
            !templateSaved && (
              <button type="button" className="btn btn-secondary" onClick={() => setTemplateName(workout.name)}>
                Save as template
              </button>
            )
          ) : (
            <form
              className="card form"
              onSubmit={(e) => {
                e.preventDefault()
                void saveTemplate(workout, templateName)
              }}
            >
              <div className="field">
                <label htmlFor="template-name">Template name</label>
                <input id="template-name" autoFocus maxLength={100} placeholder="Push day" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
              </div>
              <div className="actions">
                <button className="btn" type="submit">
                  Save template
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => setTemplateName(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <Sheet title={info?.name ?? ''} open={info !== null} onClose={() => setInfo(null)}>
        {info && <ExerciseDetail exercise={info} />}
      </Sheet>
    </main>
  )
}
