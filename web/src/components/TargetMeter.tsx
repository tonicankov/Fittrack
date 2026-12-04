import { calorieBand, type Targets } from '../lib/nutrition'
import { formatNumber } from '../lib/format'

interface Props {
  targets: Targets
  calories: number
  proteinG: number
}

function Bar({ label, value, target, unit, band }: { label: string; value: number; target: number; unit: string; band?: [number, number] }) {
  const max = Math.max(target * 1.25, value)
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`
  const left = target - value
  const over = band ? value > band[1] : false
  return (
    <div className="meter">
      <div className="meter-head">
        <span className="meter-label">{label}</span>
        <span className="meter-value">
          <strong>{formatNumber(value, 0)}</strong> / {formatNumber(target, 0)} {unit}
        </span>
      </div>
      <div
        className={`meter-track${over ? ' is-over' : ''}`}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
      >
        {band && <span className="meter-band" style={{ left: pct(band[0]), width: `calc(${pct(band[1])} - ${pct(band[0])})` }} />}
        <span className="meter-fill" style={{ width: pct(value) }} />
        <span className="meter-target" style={{ left: pct(target) }} />
      </div>
      <span className="meter-note">{left > 0 ? `${formatNumber(left, 0)} ${unit} to go` : over ? 'Over the target range' : 'Target reached'}</span>
    </div>
  )
}

/** Calories and protein eaten against the day's targets. */
export default function TargetMeter({ targets, calories, proteinG }: Props) {
  return (
    <div className="meters" data-kind="meal">
      <Bar label="Calories" value={calories} target={targets.calories} unit="kcal" band={calorieBand(targets.calories, targets.direction)} />
      <Bar label="Protein" value={proteinG} target={targets.proteinG} unit="g" />
    </div>
  )
}
