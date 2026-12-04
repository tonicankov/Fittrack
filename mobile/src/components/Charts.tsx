import { useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import { formatNumber, parseDate } from '../lib/shared'
import { useTheme } from '../lib/theme'

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const tick = (date: string) => shortDate.format(parseDate(date))
const HEIGHT = 200
const PAD = { top: 12, right: 12, bottom: 22, left: 36 }

function useWidth() {
  const [width, setWidth] = useState(0)
  return { width, onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width) }
}

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = Math.max(1, max - min)
  const raw = span / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let t = start; t <= max + step * 0.5; t += step) ticks.push(Number(t.toFixed(6)))
  return ticks
}

/** Body weight over time, with the target as a dashed line. */
export function WeightChart({ points, target }: { points: { date: string; weightKg: number }[]; target: number | null }) {
  const c = useTheme()
  const { width, onLayout } = useWidth()
  const values = [...points.map((p) => p.weightKg), ...(target != null ? [target] : [])]
  const ticks = niceTicks(Math.floor(Math.min(...values) - 0.5), Math.ceil(Math.max(...values) + 0.5))
  const lo = ticks[0]
  const hi = ticks[ticks.length - 1]
  const innerW = Math.max(1, width - PAD.left - PAD.right)
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW)
  const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo || 1)) * innerH
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(p.weightKg)}`).join(' ')
  const labelEvery = Math.max(1, Math.ceil(points.length / 4))

  return (
    <View onLayout={onLayout} style={{ height: HEIGHT }} accessibilityLabel={`Body weight from ${points[0]?.weightKg} to ${points.at(-1)?.weightKg} kg`}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {ticks.map((t) => (
            <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={c.line} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={`l${t}`} x={PAD.left - 6} y={y(t) + 4} fontSize={11} fill={c.inkSoft} textAnchor="end">
              {formatNumber(t, 1)}
            </SvgText>
          ))}
          {target != null && <Line x1={PAD.left} x2={width - PAD.right} y1={y(target)} y2={y(target)} stroke={c.ink} strokeDasharray="4 4" strokeWidth={1.5} />}
          <Path d={path} stroke={c.yellow} strokeWidth={2} fill="none" />
          {points.length <= 31 && points.map((p, i) => <Circle key={p.date} cx={x(i)} cy={y(p.weightKg)} r={3.5} fill={c.yellow} stroke={c.surface} strokeWidth={1.5} />)}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <SvgText key={`d${p.date}`} x={x(i)} y={HEIGHT - 6} fontSize={11} fill={c.inkSoft} textAnchor="middle">
                {tick(p.date)}
              </SvgText>
            ) : null,
          )}
        </Svg>
      )}
    </View>
  )
}

/** One bar per week. */
export function WeekBars({ data, color, format = (v) => String(v) }: { data: { weekStart: string; value: number }[]; color: string; format?: (v: number) => string }) {
  const c = useTheme()
  const { width, onLayout } = useWidth()
  const max = Math.max(1, ...data.map((d) => d.value))
  const ticks = niceTicks(0, max)
  const top = ticks[ticks.length - 1]
  const innerW = Math.max(1, width - PAD.left - PAD.right)
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const slot = innerW / Math.max(1, data.length)
  const barW = Math.min(22, slot * 0.6)
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH

  return (
    <View onLayout={onLayout} style={{ height: HEIGHT }}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          {ticks.map((t) => (
            <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={c.line} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={`l${t}`} x={PAD.left - 6} y={y(t) + 4} fontSize={11} fill={c.inkSoft} textAnchor="end">
              {format(t)}
            </SvgText>
          ))}
          {data.map((d, i) => {
            const h = (d.value / top) * innerH
            return h > 0 ? <Rect key={d.weekStart} x={PAD.left + slot * i + (slot - barW) / 2} y={PAD.top + innerH - h} width={barW} height={h} rx={3} fill={color} /> : null
          })}
          {data.map((d, i) =>
            i % 3 === data.length % 3 ? (
              <SvgText key={`d${d.weekStart}`} x={PAD.left + slot * i + slot / 2} y={HEIGHT - 6} fontSize={11} fill={c.inkSoft} textAnchor="middle">
                {tick(d.weekStart)}
              </SvgText>
            ) : null,
          )}
        </Svg>
      )}
    </View>
  )
}
