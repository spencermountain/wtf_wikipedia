import parseDate from '../../parsers/date.ts'

// dates and formats of {{#time}} - https://www.mediawiki.org/wiki/Help:Extension:ParserFunctions##time

const dayMs = 1000 * 60 * 60 * 24
const pad = (n: number) => String(n).padStart(2, '0')
const monthName = (d: Date) => d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
const dayName = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
const hour12 = (d: Date) => d.getUTCHours() % 12 || 12
const yearDay = (d: Date) => Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / dayMs)
const monthDays = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()

// an iso week belongs to the year of its thursday
const thursday = (d: Date) => new Date(d.getTime() + (4 - (d.getUTCDay() || 7)) * dayMs)
const isoWeek = (d: Date) => Math.floor(yearDay(thursday(d)) / 7) + 1

// one letter each - https://www.php.net/manual/en/datetime.format.php
const codes: Record<string, (d: Date) => string | number> = {
  Y: (d) => d.getUTCFullYear(),
  y: (d) => pad(d.getUTCFullYear() % 100),
  o: (d) => thursday(d).getUTCFullYear(),
  L: (d) => (yearDay(new Date(Date.UTC(d.getUTCFullYear(), 11, 31))) === 365 ? 1 : 0),
  F: monthName,
  M: (d) => monthName(d).slice(0, 3),
  m: (d) => pad(d.getUTCMonth() + 1),
  n: (d) => d.getUTCMonth() + 1,
  t: monthDays,
  W: (d) => pad(isoWeek(d)),
  z: yearDay,
  d: (d) => pad(d.getUTCDate()),
  j: (d) => d.getUTCDate(),
  l: dayName,
  D: (d) => dayName(d).slice(0, 3),
  N: (d) => d.getUTCDay() || 7,
  w: (d) => d.getUTCDay(),
  a: (d) => (d.getUTCHours() < 12 ? 'am' : 'pm'),
  A: (d) => (d.getUTCHours() < 12 ? 'AM' : 'PM'),
  g: hour12,
  h: (d) => pad(hour12(d)),
  G: (d) => d.getUTCHours(),
  H: (d) => pad(d.getUTCHours()),
  i: (d) => pad(d.getUTCMinutes()),
  s: (d) => pad(d.getUTCSeconds()),
  U: (d) => Math.floor(d.getTime() / 1000),
}

// '14:05', '2:05:09 pm' → [14, 5, 9]
const readClock = (text: string) => {
  const m = text.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?(?: ?([ap])m\b)?/i)
  if (!m) {
    return [0, 0, 0]
  }
  let hour = Number(m[1])
  if (m[4]) {
    hour = (hour % 12) + (m[4].toLowerCase() === 'p' ? 12 : 0)
  }
  return [hour, Number(m[2]), Number(m[3] || 0)]
}

// '3 February 2009', '2009-2-3 14:05', '20090203' - null when we can't read it. No date is now.
const readTime = (text = '') => {
  const now = new Date()
  if (!text || /^(?:now|today)$/i.test(text)) {
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()))
  }
  const m = text.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?!\d)/) || text.match(/^(\d{4})(\d{2})(\d{2})$/)
  const found = m ? { year: Number(m[1]), month: Number(m[2]), date: Number(m[3] || 1) } : parseDate(text)
  if (!found?.year || found.month > 12) {
    return null
  }
  const { year, month, date } = found
  const [hour, minute, second] = readClock(text)
  // only a year means this day, in that year
  if (!month) {
    return new Date(Date.UTC(year, now.getMonth(), now.getDate(), hour, minute, second))
  }
  return new Date(Date.UTC(year, month - 1, date || 1, hour, minute, second))
}

// 'j F Y' → '3 February 2009' - null when it uses a code we don't know
const formatTime = (format: string, time: Date): string | null => {
  let isKnown = true
  // these are short for longer formats
  const full = format.replace(/^c$/, 'Y-m-d\\TH:i:s+00:00').replace(/^r$/, 'D, d M Y H:i:s +0000')
  // \Y and "Year" are plain text, and mediawiki's own codes start with an x
  const text = full.replace(/\\(.)|"([^"]*)"|x[a-z]|[a-z]/gi, (str, escaped, quoted) => {
    if (escaped !== undefined || quoted !== undefined) {
      return escaped ?? quoted
    }
    // plain digits
    if (str === 'xn' || str === 'xN') {
      return ''
    }
    if (str.length === 2) {
      isKnown = false
    }
    return Object.hasOwn(codes, str) ? String(codes[str](time)) : str
  })
  return isKnown ? text : null
}

export { readTime, formatTime }
