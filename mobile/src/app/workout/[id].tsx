import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { ExerciseDetailSheet, ExerciseThumb, useExerciseLibrary } from '../../components/Exercises'
import { setsText, volumeOf, workoutDate } from '../../components/entries/WorkoutList'
import { Button, Card, ErrorBox, IconButton, Loading, Row, Screen, T } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { formatLength, formatNumber, type LibraryExercise, type Workout } from '../../lib/shared'
import { useTheme } from '../../lib/theme'
import { useAsync } from '../../lib/useAsync'

/** One workout with every set: your own or a friend's. */
export default function WorkoutScreen() {
  const c = useTheme()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const library = useExerciseLibrary()
  const [info, setInfo] = useState<LibraryExercise | null>(null)
  const { data: workout, error, reload } = useAsync(() => api.get<Workout>(`/api/workouts/${id}`), [id])

  // Come back from editing with the saved version
  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload]),
  )

  if (error) {
    return (
      <Screen>
        <IconButton name="chevron-back" label="Back" onPress={() => router.back()} />
        <ErrorBox error={error} />
      </Screen>
    )
  }
  if (!workout) return <Loading />

  const mine = workout.userId === user?.id
  const figure = (value: string, label: string) => (
    <View>
      <T style={{ fontFamily: 'BarlowCondensed_700Bold', fontSize: 30, lineHeight: 34 }} color={c.blue}>
        {value}
      </T>
      <T v="muted">{label}</T>
    </View>
  )

  return (
    <Screen>
      <Row>
        <IconButton name="chevron-back" label="Back" onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <T v="title" numberOfLines={2} style={{ fontSize: 30, lineHeight: 34 }}>
            {workout.name}
          </T>
          <T v="muted">{workoutDate(workout)}</T>
        </View>
        {mine && <Button title="Edit" icon="pencil" small variant="secondary" onPress={() => router.push(`/edit-workout/${workout.id}`)} />}
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          {figure(formatLength(workout.durationSeconds), 'duration')}
          {figure(String(workout.exercises.reduce((n, x) => n + x.sets.length, 0)), 'sets')}
          {figure(formatNumber(volumeOf(workout), 0), 'kg lifted')}
        </Row>
      </Card>

      {workout.exercises.map((x) => {
        const fromLibrary = x.exerciseId ? library.byId.get(x.exerciseId) : undefined
        return (
          <Card key={x.id} style={{ gap: 8 }}>
            <Pressable onPress={() => fromLibrary && setInfo(fromLibrary)} disabled={!fromLibrary} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <ExerciseThumb exercise={fromLibrary} />
              <T v="strong" color={fromLibrary ? c.blue : c.ink} style={{ flex: 1, fontSize: 17 }}>
                {x.name}
              </T>
            </Pressable>
            {x.kind === 'Strength' ? (
              <View>
                <Row style={{ paddingVertical: 2 }}>
                  <T v="label" style={{ width: 48 }}>Set</T>
                  <T v="label" style={{ flex: 1 }}>kg</T>
                  <T v="label" style={{ flex: 1 }}>Reps</T>
                </Row>
                {x.sets.map((s) => (
                  <Row key={s.position} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingVertical: 6 }}>
                    <T v="num" color={c.inkSoft} style={{ width: 48 }}>
                      {s.position + 1}
                    </T>
                    <T v="num" style={{ flex: 1 }}>
                      {s.weightKg > 0 ? formatNumber(s.weightKg, 2) : '–'}
                    </T>
                    <T v="num" style={{ flex: 1 }}>
                      {s.reps}
                    </T>
                  </Row>
                ))}
              </View>
            ) : (
              <T v="num">{setsText(x) || 'No time or distance'}</T>
            )}
          </Card>
        )
      })}

      {workout.notes ? <T v="muted">{workout.notes}</T> : null}
      <ExerciseDetailSheet exercise={info} onClose={() => setInfo(null)} />
    </Screen>
  )
}
