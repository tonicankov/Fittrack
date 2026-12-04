import { useState } from 'react'
import { Alert, View } from 'react-native'
import { api, fieldError } from '../../lib/api'
import { formatDate, formatNumber, parseNumber, today, type Measurement, type StepCount } from '../../lib/shared'
import { useAsync } from '../../lib/useAsync'
import DateField from '../DateField'
import { Button, Card, digitsOnly, Empty, EntryCard, ErrorBox, Field, Input, Notice, Row, T } from '../ui'

interface Day {
  date: string
  weight: Measurement | null
  steps: number | null
}

export default function BodyLog() {
  const [date, setDate] = useState(today())
  const [form, setForm] = useState({ weightKg: '', bodyFatPct: '', steps: '' })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  const { data, reload, loading } = useAsync(async () => {
    const [measurements, steps] = await Promise.all([api.get<Measurement[]>('/api/measurements'), api.get<StepCount[]>('/api/steps')])
    const map = new Map<string, Day>()
    for (const m of measurements) map.set(m.date, { date: m.date, weight: m, steps: null })
    for (const s of steps) map.set(s.date, { ...(map.get(s.date) ?? { date: s.date, weight: null }), steps: s.steps })
    const days = [...map.values()].sort((a, b) => b.date.localeCompare(a.date))
    fill(date, days)
    return days
  }, [])

  const days = data ?? []
  const existing = days.find((d) => d.date === date)

  function fill(day: string, list: Day[]) {
    const d = list.find((x) => x.date === day)
    setForm({
      weightKg: d?.weight ? String(d.weight.weightKg) : '',
      bodyFatPct: d?.weight?.bodyFatPct == null ? '' : String(d.weight.bodyFatPct),
      steps: d?.steps == null ? '' : String(d.steps),
    })
  }

  function pick(day: string) {
    setDate(day)
    setSaved(null)
    setError(null)
    fill(day, days)
  }

  async function submit() {
    const weightKg = parseNumber(form.weightKg)
    const steps = parseNumber(form.steps)
    if (weightKg == null && steps == null) {
      setError(new Error('Enter your weight, your steps or both.'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (weightKg != null) await api.put(`/api/measurements/${date}`, { weightKg, bodyFatPct: parseNumber(form.bodyFatPct), waistCm: null })
      if (steps != null) await api.put(`/api/steps/${date}`, { steps: Math.round(steps) })
      setSaved(`Saved for ${date === today() ? 'today' : formatDate(date)}.`)
      await reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  function remove() {
    if (!existing) return
    Alert.alert('Delete this day?', `Everything logged on ${formatDate(date)} is deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (existing.weight) await api.delete(`/api/measurements/${date}`)
            if (existing.steps != null) await api.delete(`/api/steps/${date}`)
            setForm({ weightKg: '', bodyFatPct: '', steps: '' })
            setSaved(null)
            await reload()
          } catch (err) {
            setError(err)
          }
        },
      },
    ])
  }

  return (
    <View style={{ gap: 12 }}>
      <Card kind="body">
        <ErrorBox error={error} />
        {saved && <Notice>{saved}</Notice>}
        <Field label="Date">
          <DateField value={date} onChange={pick} label="Date" />
        </Field>
        <Row gap={8} style={{ alignItems: 'flex-start' }}>
          <Field label="Weight (kg)" error={fieldError(error, 'weightKg')} style={{ flex: 1 }}>
            <Input big keyboardType="decimal-pad" value={form.weightKg} onChangeText={(t) => setForm({ ...form, weightKg: digitsOnly(t, true) })} />
          </Field>
          <Field label="Body fat (%)" error={fieldError(error, 'bodyFatPct')} style={{ flex: 1 }}>
            <Input big keyboardType="decimal-pad" placeholder="–" value={form.bodyFatPct} onChangeText={(t) => setForm({ ...form, bodyFatPct: digitsOnly(t, true) })} />
          </Field>
        </Row>
        <Field label="Steps" error={fieldError(error, 'steps')}>
          <Input big keyboardType="number-pad" value={form.steps} onChangeText={(t) => setForm({ ...form, steps: digitsOnly(t) })} />
        </Field>
        <Row>
          <Button title="Save" onPress={submit} busy={busy} />
          {existing && (
            <View style={{ marginLeft: 'auto' }}>
              <Button title="Delete this day" variant="danger" onPress={remove} />
            </View>
          )}
        </Row>
      </Card>

      {!loading && days.length === 0 && <Empty>Nothing logged yet. Weigh in at the same time of day for a fair trend.</Empty>}
      {days.map((d) => (
        <EntryCard key={d.date} kind="body" onPress={() => pick(d.date)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="strong">{formatDate(d.date)}</T>
            <T v="muted">
              {[
                d.weight ? `${formatNumber(d.weight.weightKg, 2)} kg` : null,
                d.weight?.bodyFatPct != null ? `${formatNumber(d.weight.bodyFatPct)}% fat` : null,
                d.steps != null ? `${d.steps.toLocaleString()} steps` : null,
              ]
                .filter(Boolean)
                .join(', ')}
            </T>
          </Row>
        </EntryCard>
      ))}
    </View>
  )
}
