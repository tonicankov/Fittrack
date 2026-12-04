import { View } from 'react-native'
import { calorieBand, formatNumber, type Targets } from '../lib/shared'
import { useTheme } from '../lib/theme'
import { Row, T } from './ui'

function Bar({ label, value, target, unit, band }: { label: string; value: number; target: number; unit: string; band?: [number, number] }) {
  const c = useTheme()
  const max = Math.max(target * 1.25, value)
  const pct = (v: number) => Math.min(100, (v / max) * 100)
  const left = target - value
  const over = band ? value > band[1] : false
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T v="strong">{label}</T>
        <T v="muted">
          <T v="num">{formatNumber(value, 0)}</T> / {formatNumber(target, 0)} {unit}
        </T>
      </Row>
      <View style={{ height: 14, borderRadius: 7, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, overflow: 'visible' }}>
        {band && (
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${pct(band[0])}%`, width: `${pct(band[1]) - pct(band[0])}%`, backgroundColor: c.green + '30' }} />
        )}
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${pct(value)}%`, borderRadius: 7, backgroundColor: over ? c.red : c.green }} />
        <View style={{ position: 'absolute', top: -4, bottom: -4, width: 3, marginLeft: -1.5, left: `${pct(target)}%`, borderRadius: 2, backgroundColor: c.ink }} />
      </View>
      <T v="small">{left > 0 ? `${formatNumber(left, 0)} ${unit} to go` : over ? 'Over the target range' : 'Target reached'}</T>
    </View>
  )
}

export default function TargetMeter({ targets, calories, proteinG }: { targets: Targets; calories: number; proteinG: number }) {
  return (
    <View style={{ gap: 14 }}>
      <Bar label="Calories" value={calories} target={targets.calories} unit="kcal" band={calorieBand(targets.calories, targets.direction)} />
      <Bar label="Protein" value={proteinG} target={targets.proteinG} unit="g" />
    </View>
  )
}
