import type { ReactNode } from 'react'
import { addDays, parseDate, toDateString, today } from '../lib/format'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'

export type DayMark = 'hit' | 'miss' | null

interface Props {
  title: string
  /** Any date in the month shown, "2026-12-01". */
  month: string
  onMonthChange: (month: string) => void
  markOf: (date: string) => DayMark
  /** What a marked day means, for the accessible name of each day. */
  hitLabel: string
  missLabel?: string
  legend?: ReactNode
  kind: 'workout' | 'meal'
}

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })

export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`
}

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

/** A month grid, weeks starting on Monday, with marked days. */
export default function Calendar({ title, month, onMonthChange, markOf, hitLabel, missLabel, legend, kind }: Props) {
  const first = monthStart(month)
  const last = monthEnd(month)
  const leading = (parseDate(first).getDay() + 6) % 7
  const days: string[] = []
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(d)
  const now = today()
  const isCurrentMonth = monthStart(now) === first

  // Monday to Sunday, from a known Monday
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFormat.format(parseDate(addDays('2026-11-30', i))))

  return (
    <section className="calendar" data-kind={kind} aria-label={title}>
      <header className="calendar-head">
        {/* The toggle above already says which calendar this is */}
        <h3 className="visually-hidden">{title}</h3>
        <span className="calendar-title">{monthFormat.format(parseDate(first))}</span>
        <div className="calendar-nav">
          <button type="button" className="icon-btn icon-btn-small" onClick={() => onMonthChange(shiftMonth(first, -1))} aria-label="Previous month">
            <ChevronLeftIcon size={20} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-small"
            onClick={() => onMonthChange(shiftMonth(first, 1))}
            disabled={isCurrentMonth}
            aria-label="Next month"
          >
            <ChevronRightIcon size={20} />
          </button>
        </div>
      </header>
      <div className="calendar-grid" role="list">
        {weekdays.map((w, i) => (
          <span key={`w${i}`} className="calendar-weekday" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <span key={`e${i}`} aria-hidden="true" />
        ))}
        {days.map((d) => {
          const mark = d > now ? null : markOf(d)
          const label = `${parseDate(d).getDate()}${mark === 'hit' ? `, ${hitLabel}` : mark === 'miss' && missLabel ? `, ${missLabel}` : ''}`
          return (
            <span key={d} role="listitem" className={`calendar-day${mark ? ` is-${mark}` : ''}${d === now ? ' is-today' : ''}`} aria-label={label}>
              {parseDate(d).getDate()}
            </span>
          )
        })}
      </div>
      {legend && <div className="calendar-legend">{legend}</div>}
    </section>
  )
}
