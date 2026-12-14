import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, query } from '../../api/client'
import type { DailyTotals, Goal, WeekVolume, WeightTrend, WorkoutsPerWeek } from '../../api/types'
import ChartCard from '../../components/ChartCard'
import { ErrorAlert, Field, fieldError } from '../../components/Form'
import { CarbsIcon, FatIcon, FlameIcon, ProteinIcon, ScaleIcon } from '../../components/Icons'
import TargetMeter, { nothingEaten } from '../../components/TargetMeter'
import { addDays, formatDate, formatNumber, parseDate, parseNumber, today } from '../../lib/format'
import type { Targets } from '../../lib/nutrition'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'

// Recharts takes colours as props, so read them from the CSS tokens
const css = (name: string, fallback: string) =>
  typeof window === 'undefined' ? fallback : getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const tick = (date: string) => shortDate.format(parseDate(date))

const ranges = [
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '1y', label: '1 year' },
  { value: 'all', label: 'All' },
]

const axisProps = { tickLine: false, axisLine: false, fontSize: 12 } as const

function Segmented({ value, options, onChange, label }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; label: string }) {
  return (
    <div className="segmented segmented-small" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Evenly spaced whole-number ticks around the values, with a little room above and below. */
function evenTicks(values: number[]): number[] {
  if (values.length === 0) return [0, 1]
  const min = Math.floor(Math.min(...values) - 0.5)
  const max = Math.ceil(Math.max(...values) + 0.5)
  const step = Math.max(1, Math.ceil((max - min) / 4))
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let t = start; t < max + step; t += step) ticks.push(t)
  return ticks
}

const directionText = { lose: 'Losing weight', gain: 'Gaining weight', maintain: 'Keeping your weight' } as const

/** The single goal: a target weight, optionally by a date. Changing it starts a new goal from today's weight. */
function WeightGoalForm({ goal, onDone }: { goal: Goal | null; onDone: () => void }) {
  const [target, setTarget] = useState(goal ? String(goal.targetValue) : '')
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (goal) {
        await api.put<Goal>(`/api/goals/${goal.id}`, { targetValue: goal.targetValue, targetDate: goal.targetDate, status: 'Archived' })
      }
      await api.post<Goal>('/api/goals', { metric: 'BodyWeight', targetValue: parseNumber(target), targetDate: targetDate || null })
      onDone()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <ErrorAlert error={error} />
      <div className="form-row">
        <Field label="Target weight (kg)" error={fieldError(error, 'targetValue')}>
          {(p) => <input {...p} inputMode="decimal" required value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, ''))} />}
        </Field>
        <Field label="By (optional)" error={fieldError(error, 'targetDate')}>
          {(p) => <input {...p} type="date" min={addDays(today(), 1)} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />}
        </Field>
      </div>
      <div className="actions">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save target'}
        </button>
        <button className="btn btn-secondary" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Breakdown({ targets }: { targets: Targets }) {
  const adjustment = targets.calories - targets.maintenance
  return (
    <dl className="breakdown">
      <div>
        <dt>Resting</dt>
        <dd>{targets.bmr}</dd>
      </div>
      <div>
        <dt>{targets.usedSteps ? 'Daily life (steps)' : 'Daily life'}</dt>
        <dd>+{targets.dailyLife - targets.bmr}</dd>
      </div>
      <div>
        <dt>Workouts</dt>
        <dd>+{targets.exercise}</dd>
      </div>
      {adjustment !== 0 && (
        <div>
          <dt>{adjustment < 0 ? 'To lose' : 'To gain'}</dt>
          <dd>
            {adjustment > 0 ? '+' : '−'}
            {Math.abs(adjustment)}
          </dd>
        </div>
      )}
    </dl>
  )
}

function TodayCard() {
  const day = today()
  const targets = useTargets(day, day)
  const eaten = useAsync(() => api.get<DailyTotals[]>(`/api/meals/daily-totals${query({ from: day, to: day })}`), [day])
  const [editing, setEditing] = useState(false)

  const data = targets.data
  if (!data) return null
  const t = data.targetsOn(day)
  const goal = data.goal
  const current = data.latestWeight
  const totals = eaten.data?.[0]

  return (
    <section className="today card">
      <div className="hero">
        <span className="today-label">
          <FlameIcon size={18} /> Today’s target
        </span>
        <span className="today-number">
          {t ? formatNumber(t.calories, 0) : '–'}
          <small>kcal</small>
        </span>
        {t && (
          <div className="hero-macros">
            <span>
              <ProteinIcon size={16} /> <strong>{t.proteinG}</strong> g protein
            </span>
            <span>
              <CarbsIcon size={16} /> <strong>{t.carbsG}</strong> g carbs
            </span>
            <span>
              <FatIcon size={16} /> <strong>{t.fatG}</strong> g fat
            </span>
          </div>
        )}
      </div>
      <div className="today-head">
        <div className="goal-box" data-kind="body">
          <span className="today-label title-row">
            <span className="badge-icon badge-icon-small">
              <ScaleIcon size={17} />
            </span>
            {t ? directionText[t.direction] : 'Weight'}
          </span>
          <span className="goal-line">
            <strong>{current ? formatNumber(current.weightKg) : '–'}</strong>
            {goal && (
              <>
                {' → '}
                <strong>{formatNumber(goal.targetValue)}</strong>
              </>
            )}{' '}
            kg
          </span>
          {goal?.targetDate && <span className="today-sub">by {formatDate(goal.targetDate)}</span>}
          {!editing && (
            <button type="button" className="btn-link" onClick={() => setEditing(true)}>
              {goal ? 'Change target' : 'Set a target weight'}
            </button>
          )}
        </div>
      </div>

      {editing && (
        <WeightGoalForm
          goal={goal}
          onDone={() => {
            setEditing(false)
            void targets.reload()
          }}
        />
      )}

      {data.missing.length > 0 ? (
        <p className="hint-card">
          Add your {data.missing.join(', ')} in <Link to="/settings">Me</Link> to get your calorie and macro targets.
        </p>
      ) : !current ? (
        <p className="hint-card">
          <Link to="/log/body">Log your weight</Link> to get your calorie and macro targets.
        </p>
      ) : (
        t && (
          <>
            <TargetMeter targets={t} eaten={totals ?? nothingEaten} />
            <Breakdown targets={t} />
          </>
        )
      )}
    </section>
  )
}

export default function DashboardPage() {
  const [range, setRange] = useState('90d')
  const weight = useAsync(() => api.get<WeightTrend>(`/api/stats/weight${query({ range })}`), [range])
  const training = useAsync(
    () => Promise.all([api.get<WorkoutsPerWeek>('/api/stats/workouts-per-week?weeks=12'), api.get<WeekVolume[]>('/api/stats/volume?weeks=12')]),
    [],
  )

  const colors = {
    workout: css('--plate-blue', '#2357c6'),
    body: css('--plate-yellow', '#e3a912'),
    grid: css('--chart-grid', '#e4e8ed'),
    axis: css('--chart-axis', '#4a5566'),
    target: css('--chart-target', '#1d2430'),
    surface: css('--surface', '#ffffff'),
  }

  const weightPoints = weight.data?.points ?? []
  const weightTicks = evenTicks([...weightPoints.map((p) => p.weightKg), ...(weight.data?.targetKg != null ? [weight.data.targetKg] : [])])
  const perWeek = training.data?.[0]
  const volume = training.data?.[1] ?? []
  const tooltipStyle = { background: colors.surface, border: `1px solid ${colors.grid}`, borderRadius: 10 }

  return (
    <main className="page">
      <h1>Progress</h1>
      <ErrorAlert error={weight.error ?? training.error} />

      <TodayCard />

      <ChartCard
        title="Body weight"
        summary={
          weightPoints.length > 0
            ? `Body weight from ${formatNumber(weightPoints[0].weightKg)} kg to ${formatNumber(weightPoints[weightPoints.length - 1].weightKg)} kg`
            : 'No weigh-ins in this period'
        }
        controls={<Segmented label="Period" value={range} options={ranges} onChange={setRange} />}
      >
        {weightPoints.length === 0 ? (
          <p className="muted" style={{ padding: 16 }}>
            No weigh-ins in this period. <Link to="/log/body">Log your weight</Link>
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weightPoints} margin={{ top: 16, right: 56, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={colors.grid} />
              <XAxis dataKey="date" tickFormatter={tick} {...axisProps} stroke={colors.axis} minTickGap={24} />
              <YAxis {...axisProps} stroke={colors.axis} width={40} domain={[weightTicks[0], weightTicks[weightTicks.length - 1]]} ticks={weightTicks} interval={0} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => formatDate(String(d))} formatter={(v) => [`${formatNumber(Number(v), 2)} kg`, 'Weight']} />
              {weight.data?.targetKg != null && (
                <ReferenceLine
                  y={weight.data.targetKg}
                  stroke={colors.target}
                  strokeDasharray="4 4"
                  label={{ value: `Target ${formatNumber(weight.data.targetKg)}`, position: 'right', fill: colors.axis, fontSize: 12 }}
                />
              )}
              <Line
                type="monotone"
                dataKey="weightKg"
                stroke={colors.body}
                strokeWidth={2}
                dot={weightPoints.length <= 31 ? { r: 4, fill: colors.body, stroke: colors.surface, strokeWidth: 2 } : false}
                activeDot={{ r: 5, stroke: colors.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard title="Workouts per week" summary="Workouts per week over the last 12 weeks">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={perWeek?.weeks ?? []} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="weekStart" tickFormatter={tick} {...axisProps} stroke={colors.axis} minTickGap={16} />
            <YAxis {...axisProps} stroke={colors.axis} width={40} allowDecimals={false} />
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(d) => `Week of ${formatDate(String(d))}`}
              formatter={(v) => [v, 'Workouts']}
              cursor={{ fill: colors.grid }}
            />
            <Bar dataKey="workouts" fill={colors.workout} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Weight lifted per week" summary="Kilograms lifted per week (repetitions times weight), over the last 12 weeks">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={volume} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="weekStart" tickFormatter={tick} {...axisProps} stroke={colors.axis} minTickGap={16} />
            <YAxis {...axisProps} stroke={colors.axis} width={48} tickFormatter={(v: number) => (v >= 10000 ? `${Math.round(v / 1000)}K` : v.toLocaleString())} />
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(d) => `Week of ${formatDate(String(d))}`}
              formatter={(v) => [`${formatNumber(Number(v), 0)} kg`, 'Lifted']}
              cursor={{ fill: colors.grid }}
            />
            <Bar dataKey="volumeKg" fill={colors.workout} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </main>
  )
}
