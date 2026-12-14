// turn the rendered text of an infobox field into cleaner, typed values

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

// first number in the text - '8,804,190 (2020)' → 8804190, '37 feet (11 m)' → 37
const numberReg = /-?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/
const toNumber = (text = '') => {
  const str = text.replace(/−/g, '-') // unicode minus
  const match = str.match(numberReg)
  if (!match) {
    return null
  }
  const num = Number(match[0].replace(/,/g, ''))
  return Number.isFinite(num) ? num : null
}

// 'November 4, 1995', '4 November 1995', 'November 1995', '1995-11-04', or just '1995'
const mdyReg = /\b([a-z]+)\.? ([0-9]{1,2})(?:st|nd|rd|th)?,? ([0-9]{4})\b/i
const dmyReg = /\b([0-9]{1,2}) ([a-z]+),? ([0-9]{4})\b/i
const myReg = /\b([a-z]+),? ([0-9]{4})\b/i
const isoReg = /\b([0-9]{4})-([0-9]{2})-([0-9]{2})\b/
const yearReg = /\b([0-9]{4})\b/
// 'Dec' and 'Sept' count too
const monthNum = (word = '') => {
  const index = months.findIndex((m) => m.startsWith(word.toLowerCase().slice(0, 3)))
  return index === -1 || word.length < 3 ? null : index + 1
}
const toDate = (text = '') => {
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

// one entry per line, or per ' · ' from {{hlist}}
const toList = (text = '') => {
  return text
    .split(/\n|\s·\s/)
    .map((str) => str.replace(/^\*+\s*/, '').trim())
    .filter((str) => str !== '')
}

export { toNumber, toDate, toList }
