import { View } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'
import { calorieBand, dietStyles, formatNumber, type Targets } from '../lib/shared'
import { fonts, macroColor, useTheme, type Macro } from '../lib/theme'
import { Row, T, type IconName } from './ui'

export interface Eaten {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export const nothingEaten: Eaten = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }

export const macroIcons: Record<Macro, IconName> = {
  kcal: 'flame',
  protein: 'barbell',
  carbs: 'leaf',
  fat: 'water',
}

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
  const c = useTheme()
  const centre = SIZE / 2
  return (
    <Svg width={SIZE} height={SIZE}>
      {rings.map((ring, i) => {
        const r = centre - STROKE / 2 - i * (STROKE + GAP)
        const length = 2 * Math.PI * r
        const share = ring.target > 0 ? Math.min(1, ring.value / ring.target) : 0
        const color = macroColor(c, ring.macro)
        return (
          <G key={ring.macro} rotation={-90} origin={`${centre}, ${centre}`}>
            <Circle cx={centre} cy={centre} r={r} stroke={color} strokeOpacity={0.2} strokeWidth={STROKE} fill="none" />
            {share > 0 && (
              <Circle
                cx={centre}
                cy={centre}
                r={r}
                stroke={color}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={`${share * length} ${length}`}
                fill="none"
              />
            )}
          </G>
        )
      })}
    </Svg>
  )
}

/** Calories, protein, carbs and fat eaten against the day's targets, as rings with the numbers beside them. */
export default function TargetMeter({ targets, eaten }: { targets: Targets; eaten: Eaten }) {
  const c = useTheme()
  const diet = dietStyles.find((d) => d.value === targets.diet)
  const rings: Ring[] = [
    { macro: 'kcal', label: 'Calories', value: eaten.calories, target: targets.calories, unit: 'kcal', limit: calorieBand(targets.calories, targets.direction)[1] },
    { macro: 'protein', label: 'Protein', value: eaten.proteinG, target: targets.proteinG, unit: 'g' },
    { macro: 'carbs', label: 'Carbs', value: eaten.carbsG, target: targets.carbsG, unit: 'g' },
    { macro: 'fat', label: 'Fat', value: eaten.fatG, target: targets.fatG, unit: 'g' },
  ]
  return (
    <View style={{ gap: 12 }}>
      <Row gap={20}>
        <Rings rings={rings} />
        <View style={{ flex: 1, gap: 8 }}>
          {rings.map((ring) => {
            const over = ring.limit != null && ring.value > ring.limit
            return (
              <View key={ring.macro} accessibilityLabel={`${ring.label}: ${formatNumber(ring.value, 0)} of ${formatNumber(ring.target, 0)} ${ring.unit}`}>
                <Row gap={6}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: macroColor(c, ring.macro) }} />
                  <T style={{ fontFamily: fonts.semibold, fontSize: 13 }} color={c.inkSoft}>
                    {ring.label}
                    {over ? ', over the range' : ''}
                  </T>
                </Row>
                <T style={{ paddingLeft: 14, fontSize: 14 }} color={c.inkSoft}>
                  <T style={{ fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.2 }}>{formatNumber(ring.value, 0)}</T> / {formatNumber(ring.target, 0)} {ring.unit}
                </T>
              </View>
            )
          })}
        </View>
      </Row>
      {diet && <T v="small">{diet.label} diet. You can change it under Me.</T>}
    </View>
  )
}
