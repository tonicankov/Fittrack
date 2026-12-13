import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { WeekBars, WeightChart } from '../../components/Charts'
import DateField from '../../components/DateField'
import TargetMeter, { macroIcons, nothingEaten } from '../../components/TargetMeter'
import { Badge, Button, Card, ErrorBox, Field, Hero, Icon, Input, Notice, PageTitle, Row, Screen, Segmented, T, digitsOnly } from '../../components/ui'
import { api, fieldError, query } from '../../lib/api'
import { addDays, formatDate, formatNumber, parseNumber, today, type DailyTotals, type Goal, type Targets, type WeekVolume, type WeightTrend, type WorkoutsPerWeek } from '../../lib/shared'
import { fonts, useTheme } from '../../lib/theme'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'

const directionText = { lose: 'Losing weight', gain: 'Gaining weight', maintain: 'Keeping your weight' } as const

function WeightGoalForm({ goal, onDone }: { goal: Goal | null; onDone: () => void }) {
  const [target, setTarget] = useState(goal ? String(goal.targetValue) : '')
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  // Changing the target starts a new goal from today's weight
  async function submit() {
    setBusy(true)
    setError(null)
    try {
      if (goal) await api.put(`/api/goals/${goal.id}`, { targetValue: goal.targetValue, targetDate: goal.targetDate, status: 'Archived' })
      await api.post('/api/goals', { metric: 'BodyWeight', targetValue: parseNumber(target), targetDate: targetDate || null })
      onDone()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <ErrorBox error={error} />
      <Row gap={8} style={{ alignItems: 'flex-start' }}>
        <Field label="Target weight (kg)" error={fieldError(error, 'targetValue')} style={{ flex: 1 }}>
          <Input big keyboardType="decimal-pad" value={target} onChangeText={(t) => setTarget(digitsOnly(t, true))} />
        </Field>
        <Field label="By (optional)" error={fieldError(error, 'targetDate')} style={{ flex: 1.2 }}>
          <DateField value={targetDate} onChange={setTargetDate} min={addDays(today(), 1)} max={null} label="Target date" placeholder="Any time" />
        </Field>
      </Row>
      <Row>
        <Button title="Save target" onPress={submit} busy={busy} disabled={!target} />
        <Button title="Cancel" variant="secondary" onPress={onDone} />
      </Row>
    </View>
  )
}

function Breakdown({ targets }: { targets: Targets }) {
  const adjustment = targets.calories - targets.maintenance
  const item = (label: string, value: string) => (
    <View key={label}>
      <T v="small">{label}</T>
      <T v="num">{value}</T>
    </View>
  )
  return (
    <Row gap={18} style={{ flexWrap: 'wrap' }}>
      {item('Resting', String(targets.bmr))}
      {item(targets.usedSteps ? 'Daily life (steps)' : 'Daily life', `+${targets.dailyLife - targets.bmr}`)}
      {item('Workouts', `+${targets.exercise}`)}
      {adjustment !== 0 && item(adjustment < 0 ? 'To lose' : 'To gain', `${adjustment > 0 ? '+' : '−'}${Math.abs(adjustment)}`)}
    </Row>
  )
}

function TodayCard({ refresh }: { refresh: number }) {
  const c = useTheme()
  const day = today()
  const targets = useTargets(day, day)
  const eaten = useAsync(() => api.get<DailyTotals[]>(`/api/meals/daily-totals${query({ from: day, to: day })}`), [day, refresh])
  const [editing, setEditing] = useState(false)
  const reloadTargets = targets.reload

  useFocusEffect(
    useCallback(() => {
      void reloadTargets()
    }, [reloadTargets]),
  )

  const data = targets.data
  if (!data) return null
  const t = data.targetsOn(day)
  const goal = data.goal
  const current = data.latestWeight
  const totals = eaten.data?.[0]

  return (
    <Card>
      <Hero style={{ margin: -16, marginBottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: 20 }}>
        <Row gap={6}>
          <Icon name="flame" size={18} color={c.onHero} />
          <T v="label" color={c.onHero}>
            Today’s target
          </T>
        </Row>
        <Row gap={6} style={{ alignItems: 'baseline' }}>
          <T v="bigNum" color={c.onHero}>
            {t ? formatNumber(t.calories, 0) : '–'}
          </T>
          <T v="h3" color={c.onHero}>
            kcal
          </T>
        </Row>
        {t && (
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {(
              [
                ['protein', t.proteinG, 'protein'],
                ['carbs', t.carbsG, 'carbs'],
                ['fat', t.fatG, 'fat'],
              ] as const
            ).map(([macro, grams, label]) => (
              <Row key={macro} gap={5} style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingVertical: 4, paddingLeft: 7, paddingRight: 10 }}>
                <Icon name={macroIcons[macro]} size={15} color={c.onHero} />
                <T color={c.onHero} style={{ fontSize: 14 }}>
                  <T v="num" color={c.onHero} style={{ fontSize: 17 }}>
                    {grams}
                  </T>{' '}
                  g {label}
                </T>
              </Row>
            ))}
          </Row>
        )}
      </Hero>

      <View style={{ backgroundColor: c.surface2, borderLeftWidth: 5, borderLeftColor: c.yellow, borderRadius: 12, padding: 12, gap: 2 }}>
        <Row gap={8}>
          <Badge name="scale-outline" color={c.yellow} size={28} />
          <T v="label">{t ? directionText[t.direction] : 'Weight'}</T>
        </Row>
        <T>
          <T style={{ fontFamily: fonts.displayBold, fontSize: 28 }}>{current ? formatNumber(current.weightKg) : '–'}</T>
          {goal ? (
            <>
              {'  →  '}
              <T style={{ fontFamily: fonts.displayBold, fontSize: 28 }}>{formatNumber(goal.targetValue)}</T>
            </>
          ) : null}{' '}
          kg
        </T>
        {goal?.targetDate && <T v="muted">by {formatDate(goal.targetDate)}</T>}
        {!editing && <Button title={goal ? 'Change target' : 'Set a target weight'} variant="link" onPress={() => setEditing(true)} />}
      </View>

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
        <Notice>{`Add your ${data.missing.join(', ')} under Me to get your calorie and macro targets.`}</Notice>
      ) : !current ? (
        <Notice>Log your weight under Log → Body to get your calorie and macro targets.</Notice>
      ) : (
        t && (
          <>
            <TargetMeter targets={t} eaten={totals ?? nothingEaten} />
            <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
              <Breakdown targets={t} />
            </View>
          </>
        )
      )}
    </Card>
  )
}

const ranges = [
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '1y', label: '1 year' },
  { value: 'all', label: 'All' },
] as const

export default function ProgressScreen() {
  const c = useTheme()
  const [range, setRange] = useState<(typeof ranges)[number]['value']>('90d')
  const [pulls, setPulls] = useState(0)
  const weight = useAsync(() => api.get<WeightTrend>(`/api/stats/weight${query({ range })}`), [range, pulls])
  const training = useAsync(
    () => Promise.all([api.get<WorkoutsPerWeek>('/api/stats/workouts-per-week?weeks=12'), api.get<WeekVolume[]>('/api/stats/volume?weeks=12')]),
    [pulls],
  )
  const points = weight.data?.points ?? []

  return (
    <Screen onRefresh={() => setPulls((n) => n + 1)}>
      <PageTitle>Progress</PageTitle>
      <ErrorBox error={weight.error ?? training.error} />
      <TodayCard refresh={pulls} />

      <Card>
        <Row gap={10}>
          <Badge name="trending-down" color={c.yellow} />
          <T v="h2">Body weight</T>
        </Row>
        <Segmented value={range} onChange={setRange} options={ranges.map((r) => ({ value: r.value, label: r.label }))} />
        {points.length === 0 ? <T v="muted">No weigh-ins in this period.</T> : <WeightChart points={points} target={weight.data?.targetKg ?? null} />}
      </Card>

      <Card>
        <Row gap={10}>
          <Badge name="calendar" color={c.blue} />
          <T v="h2">Workouts per week</T>
        </Row>
        <WeekBars data={(training.data?.[0].weeks ?? []).map((w) => ({ weekStart: w.weekStart, value: w.workouts }))} color={c.blue} />
      </Card>

      <Card>
        <Row gap={10}>
          <Badge name="barbell" color={c.blue} />
          <T v="h2">Weight lifted per week</T>
        </Row>
        <WeekBars
          data={(training.data?.[1] ?? []).map((w) => ({ weekStart: w.weekStart, value: w.volumeKg }))}
          color={c.blue}
          format={(v) => (v >= 10000 ? `${Math.round(v / 1000)}K` : formatNumber(v, 0))}
        />
      </Card>
    </Screen>
  )
}
