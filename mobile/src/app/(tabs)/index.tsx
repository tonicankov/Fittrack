import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import Avatar from '../../components/Avatar'
import Calendar, { monthEnd, monthStart, type DayMark } from '../../components/Calendar'
import { Button, Card, Empty, EntryCard, ErrorBox, Icon, Notice, PageTitle, Row, Screen, Segmented, T } from '../../components/ui'
import { api, query } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useHubEvent, useHubRefreshes } from '../../lib/hub'
import { onTrack, timeAgo, today, type DailyTotals, type FriendRequest, type Page, type Post, type WorkoutDaySummary } from '../../lib/shared'
import { useTheme, type Kind } from '../../lib/theme'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'

function TrainingCalendar({ month, onMonthChange, refresh }: { month: string; onMonthChange: (m: string) => void; refresh: number }) {
  const c = useTheme()
  const { data } = useAsync(
    () => api.get<WorkoutDaySummary[]>(`/api/workouts/summary${query({ from: monthStart(month), to: monthEnd(month) })}`),
    [month, refresh],
  )
  const days = new Set((data ?? []).map((w) => w.date))
  return (
    <>
      <Calendar month={month} onMonthChange={onMonthChange} markOf={(d) => (days.has(d) ? 'hit' : null)} color={c.blue} />
      <T v="muted">
        <T v="num">{days.size}</T> workout day{days.size === 1 ? '' : 's'} this month
      </T>
    </>
  )
}

function DietCalendar({ month, onMonthChange, refresh }: { month: string; onMonthChange: (m: string) => void; refresh: number }) {
  const c = useTheme()
  const from = monthStart(month)
  const to = monthEnd(month)
  const targets = useTargets(from, to)
  const { data: totals } = useAsync(() => api.get<DailyTotals[]>(`/api/meals/daily-totals${query({ from, to })}`), [from, to, refresh])

  const byDate = new Map((totals ?? []).filter((t) => t.mealCount > 0).map((t) => [t.date, t]))
  const markOf = (date: string): DayMark => {
    const eaten = byDate.get(date)
    const dayTargets = eaten ? targets.data?.targetsOn(date) : null
    if (!eaten || !dayTargets) return null
    if (date === today()) return onTrack(eaten, dayTargets) ? 'hit' : null
    return onTrack(eaten, dayTargets) ? 'hit' : 'miss'
  }
  const hits = [...byDate.keys()].filter((d) => markOf(d) === 'hit').length

  return (
    <>
      <Calendar month={month} onMonthChange={onMonthChange} markOf={markOf} color={c.green} />
      {targets.data && targets.data.missing.length > 0 ? (
        <T v="muted">Fill in your profile under Me to see which days were on track.</T>
      ) : targets.data && !targets.data.latestWeight ? (
        <T v="muted">Log your weight to see which days were on track.</T>
      ) : (
        <Row gap={16}>
          <Row gap={6}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.green }} />
            <T v="muted">
              On track <T v="num">{hits}</T>
            </T>
          </Row>
          <Row gap={6}>
            <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: c.red }} />
            <T v="muted">Off track</T>
          </Row>
        </Row>
      )}
    </>
  )
}

const kindOf: Record<Post['type'], Kind> = { WorkoutLogged: 'workout', GoalAchieved: 'goal', WeeklyTargetMet: 'goal' }

export default function FeedScreen() {
  const c = useTheme()
  const { user } = useAuth()
  const refreshes = useHubRefreshes()
  const [posts, setPosts] = useState<Post[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [request, setRequest] = useState<FriendRequest | null>(null)
  const [calendar, setCalendar] = useState<'training' | 'diet'>('training')
  const [month, setMonth] = useState(today())
  const [pulls, setPulls] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const page = await api.get<Page<Post>>('/api/feed')
      setPosts(page.items)
      setCursor(page.nextBefore)
      setError(null)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, refreshes, pulls])

  useHubEvent<Post>('PostCreated', (post) => setPosts((list) => (list.some((p) => p.id === post.id) ? list : [post, ...list])))
  useHubEvent<string>('PostRemoved', (id) => setPosts((list) => list.filter((p) => p.id !== id)))
  useHubEvent<FriendRequest>('FriendRequestReceived', setRequest)

  async function loadOlder() {
    if (!cursor) return
    try {
      const page = await api.get<Page<Post>>(`/api/feed${query({ before: cursor })}`)
      setPosts((list) => [...list, ...page.items])
      setCursor(page.nextBefore)
    } catch (err) {
      setError(err)
    }
  }

  const refresh = refreshes + pulls

  return (
    <Screen onRefresh={() => setPulls((n) => n + 1)} refreshing={loading && posts.length > 0}>
      <Row style={{ justifyContent: 'space-between' }}>
        <PageTitle>Feed</PageTitle>
        <Button title="Workout" icon="add" small onPress={() => router.push('/workout/new')} />
      </Row>

      {request && (
        <Notice>
          <T>
            {request.displayName} sent you a friend request. Answer it under Friends.
          </T>
        </Notice>
      )}

      <Card>
        <Segmented
          value={calendar}
          onChange={setCalendar}
          options={[
            { value: 'training', label: 'Training', icon: 'barbell-outline' },
            { value: 'diet', label: 'Diet', icon: 'restaurant-outline' },
          ]}
        />
        {calendar === 'training' ? (
          <TrainingCalendar month={month} onMonthChange={setMonth} refresh={refresh} />
        ) : (
          <DietCalendar month={month} onMonthChange={setMonth} refresh={refresh} />
        )}
      </Card>

      <ErrorBox error={error} />
      {!loading && posts.length === 0 && <Empty>Workouts you and your friends log show up here.</Empty>}

      {posts.map((post) => (
        <EntryCard key={post.id} kind={kindOf[post.type]} onPress={post.workoutId ? () => router.push(`/workout/${post.workoutId}`) : undefined}>
          <Row gap={12}>
            <Avatar name={post.authorName} url={post.authorAvatarUrl} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="strong">{post.authorId === user?.id ? 'You' : post.authorName}</T>
                <T v="small">{timeAgo(post.createdAt)}</T>
              </Row>
              <T>{post.summary}</T>
            </View>
            {post.workoutId && <Icon name="chevron-forward" size={18} color={c.inkSoft} />}
          </Row>
        </EntryCard>
      ))}

      {cursor && <Button title="Show older posts" variant="secondary" onPress={loadOlder} />}
    </Screen>
  )
}
