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

/** A month grid, weeks starting on Monday, with marked days drawn like plates. */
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
    <View style={{ gap: 6 }}>
      <Row style={{ justifyContent: 'center' }}>
        <IconButton name="chevron-back" label="Previous month" onPress={() => onMonthChange(shiftMonth(first, -1))} />
        <T v="strong" style={{ minWidth: 150, textAlign: 'center' }}>
          {monthFormat.format(parseDate(first))}
        </T>
        <IconButton name="chevron-forward" label="Next month" disabled={monthStart(now) === first} onPress={() => onMonthChange(shiftMonth(first, 1))} />
      </Row>
      <Row gap={0}>
        {weekdays.map((w, i) => (
          <T key={i} v="label" style={{ flex: 1, textAlign: 'center' }}>
            {w}
          </T>
        ))}
      </Row>
      {weeks.map((week, i) => (
        <Row key={i} gap={0}>
          {week.map((d, j) => {
            if (!d) return <View key={j} style={{ flex: 1 }} />
            const mark = d > now ? null : markOf(d)
            return (
              <View key={j} style={{ flex: 1, alignItems: 'center', paddingVertical: 2 }}>
                <View
                  accessibilityLabel={`${parseDate(d).getDate()}${mark === 'hit' ? ', done' : mark === 'miss' ? ', off track' : ''}`}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: mark === 'hit' ? color : 'transparent',
                    borderWidth: mark === 'miss' || (d === now && !mark) ? 2 : 0,
                    borderColor: mark === 'miss' ? c.red + 'aa' : c.lineStrong,
                  }}
                >
                  <T style={{ fontFamily: fonts.display, fontSize: 17 }} color={mark === 'hit' ? c.onPlate : mark === 'miss' ? c.red : d === now ? c.ink : c.inkSoft}>
                    {parseDate(d).getDate()}
                  </T>
                </View>
              </View>
            )
          })}
        </Row>
      ))}
    </View>
  )
}
