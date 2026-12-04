import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { api, query } from '../../lib/api'
import { loadDraft, type Draft } from '../../lib/draft'
import { formatDate, formatDuration, formatLength, formatNumber, toDateString, type ExerciseDto, type Page, type Workout } from '../../lib/shared'
import { useTheme } from '../../lib/theme'
import { Button, Empty, EntryCard, ErrorBox, Icon, Row, T } from '../ui'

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

export default function WorkoutList() {
  const c = useTheme()
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [draft, setDraft] = useState<Draft | null>(null)

  // Reload whenever the screen comes back into view, e.g. after saving a workout
  useFocusEffect(
    useCallback(() => {
      let active = true
      void loadDraft().then((d) => active && setDraft(d))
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
    }, []),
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
        <Pressable
          onPress={() => router.push('/workout/new')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: c.blue }}
        >
          <Icon name="timer-outline" color={c.onPlate} />
          <T color={c.onPlate} style={{ flex: 1 }}>
            <T v="strong" color={c.onPlate}>
              {draft.name}
            </T>{' '}
            is still running
          </T>
          <T v="strong" color={c.onPlate}>
            Resume
          </T>
        </Pressable>
      ) : (
        <Button title="Start a workout" icon="add" large onPress={() => router.push('/workout/new')} />
      )}
      <ErrorBox error={error} />
      {loaded && workouts.length === 0 && <Empty>No workouts yet.</Empty>}
      {workouts.map((w) => (
        <WorkoutCard key={w.id} workout={w} />
      ))}
      {cursor && <Button title="Show older workouts" variant="secondary" onPress={loadOlder} />}
    </View>
  )
}
