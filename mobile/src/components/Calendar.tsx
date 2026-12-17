import { View } from 'react-native'
import { addDays, parseDate, toDateString, today } from '../lib/shared'
import { fonts, useTheme } from '../lib/theme'
import { IconButton, Row, T } from './ui'

export type DayMark = 'hit' | 'miss' | null

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })

export const monthStart = (date: string) => `${date.slice(0, 7)}-01`

export function monthEnd(date: string): string {
  const d = parseDate(monthStart(date))
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  return toDateString(d)
}

function shiftMonth(date: string, months: number): string {
  const d = parseDate(monthStart(date))
  d.setMonth(d.getMonth() + months)
  return toDateString(d)
}

interface Props {
  month: string
  onMonthChange: (month: string) => void
  markOf: (date: string) => DayMark
  color: string
}

/** A month grid, weeks starting on Monday, with a dot under each marked day. */
export default function Calendar({ month, onMonthChange, markOf, color }: Props) {
  const c = useTheme()
  const first = monthStart(month)
  const last = monthEnd(month)
  const leading = (parseDate(first).getDay() + 6) % 7
  const days: (string | null)[] = Array.from({ length: leading }, () => null)
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(d)
  while (days.length % 7 !== 0) days.push(null)
  const now = today()
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFormat.format(parseDate(addDays('2026-11-30', i))))

  const weeks: (string | null)[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))

  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <T style={{ fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.3 }}>{monthFormat.format(parseDate(first))}</T>
        <Row gap={0}>
          <IconButton name="chevron-back" label="Previous month" color={c.tint} onPress={() => onMonthChange(shiftMonth(first, -1))} />
          <IconButton name="chevron-forward" label="Next month" color={c.tint} disabled={monthStart(now) === first} onPress={() => onMonthChange(shiftMonth(first, 1))} />
        </Row>
      </Row>
      <Row gap={0}>
        {weekdays.map((w, i) => (
          <T key={i} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 12 }} color={c.inkFaint}>
            {w}
          </T>
        ))}
      </Row>
      {weeks.map((week, i) => (
        <Row key={i} gap={0}>
          {week.map((d, j) => {
            if (!d) return <View key={j} style={{ flex: 1 }} />
            const mark = d > now ? null : markOf(d)
            const isToday = d === now
            return (
              <View
                key={j}
                accessibilityLabel={`${parseDate(d).getDate()}${mark === 'hit' ? ', done' : mark === 'miss' ? ', off track' : ''}`}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <T
                  style={{ fontFamily: isToday ? fonts.displayBold : mark ? fonts.bold : fonts.medium, fontSize: 17, fontVariant: ['tabular-nums'] }}
                  color={isToday ? c.tint : c.ink}
                >
                  {parseDate(d).getDate()}
                </T>
                <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: mark === 'hit' ? color : mark === 'miss' ? c.kcal : 'transparent' }} />
              </View>
            )
          })}
        </Row>
      ))}
    </View>
  )
}
