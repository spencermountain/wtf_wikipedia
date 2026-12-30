import defaultParse from '../../../../parse/templates/parse/toJSON/text.ts'
import { delta } from './_lib.ts'
import { ymd, toText, fmt } from './_format.ts'
import parseDate from '../../../parsers/date.ts'

// The outer parser owns the envelope; keep date fields in the payload.
const template = (date) => {
  return { ...date, template: 'date' }
}

// one date, and the arguments after it - 'June 6, 1980' is one argument, 1980|6|6 is three
const takeDate = (list) => {
  const written = /^-?\d+$/.test(list[0]) ? null : parseDate(list[0])
  if (written) {
    return [written, list.slice(1)]
  }
  return [ymd(list.slice(0, 3)), list.slice(3)]
}

const getBoth = (tmpl, parse) => {
  const obj = parse(tmpl)
  let [from, rest] = takeDate(obj.list || [])
  let [to] = takeDate(rest)
  // {{age|year1=1980|month1=6|day1=6|year2=2000|month2=7|day2=8}}
  if (obj.year1 || obj.year) {
    from = ymd([obj.year1 || obj.year, obj.month1 || obj.month, obj.day1 || obj.day])
    to = ymd([obj.year2, obj.month2, obj.day2])
  }
  //assume now, if 'to' is empty
  if (!to.year) {
    const d = new Date()
    to = ymd([d.getFullYear(), d.getMonth() + 1, d.getDate()])
  }
  return { from, to }
}

const unit = (num, word) => (num === 1 ? `1 ${word}` : `${num} ${word}s`)

const parsers = {
  //generic {{date|year|month|date}} template
  date: (tmpl, parse = defaultParse) => {
    let payload = null
    let order = ['year', 'month', 'date', 'hour', 'minute', 'second', 'timezone']
    let obj = parse(tmpl, order)
    // {{birth date|year=1993|month=2|day=24}} - the named form says 'day', our data always says 'date'
    if (obj.day !== undefined) {
      obj.date = obj.day
      delete obj.day
    }
    let data = ymd([obj.year, obj.month, obj.date])
    obj.text = fmt(data, obj) //make the replacement string
    if (obj.timezone) {
      if (obj.timezone === 'Z') {
        obj.timezone = 'UTC'
      }
      obj.text += ` (${obj.timezone})`
    }
    if (obj.hour && obj.minute) {
      if (obj.second) {
        obj.text = `${obj.hour}:${obj.minute}:${obj.second}, ` + obj.text
      } else {
        obj.text = `${obj.hour}:${obj.minute}, ` + obj.text
      }
    }
    if (obj.text) {
      payload = template(obj)
    }
    return { data: payload, replacement: obj.text }
  },

  //support parsing of 'February 10, 1992'
  natural_date: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    let str = obj.text || ''
    // the shared date reader - partial dates like 'March 1995' are kept partial
    const date = parseDate(str) || {}
    const payload = template(date)
    return { data: payload, replacement: str.trim() }
  },

  //just grab the first value, and assume it's a year
  one_year: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['year'])
    let year = Number(obj.year)
    const payload = template({ year })
    return { data: payload, replacement: String(year) }
  },

  //assume 'y|m|d' | 'y|m|d' // {{BirthDeathAge|B|1976|6|6|1990|8|8}}
  two_dates: (tmpl, parse = defaultParse) => {
    let order = ['b', 'birth_year', 'birth_month', 'birth_date', 'death_year', 'death_month', 'death_date']
    let obj = parse(tmpl, order)
    //'b' means show birth-date, otherwise show death-date
    if (obj.b && obj.b.toLowerCase() === 'b') {
      let date = ymd([obj.birth_year, obj.birth_month, obj.birth_date])
      return { data: template(date), replacement: toText(date) }
    }
    let date = ymd([obj.death_year, obj.death_month, obj.death_date])
    return { data: template(date), replacement: toText(date) }
  },

  age: (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    return { data: null, replacement: diff.years || 0 }
  },

  'diff-y': (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    if (diff.years === 1) {
      return { data: null, replacement: diff.years + ' year' }
    }
    return { data: null, replacement: (diff.years || 0) + ' years' }
  },

  'diff-ym': (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    let arr = []
    if (diff.years === 1) {
      arr.push(diff.years + ' year')
    } else if (diff.years && diff.years !== 0) {
      arr.push(diff.years + ' years')
    }
    if (diff.months === 1) {
      arr.push('1 month')
    } else if (diff.months && diff.months !== 0) {
      arr.push(diff.months + ' months')
    }
    return { data: null, replacement: arr.join(', ') }
  },

  'diff-ymd': (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    let arr = []
    if (diff.years === 1) {
      arr.push(diff.years + ' year')
    } else if (diff.years && diff.years !== 0) {
      arr.push(diff.years + ' years')
    }
    if (diff.months === 1) {
      arr.push('1 month')
    } else if (diff.months && diff.months !== 0) {
      arr.push(diff.months + ' months')
    }
    if (diff.days === 1) {
      arr.push('1 day')
    } else if (diff.days && diff.days !== 0) {
      arr.push(diff.days + ' days')
    }
    return { data: null, replacement: arr.join(', ') }
  },

  'diff-yd': (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    let arr = []
    if (diff.years) {
      arr.push(unit(diff.years, 'year'))
    }
    if (diff.yearDays) {
      arr.push(unit(diff.yearDays, 'day'))
    }
    return { data: null, replacement: arr.join(', ') }
  },

  'diff-d': (tmpl, parse = defaultParse) => {
    let d = getBoth(tmpl, parse)
    let diff = delta(d.from, d.to)
    return { data: null, replacement: unit(diff.totalDays, 'day') }
  },
}
export default parsers
