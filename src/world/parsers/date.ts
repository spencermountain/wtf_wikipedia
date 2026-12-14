import type { DateParser } from '../../types/index.ts'

// the easiest, most common english dates. partial dates are allowed.
// ranges, eras, centuries and times are left to a plugin, via world.parsers.date
const months = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]

const mdyReg = /\b([a-z]+)\.? ([0-9]{1,2})(?:st|nd|rd|th)?,? ([0-9]{4})\b/i // November 4, 1995
const dmyReg = /\b([0-9]{1,2}) ([a-z]+),? ([0-9]{4})\b/i // 4 November 1995
const myReg = /\b([a-z]+),? ([0-9]{4})\b/i // November 1995
const isoReg = /\b([0-9]{4})-([0-9]{2})-([0-9]{2})(?![0-9])/ // 1995-11-04, 1995-11-04T12:00
const yearReg = /\b([0-9]{4})\b/ // 1995

// 'Dec' and 'Sept' count too
const monthNum = (word = '') => {
  if (word.length < 3) {
    return null
  }
  const index = months.findIndex((m) => m.startsWith(word.toLowerCase().slice(0, 3)))
  return index === -1 ? null : index + 1
}

const parseDate: DateParser = (text = '') => {
  let m = text.match(isoReg)
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]), date: Number(m[3]) }
  }
  m = text.match(mdyReg)
  if (m && monthNum(m[1])) {
    return { year: Number(m[3]), month: monthNum(m[1]), date: Number(m[2]) }
  }
  m = text.match(dmyReg)
  if (m && monthNum(m[2])) {
    return { year: Number(m[3]), month: monthNum(m[2]), date: Number(m[1]) }
  }
  m = text.match(myReg)
  if (m && monthNum(m[1])) {
    return { year: Number(m[2]), month: monthNum(m[1]) }
  }
  m = text.match(yearReg)
  if (m) {
    return { year: Number(m[1]) }
  }
  return null
}

export default parseDate
