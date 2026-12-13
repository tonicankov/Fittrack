import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../../api/client'
import type { DailyTotals, FriendRequest, Page, Post, PostType, WorkoutDaySummary } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import Avatar from '../../components/Avatar'
import Calendar, { monthEnd, monthStart, type DayMark } from '../../components/Calendar'
import { Empty, ErrorAlert } from '../../components/Form'
import { BarbellIcon, ChevronRightIcon, PlusIcon, UtensilsIcon } from '../../components/Icons'
import { today, timeAgo } from '../../lib/format'
import { useHubEvent, useHubReconnects } from '../../lib/feedHub'
import { onTrack } from '../../lib/nutrition'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'

const kindOf: Record<PostType, string> = {
  WorkoutLogged: 'workout',
  GoalAchieved: 'goal',
  WeeklyTargetMet: 'goal',
}

function TrainingCalendar({ month, onMonthChange }: { month: string; onMonthChange: (m: string) => void }) {
  const { data } = useAsync(
    () => api.get<WorkoutDaySummary[]>(`/api/workouts/summary${query({ from: monthStart(month), to: monthEnd(month) })}`),
    [month],
  )
  const days = new Set((data ?? []).map((w) => w.date))
  return (
    <Calendar
      kind="workout"
      title="Training"
      month={month}
      onMonthChange={onMonthChange}
      markOf={(d) => (days.has(d) ? 'hit' : null)}
      hitLabel="worked out"
      legend={
        <span>
          <strong>{days.size}</strong> workout day{days.size === 1 ? '' : 's'} this month
        </span>
      }
    />
  )
}

function DietCalendar({ month, onMonthChange }: { month: string; onMonthChange: (m: string) => void }) {
  const from = monthStart(month)
  const to = monthEnd(month)
  const targets = useTargets(from, to)
  const { data: totals } = useAsync(() => api.get<DailyTotals[]>(`/api/meals/daily-totals${query({ from, to })}`), [from, to])

  const byDate = new Map((totals ?? []).filter((t) => t.mealCount > 0).map((t) => [t.date, t]))
  const markOf = (date: string): DayMark => {
    const eaten = byDate.get(date)
    const dayTargets = eaten ? targets.data?.targetsOn(date) : null
    if (!eaten || !dayTargets) return null
    // Today is still going: only mark it once it is on track
    if (date === today()) return onTrack(eaten, dayTargets) ? 'hit' : null
    return onTrack(eaten, dayTargets) ? 'hit' : 'miss'
  }
  const hits = [...byDate.keys()].filter((d) => markOf(d) === 'hit').length

  return (
    <Calendar
      kind="meal"
      title="Diet"
      month={month}
      onMonthChange={onMonthChange}
      markOf={markOf}
      hitLabel="on track"
      missLabel="off track"
      legend={
        targets.data && targets.data.missing.length > 0 ? (
          <span>
            Fill in your <Link to="/settings">profile</Link> to see which days were on track.
          </span>
        ) : targets.data && !targets.data.latestWeight ? (
          <span>
            <Link to="/log/body">Log your weight</Link> to see which days were on track.
          </span>
        ) : (
          <>
            <span className="legend-item">
              <span className="dot is-hit" aria-hidden="true" /> On track <strong>{hits}</strong>
            </span>
            <span className="legend-item">
              <span className="dot is-miss" aria-hidden="true" /> Off track
            </span>
          </>
        )
      }
    />
  )
}

export default function FeedPage() {
  const { user } = useAuth()
  const reconnects = useHubReconnects()
  const [posts, setPosts] = useState<Post[]>([])
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [request, setRequest] = useState<FriendRequest | null>(null)
  const [calendar, setCalendar] = useState<'training' | 'diet'>('training')
  const [month, setMonth] = useState(today())

  // Load the newest page on open, and again after a reconnect so nothing is missed
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .get<Page<Post>>('/api/feed')
      .then((page) => {
        if (cancelled) return
        setPosts(page.items)
        setCursor(page.nextBefore)
      })
      .catch((err) => !cancelled && setError(err))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [reconnects])

  useHubEvent<Post>('PostCreated', (post) => {
    setPosts((list) => (list.some((p) => p.id === post.id) ? list : [post, ...list]))
    setFresh((set) => new Set(set).add(post.id))
  })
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

  return (
    <main className="page">
      <div className="page-header">
        <h1>Feed</h1>
        <Link className="btn" to="/log/workouts/new">
          <PlusIcon size={18} /> Workout
        </Link>
      </div>

      {request && (
        <div className="notice" role="status" style={{ marginBottom: 16 }}>
          {request.displayName} sent you a friend request. <Link to="/friends">Answer it</Link>
        </div>
      )}

      <div className="card calendar-card">
        <div className="segmented" role="group" aria-label="Calendar">
          <button type="button" aria-pressed={calendar === 'training'} onClick={() => setCalendar('training')}>
            <BarbellIcon size={16} /> Training
          </button>
          <button type="button" aria-pressed={calendar === 'diet'} onClick={() => setCalendar('diet')}>
            <UtensilsIcon size={16} /> Diet
          </button>
        </div>
        {calendar === 'training' ? <TrainingCalendar month={month} onMonthChange={setMonth} /> : <DietCalendar month={month} onMonthChange={setMonth} />}
      </div>

      <ErrorAlert error={error} />

      {!loading && posts.length === 0 && (
        <Empty>
          <p>Workouts you and your friends log show up here.</p>
          <Link className="btn" to="/friends">
            Invite a friend
          </Link>
        </Empty>
      )}

      <ul className="entries feed">
        {posts.map((post) => {
          const mine = post.authorId === user?.id
          const body = (
            <>
              <Avatar name={post.authorName} url={post.authorAvatarUrl} />
              <div className="post-text">
                <div className="entry-head">
                  <span className="entry-title">{mine ? 'You' : post.authorName}</span>
                  <time className="entry-meta" dateTime={post.createdAt}>
                    {timeAgo(post.createdAt)}
                  </time>
                </div>
                <p>{post.summary}</p>
              </div>
              {post.workoutId && <ChevronRightIcon className="post-chevron" size={18} />}
            </>
          )
          return (
            <li key={post.id} className={`entry post${fresh.has(post.id) ? ' post-new' : ''}`} data-kind={kindOf[post.type]}>
              {post.workoutId ? (
                <Link to={`/workouts/${post.workoutId}`} className="post-link">
                  {body}
                </Link>
              ) : (
                <div className="post-link">{body}</div>
              )}
            </li>
          )
        })}
      </ul>

      {cursor && (
        <div className="actions" style={{ marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={loadOlder}>
            Show older posts
          </button>
        </div>
      )}
    </main>
  )
}
