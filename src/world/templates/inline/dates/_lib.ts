import parseDate from '../../../parsers/date.ts'

// not Date.UTC(), which reads the year 53 as 1953
const toDate = (obj) => {
  const d = new Date(0)
  d.setUTCFullYear(obj.year || 0, (obj.month || 1) - 1, obj.date || 1)
  return d
}

// calendar-accurate difference between two y/m/d objects
const delta = function (from, to) {
  let a = toDate(from)
  let b = toDate(to)
  if (a > b) {
    ;[a, b] = [b, a]
  }
  let years = b.getUTCFullYear() - a.getUTCFullYear()
  let months = b.getUTCMonth() - a.getUTCMonth()
  let days = b.getUTCDate() - a.getUTCDate()
  // borrow from the previous month(s) until days is positive
  let borrow = 0
  while (days < 0) {
    months -= 1
    borrow += 1
    days += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() - borrow + 1, 0)).getUTCDate()
  }
  if (months < 0) {
    years -= 1
    months += 12
  }
  const totalDays = Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))
  // days since the last whole year
  const anniversary = toDate({ year: a.getUTCFullYear() + years, month: a.getUTCMonth() + 1, date: a.getUTCDate() })
  const yearDays = Math.round((b.getTime() - anniversary.getTime()) / (1000 * 60 * 60 * 24))
  let obj: any = { totalDays, yearDays }
  if (years > 0) {
    obj.years = years
  }
  if (months > 0) {
    obj.months = months
  }
  if (days > 0) {
    obj.days = days
  }
  return obj
}

// the last day of a date with no month, or no day - 1950 → 1950-12-31
const lastDay = (obj) => {
  const month = obj.month || 12
  const date = obj.date || new Date(Date.UTC(obj.year, month, 0)).getUTCDate()
  return { year: obj.year, month, date }
}

// '50', or '49–50' when the birthday may not have been reached yet
const ageRange = (birth, death) => {
  const youngest = lastDay(birth)
  const min = toDate(youngest) > toDate(death) ? 0 : delta(youngest, death).years || 0
  const max = delta(birth, lastDay(death)).years || 0
  return min < max ? `${min}–${max}` : String(max)
}

//not all too fancy - used in {{timesince}}
// https://en.wikipedia.org/wiki/Template:Time_ago
// shows the largest whole unit, like '26 years ago' or '3 months from now'
const timeSince = function (str) {
  const parsed = parseDate(str || '')
  if (!parsed) {
    return ''
  }
  // compare whole days, in UTC
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  let from = toDate(parsed)
  let to = today
  let predicate = 'ago'
  if (from > to) {
    predicate = 'from now'
    ;[from, to] = [to, from]
  }
  const days = Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24))
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
  // the last month is not over yet
  if (to.getUTCDate() < from.getUTCDate()) {
    months -= 1
  }
  //figure out units
  let num = days
  let unit = 'day'
  if (months >= 12) {
    num = Math.floor(months / 12)
    unit = 'year'
  } else if (months > 0) {
    num = months
    unit = 'month'
  } else if (days >= 7) {
    num = Math.floor(days / 7)
    unit = 'week'
  }
  if (num !== 1) {
    unit += 's'
  }
  return `${num} ${unit} ${predicate}`
}

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export { days, timeSince, ageRange, delta }
