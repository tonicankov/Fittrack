import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api/client'
import type { Measurement, StepCount } from '../../api/types'
import { Empty, ErrorAlert, Field, fieldError } from '../../components/Form'
import { formatDate, formatNumber, parseNumber, today } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'

interface Day {
  date: string
  weight: Measurement | null
  steps: number | null
}

const numeric = (value: string) => value.replace(/[^\d.,]/g, '')

export default function BodyPage() {
  const { data, reload, loading } = useAsync(async () => {
    const [measurements, steps] = await Promise.all([api.get<Measurement[]>('/api/measurements'), api.get<StepCount[]>('/api/steps')])
    return { measurements, steps }
  }, [])
  const [date, setDate] = useState(today())
  const [form, setForm] = useState({ weightKg: '', bodyFatPct: '', steps: '' })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  // One row per day that has a weigh-in, a step count or both, newest first
  const days: Day[] = (() => {
    const map = new Map<string, Day>()
    for (const m of data?.measurements ?? []) map.set(m.date, { date: m.date, weight: m, steps: null })
    for (const s of data?.steps ?? []) map.set(s.date, { ...(map.get(s.date) ?? { date: s.date, weight: null }), steps: s.steps })
    return [...map.values()].sort((a, b) => b.date.localeCompare(a.date))
  })()
  const existing = days.find((d) => d.date === date)

  function pick(day: string) {
    setDate(day)
    setSaved(null)
    setError(null)
    const d = days.find((x) => x.date === day)
    setForm({
      weightKg: d?.weight ? String(d.weight.weightKg) : '',
      bodyFatPct: d?.weight?.bodyFatPct == null ? '' : String(d.weight.bodyFatPct),
      steps: d?.steps == null ? '' : String(d.steps),
    })
  }

  // Open with today filled in, if it was already logged
  const [prefilled, setPrefilled] = useState(false)
  useEffect(() => {
    if (data && !prefilled) {
      setPrefilled(true)
      pick(today())
    }
  }, [data, prefilled])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const weightKg = parseNumber(form.weightKg)
    const steps = parseNumber(form.steps)
    if (weightKg == null && steps == null) {
      setError(new Error('Enter your weight, your steps or both.'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (weightKg != null) {
        await api.put<Measurement>(`/api/measurements/${date}`, { weightKg, bodyFatPct: parseNumber(form.bodyFatPct), waistCm: null })
      }
      if (steps != null) {
        await api.put<StepCount>(`/api/steps/${date}`, { steps: Math.round(steps) })
      }
      setSaved(`Saved for ${date === today() ? 'today' : formatDate(date)}.`)
      await reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!existing || !confirm(`Delete everything logged on ${formatDate(date)}?`)) return
    try {
      if (existing.weight) await api.delete(`/api/measurements/${date}`)
      if (existing.steps != null) await api.delete(`/api/steps/${date}`)
      setForm({ weightKg: '', bodyFatPct: '', steps: '' })
      setSaved(null)
      await reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <>
      <form className="card form" onSubmit={submit} data-kind="body" style={{ marginBottom: 24 }}>
        <ErrorAlert error={error} />
        {saved && (
          <div className="notice" role="status">
            {saved}
          </div>
        )}
        <Field label="Date" error={fieldError(error, 'date')}>
          {(p) => <input {...p} type="date" required max={today()} value={date} onChange={(e) => e.target.value && pick(e.target.value)} />}
        </Field>
        <div className="form-row form-row-3">
          <Field label="Weight (kg)" error={fieldError(error, 'weightKg')}>
            {(p) => <input {...p} inputMode="decimal" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: numeric(e.target.value) })} />}
          </Field>
          <Field label="Body fat (%)" error={fieldError(error, 'bodyFatPct')}>
            {(p) => <input {...p} inputMode="decimal" placeholder="Optional" value={form.bodyFatPct} onChange={(e) => setForm({ ...form, bodyFatPct: numeric(e.target.value) })} />}
          </Field>
          <Field label="Steps" error={fieldError(error, 'steps')}>
            {(p) => <input {...p} inputMode="numeric" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value.replace(/\D/g, '') })} />}
          </Field>
        </div>
        <div className="actions">
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          {existing && (
            <button className="btn btn-danger btn-push" type="button" onClick={remove}>
              Delete this day
            </button>
          )}
        </div>
      </form>

      {!loading && days.length === 0 && (
        <Empty>
          <p>Nothing logged yet. Weigh in at the same time of day for a fair trend.</p>
        </Empty>
      )}
      <ul className="entries">
        {days.map((d) => (
          <li key={d.date}>
            <button type="button" className="entry entry-button" data-kind="body" onClick={() => pick(d.date)} aria-pressed={d.date === date}>
              <span className="entry-title">{formatDate(d.date)}</span>
              <span className="entry-meta">
                {[
                  d.weight ? `${formatNumber(d.weight.weightKg, 2)} kg` : null,
                  d.weight?.bodyFatPct != null ? `${formatNumber(d.weight.bodyFatPct)}% fat` : null,
                  d.steps != null ? `${d.steps.toLocaleString()} steps` : null,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
