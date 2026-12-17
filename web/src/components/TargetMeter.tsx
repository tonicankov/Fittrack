import { formatNumber } from '../lib/format'
import { calorieBand, dietStyles, type Targets } from '../lib/nutrition'

export interface Eaten {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

/** Zeros for a day with nothing eaten yet. */
export const nothingEaten: Eaten = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }

type Macro = 'kcal' | 'protein' | 'carbs' | 'fat'

interface Ring {
  macro: Macro
  label: string
  value: number
  target: number
  unit: string
  /** Above this the day is off track (calories only). */
  limit?: number
}

const SIZE = 132
const STROKE = 12
const GAP = 3

/** Concentric rings like Apple's Activity rings, one per macro, outermost first. */
function Rings({ rings }: { rings: Ring[] }) {
  const centre = SIZE / 2
  return (
    <svg className="rings" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
      {rings.map((ring, i) => {
        const r = centre - STROKE / 2 - i * (STROKE + GAP)
        const length = 2 * Math.PI * r
        const share = ring.target > 0 ? Math.min(1, ring.value / ring.target) : 0
        return (
          <g key={ring.macro} data-macro={ring.macro} transform={`rotate(-90 ${centre} ${centre})`}>
            <circle className="ring-track" cx={centre} cy={centre} r={r} strokeWidth={STROKE} />
            {share > 0 && (
              <circle
                className="ring-fill"
                cx={centre}
                cy={centre}
                r={r}
                strokeWidth={STROKE}
                strokeDasharray={`${share * length} ${length}`}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

function note(ring: Ring) {
  const left = ring.target - ring.value
  if (ring.limit != null && ring.value > ring.limit) return 'Over the target range'
  if (left > 0) return `${formatNumber(left, 0)} ${ring.unit} to go`
  return 'Target reached'
}

/** Calories, protein, carbs and fat eaten against the day's targets, as rings with the numbers beside them. */
export default function TargetMeter({ targets, eaten }: { targets: Targets; eaten: Eaten }) {
  const diet = dietStyles.find((d) => d.value === targets.diet)
  const rings: Ring[] = [
    { macro: 'kcal', label: 'Calories', value: eaten.calories, target: targets.calories, unit: 'kcal', limit: calorieBand(targets.calories, targets.direction)[1] },
    { macro: 'protein', label: 'Protein', value: eaten.proteinG, target: targets.proteinG, unit: 'g' },
    { macro: 'carbs', label: 'Carbs', value: eaten.carbsG, target: targets.carbsG, unit: 'g' },
    { macro: 'fat', label: 'Fat', value: eaten.fatG, target: targets.fatG, unit: 'g' },
  ]
  return (
    <div className="targets">
      <div className="targets-body">
        <Rings rings={rings} />
        <ul className="ring-legend">
          {rings.map((ring) => (
            <li key={ring.macro} data-macro={ring.macro}>
              <span className="ring-label">{ring.label}</span>
              <span className="ring-value" role="meter" aria-label={ring.label} aria-valuemin={0} aria-valuemax={Math.round(ring.target)} aria-valuenow={Math.round(ring.value)} title={note(ring)}>
                <strong>{formatNumber(ring.value, 0)}</strong> / {formatNumber(ring.target, 0)} {ring.unit}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {diet && <p className="meter-note">{diet.label} diet. You can change it under Me.</p>}
    </div>
  )
}
