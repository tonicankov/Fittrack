import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Pressable, View } from 'react-native'
import { api, query } from '../../lib/api'
import { loadDraft, startFromTemplate, type Draft } from '../../lib/draft'
import { exerciseSummary, formatDate, formatDuration, formatLength, formatNumber, toDateString, type ExerciseDto, type Page, type Workout, type WorkoutTemplate } from '../../lib/shared'
import { useTheme } from '../../lib/theme'
import { Button, Card, Empty, EntryCard, ErrorBox, Field, Hero, Icon, IconButton, Input, Row, T } from '../ui'

export const workoutDate = (w: Workout) => formatDate(toDateString(new Date(w.performedAt)))

export function setsText(x: ExerciseDto): string {
  if (x.kind === 'Cardio') {
    return [x.durationSeconds ? formatDuration(x.durationSeconds) : null, x.distanceKm ? `${formatNumber(x.distanceKm, 2)} km` : null].filter(Boolean).join(', ')
  }
  return `${x.sets.length} set${x.sets.length === 1 ? '' : 's'}`
}

export const volumeOf = (w: Workout) => w.exercises.reduce((sum, x) => sum + x.sets.reduce((s, set) => s + set.reps * set.weightKg, 0), 0)

export function WorkoutCard({ workout }: { workout: Workout }) {
  const c = useTheme()
  const volume = volumeOf(workout)
  return (
    <EntryCard kind="workout" onPress={() => router.push(`/workout/${workout.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="strong">{workout.name}</T>
        <T v="small">{workoutDate(workout)}</T>
      </Row>
      <Row gap={14}>
        <T v="num">{formatLength(workout.durationSeconds)}</T>
        <T v="muted">
          <T v="num">{workout.exercises.length}</T> exercise{workout.exercises.length === 1 ? '' : 's'}
        </T>
        {volume > 0 && (
          <T v="muted">
            <T v="num">{formatNumber(volume, 0)}</T> kg
          </T>
        )}
      </Row>
      {workout.exercises.slice(0, 4).map((x) => (
        <Row key={x.id} style={{ justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.line, paddingTop: 4 }}>
          <T numberOfLines={1} style={{ flex: 1 }}>
            {x.name}
          </T>
          <T v="muted">{setsText(x)}</T>
        </Row>
      ))}
      {workout.exercises.length > 4 && <T v="small">and {workout.exercises.length - 4} more</T>}
    </EntryCard>
  )
}

/** Saved routines: tap one to start a workout with its exercises, kg and reps filled in. */
function Templates({ templates, workoutRunning, onChange }: { templates: WorkoutTemplate[]; workoutRunning: boolean; onChange: () => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<unknown>(null)
  if (templates.length === 0) return null

  async function begin(template: WorkoutTemplate) {
    await startFromTemplate(template)
    router.push('/workout/new')
  }

  function start(template: WorkoutTemplate) {
    if (!workoutRunning) return void begin(template)
    Alert.alert('A workout is still running', 'Discard it and start this template?', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Start template', style: 'destructive', onPress: () => void begin(template) },
    ])
  }

  async function rename(template: WorkoutTemplate) {
    try {
      await api.put(`/api/templates/${template.id}`, { name, exercises: template.exercises })
      setEditing(null)
      onChange()
    } catch (err) {
      setError(err)
    }
  }

  function remove(template: WorkoutTemplate) {
    Alert.alert(`Delete "${template.name}"?`, 'Workouts done with it stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/templates/${template.id}`)
            setEditing(null)
            onChange()
          } catch (err) {
            setError(err)
          }
        },
      },
    ])
  }

  return (
    <View style={{ gap: 8 }}>
      <T v="h2">Templates</T>
      <ErrorBox error={error} />
      {templates.map((t) =>
        editing === t.id ? (
          <Card key={t.id}>
            <Field label="Name">
              <Input value={name} onChangeText={setName} maxLength={100} />
            </Field>
            <Row>
              <Button title="Save" small onPress={() => void rename(t)} />
              <Button title="Cancel" small variant="secondary" onPress={() => setEditing(null)} />
              <View style={{ marginLeft: 'auto' }}>
                <Button title="Delete" small variant="danger" onPress={() => remove(t)} />
              </View>
            </Row>
          </Card>
        ) : (
          <EntryCard key={t.id} kind="workout" onPress={() => start(t)}>
            <Row>
              <View style={{ flex: 1 }}>
                <T v="strong">{t.name}</T>
                <T v="muted">{exerciseSummary(t.exercises)}</T>
              </View>
              <IconButton
                name="pencil"
                size={18}
                label={`Rename or delete ${t.name}`}
                onPress={() => {
                  setEditing(t.id)
                  setName(t.name)
                }}
              />
            </Row>
          </EntryCard>
        ),
      )}
    </View>
  )
}

export default function WorkoutList() {
  const c = useTheme()
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [templateLoads, setTemplateLoads] = useState(0)

  // Reload whenever the screen comes back into view, e.g. after saving a workout
  useFocusEffect(
    useCallback(() => {
      let active = true
      void loadDraft().then((d) => active && setDraft(d))
      api
        .get<WorkoutTemplate[]>('/api/templates')
        .then((list) => active && setTemplates(list))
        .catch(() => undefined)
      api
        .get<Page<Workout>>('/api/workouts')
        .then((page) => {
          if (!active) return
          setWorkouts(page.items)
          setCursor(page.nextBefore)
          setError(null)
        })
        .catch((err) => active && setError(err))
        .finally(() => active && setLoaded(true))
      return () => {
        active = false
      }
    }, [templateLoads]),
  )

  async function loadOlder() {
    if (!cursor) return
    try {
      const page = await api.get<Page<Workout>>(`/api/workouts${query({ before: cursor })}`)
      setWorkouts((list) => [...list, ...page.items])
      setCursor(page.nextBefore)
    } catch (err) {
      setError(err)
    }
  }

  return (
    <View style={{ gap: 10 }}>
      {draft ? (
        <Pressable onPress={() => router.push('/workout/new')} accessibilityRole="button">
          <Hero style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
            <Icon name="timer-outline" color={c.onHero} />
            <T color={c.onHero} style={{ flex: 1 }}>
              <T v="strong" color={c.onHero}>
                {draft.name}
              </T>{' '}
              is still running
            </T>
            <T v="strong" color={c.onHero}>
              Resume
            </T>
          </Hero>
        </Pressable>
      ) : (
        <Button title="Start a workout" icon="add" large onPress={() => router.push('/workout/new')} />
      )}
      <Templates templates={templates} workoutRunning={draft !== null} onChange={() => setTemplateLoads((n) => n + 1)} />
      {workouts.length > 0 && <T v="h2">History</T>}
      <ErrorBox error={error} />
      {loaded && workouts.length === 0 && <Empty>No workouts yet.</Empty>}
      {workouts.map((w) => (
        <WorkoutCard key={w.id} workout={w} />
      ))}
      {cursor && <Button title="Show older workouts" variant="secondary" onPress={loadOlder} />}
    </View>
  )
}
