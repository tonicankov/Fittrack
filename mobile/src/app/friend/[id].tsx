import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import Avatar from '../../components/Avatar'
import { WorkoutCard } from '../../components/entries/WorkoutList'
import { Card, EntryCard, ErrorBox, IconButton, Loading, Row, Screen, T } from '../../components/ui'
import { api, query } from '../../lib/api'
import { formatDate, formatNumber, type Goal, type Meal, type Measurement, type Page, type UserProfile, type Workout } from '../../lib/shared'
import { useAsync } from '../../lib/useAsync'

/** What a friend shares with friends. */
export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data, error } = useAsync(async () => {
    const userId = query({ userId: id })
    const [profile, goals, workouts, measurements, meals] = await Promise.all([
      api.get<UserProfile>(`/api/users/${id}`),
      api.get<Goal[]>(`/api/goals${userId}`),
      api.get<Page<Workout>>(`/api/workouts${userId}`),
      api.get<Measurement[]>(`/api/measurements${userId}`),
      api.get<Meal[]>(`/api/meals${userId}`),
    ])
    return { profile, goal: goals.find((g) => g.metric === 'BodyWeight' && g.status === 'Active') ?? null, workouts: workouts.items, measurements, meals }
  }, [id])

  if (error) {
    return (
      <Screen>
        <IconButton name="chevron-back" label="Back" onPress={() => router.back()} />
        <ErrorBox error={error} />
      </Screen>
    )
  }
  if (!data) return <Loading />
  const { profile, goal, workouts, measurements, meals } = data
  const nothing = !goal && workouts.length + measurements.length + meals.length === 0

  return (
    <Screen>
      <Row gap={12}>
        <IconButton name="chevron-back" label="Back" onPress={() => router.back()} />
        <Avatar name={profile.displayName} url={profile.avatarUrl} size={56} />
        <View style={{ flex: 1 }}>
          <T v="title" numberOfLines={1} style={{ fontSize: 30 }}>
            {profile.displayName}
          </T>
          {profile.friendsSince && <T v="muted">Friends since {formatDate(profile.friendsSince.slice(0, 10))}</T>}
        </View>
      </Row>

      {nothing && <T v="muted">{profile.displayName} has not shared anything with friends yet.</T>}

      {goal && (
        <Card kind="goal">
          <T v="strong">Target weight {formatNumber(goal.targetValue)} kg</T>
          {goal.targetDate && <T v="muted">by {formatDate(goal.targetDate)}</T>}
          {goal.progress && <T v="muted">{Math.round(goal.progress.percent)}% of the way</T>}
        </Card>
      )}

      {workouts.length > 0 && <T v="h2">Recent workouts</T>}
      {workouts.map((w) => (
        <WorkoutCard key={w.id} workout={w} />
      ))}

      {meals.length > 0 && <T v="h2">Food today</T>}
      {meals.map((m) => (
        <EntryCard key={m.id} kind="meal">
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="strong">{m.name}</T>
            <T v="muted">{m.calories} kcal</T>
          </Row>
        </EntryCard>
      ))}

      {measurements.length > 0 && <T v="h2">Body</T>}
      {measurements.slice(0, 10).map((m) => (
        <EntryCard key={m.id} kind="body">
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="strong">{formatNumber(m.weightKg, 2)} kg</T>
            <T v="muted">{formatDate(m.date)}</T>
          </Row>
        </EntryCard>
      ))}
    </Screen>
  )
}
