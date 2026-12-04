import { router } from 'expo-router'
import WorkoutEditor from '../../components/WorkoutEditor'
import { ErrorBox, Loading, Screen } from '../../components/ui'
import { api } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'

export default function NewWorkoutScreen() {
  const { data, error } = useAsync(() => api.get<{ count: number }>('/api/workouts/count'), [])
  if (error) {
    return (
      <Screen>
        <ErrorBox error={error} />
      </Screen>
    )
  }
  if (!data) return <Loading />
  return (
    <WorkoutEditor
      defaultName={`Workout ${data.count + 1}`}
      onSaved={(saved) => router.replace(`/workout/${saved.id}`)}
      onClose={() => router.back()}
    />
  )
}
