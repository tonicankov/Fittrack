// Formatting helpers. Timestamps come from the API in UTC and are shown in the
// browser's time zone; calendar dates ("2026-10-12") are shown as they are.

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

/** "2026-10-12" → a Date at local midnight (not UTC, which would shift the day). */
export function parseDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** A Date → "2026-10-12" in local time. */
export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function today(): string {
  return toDateString(new Date())
}

export function addDays(date: string, days: number): string {
  const d = parseDate(date)
  d.setDate(d.getDate() + days)
  return toDateString(d)
}

export function formatDate(date: string): string {
  return dateFormat.format(parseDate(date))
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return `${dateFormat.format(d)}, ${timeFormat.format(d)}`
}

export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

/** "just now", "5 min ago", "3 h ago", then the date. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return formatDateTime(iso)
}

/** The value for an <input type="datetime-local"> showing this moment in local time. */
export function toLocalInput(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return `${toDateString(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** An <input type="datetime-local"> value → ISO string in UTC. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString()
}

/** Up to one decimal, without trailing ".0". */
export function formatNumber(value: number, decimals = 1): string {
  return Number(value.toFixed(decimals)).toLocaleString(undefined, { maximumFractionDigits: decimals })
}

/** Cardio times: "12 min" or "12:30 min". */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m} min` : `${m}:${String(s).padStart(2, '0')} min`
}

/** A stopwatch reading: "0:45:07", "1:02:00". */
export function formatClock(totalSeconds: number): string {
  const t = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** "1 h 5 min", "45 min", "40 s". */
export function formatLength(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} s`
  const minutes = Math.round(totalSeconds / 60)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** Splits seconds into hours, minutes and seconds. */
export function splitClock(totalSeconds: number): { h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(totalSeconds))
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }
}

/** Parses a typed number, accepting a comma as the decimal point. Blank or invalid gives null. */
export function parseNumber(value: string): number | null {
  const text = value.trim().replace(',', '.')
  if (text === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

/** Noon on a calendar date, as ISO: safely inside that day in any time zone near the member's. */
export function noonOf(date: string): string {
  return new Date(`${date}T12:00:00`).toISOString()
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}
