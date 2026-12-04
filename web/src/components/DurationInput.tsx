import { splitClock } from '../lib/format'

interface Props {
  /** Total seconds, or null when empty. */
  value: number | null
  onChange: (seconds: number | null) => void
  label: string
  /** Leave out the hours box, e.g. for a short cardio interval. */
  withHours?: boolean
  invalid?: boolean
}

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 3)

/** Hours, minutes and seconds as separate boxes, so nobody has to type "1.5" for 1 h 30 min. */
export default function DurationInput({ value, onChange, label, withHours = true, invalid }: Props) {
  const parts = value == null ? null : splitClock(value)
  const minutesValue = parts ? (withHours ? parts.m : parts.h * 60 + parts.m) : null

  function update(change: { h?: string; m?: string; s?: string }) {
    const current = { h: parts?.h ?? 0, m: minutesValue ?? 0, s: parts?.s ?? 0 }
    const next = {
      h: change.h !== undefined ? Number(digits(change.h) || 0) : withHours ? current.h : 0,
      m: change.m !== undefined ? Number(digits(change.m) || 0) : current.m,
      s: change.s !== undefined ? Math.min(59, Number(digits(change.s) || 0)) : current.s,
    }
    const total = next.h * 3600 + next.m * 60 + next.s
    onChange(total > 0 ? total : null)
  }

  const box = (key: 'h' | 'm' | 's', shown: number | null, unit: string) => (
    <label className="clock-box">
      <input
        type="text"
        inputMode="numeric"
        aria-label={`${label}, ${unit === 'h' ? 'hours' : unit === 'min' ? 'minutes' : 'seconds'}`}
        aria-invalid={invalid}
        placeholder="0"
        value={value == null || shown == null ? '' : String(shown)}
        onChange={(e) => update({ [key]: e.target.value })}
        onFocus={(e) => e.target.select()}
      />
      <span>{unit}</span>
    </label>
  )

  return (
    <div className="clock-input" role="group" aria-label={label}>
      {withHours && box('h', parts?.h ?? null, 'h')}
      {box('m', minutesValue, 'min')}
      {box('s', parts?.s ?? null, 's')}
    </div>
  )
}
