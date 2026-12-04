import { router, useLocalSearchParams } from 'expo-router'
import { Alert } from 'react-native'
import WorkoutEditor from '../../components/WorkoutEditor'
import { ErrorBox, Loading, Screen } from '../../components/ui'
import { api } from '../../lib/api'
import type { Workout } from '../../lib/shared'
import { useAsync } from '../../lib/useAsync'

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: workout, error } = useAsync(() => api.get<Workout>(`/api/workouts/${id}`), [id])

  if (error) {
    return (
      <Screen>
        <ErrorBox error={error} />
      </Screen>
    )
  }
  if (!workout) return <Loading />

  function remove() {
    if (!workout) return
    Alert.alert(`Delete "${workout.name}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/workouts/${workout.id}`)
            router.dismissTo('/log')
          } catch {
            Alert.alert('The workout was not deleted. Try again.')
          }
        },
      },
    ])
  }

  return <WorkoutEditor workout={workout} defaultName={workout.name} onSaved={() => router.back()} onClose={() => router.back()} onDelete={remove} />
}
