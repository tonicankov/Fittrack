import { View } from 'react-native'
import { calorieBand, dietStyles, formatNumber, type Targets } from '../lib/shared'
import { macroColor, useTheme, type Macro } from '../lib/theme'
import { Badge, Row, T, type IconName } from './ui'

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

function Bar({ macro, label, value, target, unit, band, compact }: { macro: Macro; label: string; value: number; target: number; unit: string; band?: [number, number]; compact?: boolean }) {
  const c = useTheme()
  const color = macroColor(c, macro)
  const max = Math.max(target * 1.25, value)
  const pct = (v: number) => Math.min(100, (v / max) * 100)
  const left = target - value
  const over = band ? value > band[1] : false
  return (
    <View style={{ gap: 6, flex: compact ? 1 : undefined }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={8}>
          <Badge name={macroIcons[macro]} color={color} size={28} />
          <T v="strong" style={compact ? { fontSize: 15 } : undefined}>
            {label}
          </T>
        </Row>
        {!compact && (
          <T v="muted">
            <T v="num">{formatNumber(value, 0)}</T> / {formatNumber(target, 0)} {unit}
          </T>
        )}
      </Row>
      {compact && (
        <T v="muted" style={{ fontSize: 14 }}>
          <T v="num" style={{ fontSize: 18 }}>
            {formatNumber(value, 0)}
          </T>{' '}
          / {formatNumber(target, 0)} {unit}
        </T>
      )}
      <View style={{ height: 12, borderRadius: 6, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, overflow: 'visible' }}>
        {band && (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${pct(band[0])}%`, width: `${pct(band[1]) - pct(band[0])}%`, backgroundColor: color + '30' }} />
        )}
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${pct(value)}%`, borderRadius: 6, backgroundColor: over ? c.red : color }} />
        <View style={{ position: 'absolute', top: -4, bottom: -4, width: 3, marginLeft: -1.5, left: `${pct(target)}%`, borderRadius: 2, backgroundColor: c.ink }} />
      </View>
      <T v="small">{left > 0 ? `${formatNumber(left, 0)} ${unit} to go` : over ? 'Over the target range' : 'Target reached'}</T>
    </View>
  )
}

/** Calories, protein, carbs and fat eaten against the day's targets. */
export default function TargetMeter({ targets, eaten }: { targets: Targets; eaten: Eaten }) {
  const diet = dietStyles.find((d) => d.value === targets.diet)
  return (
    <View style={{ gap: 16 }}>
      <Bar macro="kcal" label="Calories" value={eaten.calories} target={targets.calories} unit="kcal" band={calorieBand(targets.calories, targets.direction)} />
      <Bar macro="protein" label="Protein" value={eaten.proteinG} target={targets.proteinG} unit="g" />
      <Row gap={16} style={{ alignItems: 'flex-start' }}>
        <Bar compact macro="carbs" label="Carbs" value={eaten.carbsG} target={targets.carbsG} unit="g" />
        <Bar compact macro="fat" label="Fat" value={eaten.fatG} target={targets.fatG} unit="g" />
      </Row>
      {diet && <T v="small">{diet.label} diet. Change it under Me.</T>}
    </View>
  )
}
