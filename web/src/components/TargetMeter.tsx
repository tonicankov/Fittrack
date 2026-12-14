import type { ComponentType } from 'react'
import { formatNumber } from '../lib/format'
import { calorieBand, dietStyles, type Targets } from '../lib/nutrition'
import { CarbsIcon, FatIcon, FlameIcon, ProteinIcon } from './Icons'

export interface Eaten {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

type Macro = 'kcal' | 'protein' | 'carbs' | 'fat'

const icons: Record<Macro, ComponentType<{ size?: number }>> = {
  kcal: FlameIcon,
  protein: ProteinIcon,
  carbs: CarbsIcon,
  fat: FatIcon,
}

interface BarProps {
  macro: Macro
  label: string
  value: number
  target: number
  unit: string
  band?: [number, number]
}

function Bar({ macro, label, value, target, unit, band }: BarProps) {
  const max = Math.max(target * 1.25, value)
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`
  const left = target - value
  const over = band ? value > band[1] : false
  const Icon = icons[macro]
  return (
    <div className="meter" data-macro={macro}>
      <div className="meter-head">
        <span className="title-row">
          <span className="badge-icon badge-icon-small">
            <Icon size={17} />
          </span>
          <span className="meter-label">{label}</span>
        </span>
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

/** Calories, protein, carbs and fat eaten against the day's targets. */
export default function TargetMeter({ targets, eaten }: { targets: Targets; eaten: Eaten }) {
  const diet = dietStyles.find((d) => d.value === targets.diet)
  return (
    <div className="meters">
      <Bar macro="kcal" label="Calories" value={eaten.calories} target={targets.calories} unit="kcal" band={calorieBand(targets.calories, targets.direction)} />
      <Bar macro="protein" label="Protein" value={eaten.proteinG} target={targets.proteinG} unit="g" />
      <div className="meters-pair">
        <Bar macro="carbs" label="Carbs" value={eaten.carbsG} target={targets.carbsG} unit="g" />
        <Bar macro="fat" label="Fat" value={eaten.fatG} target={targets.fatG} unit="g" />
      </div>
      {diet && <span className="meter-note">{diet.label} diet. Change it under Me.</span>}
    </div>
  )
}

/** Zeros for a day with nothing eaten yet. */
export const nothingEaten: Eaten = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
