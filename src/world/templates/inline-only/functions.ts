import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'
import parseArguments from '../../../parse/templates/parse/toJSON/index.ts'
import roundNumber from './_lib.ts'
import { superscript } from './_subsup.ts'
import { splitItems, titlecase, percentage, toOrdinal, shipLink } from '../_lib.ts'
import { units, links, symbols as unitSymbols, names as unitNames } from './data/units.ts'
import usStates from './data/us-states.ts'

// 'CA' and 'California' → { abbr: 'CA', name: 'California' }
const usState = (str = '') => {
  if (Object.hasOwn(usStates, str)) {
    return { abbr: str, name: usStates[str] }
  }
  return { abbr: Object.keys(usStates).find((key) => usStates[key] === str) || str, name: str }
}

// 2001, 2002 → '02'  (1999, 2000 → '2000')
// far more than any real page asks for
const maxPadding = 1000

const shortYear = (year, after) => {
  if (Math.floor(year / 100) === Math.floor(after / 100)) {
    return String(after).slice(-2)
  }
  return String(after)
}

// 'e6acre' is a million acres - https://en.wikipedia.org/wiki/Help:Convert#Engineering_notation
const powerNames = { 3: 'thousand', 6: 'million', 9: 'billion', 12: 'trillion' }
const splitPower = (str = '') => {
  const [, power = '', unit = str] = str.match(/^e(3|6|9|12)([a-z].*)$/i) || []
  return { power, unit }
}
const unitSymbol = (str = '') => {
  const { power, unit } = splitPower(str)
  const symbol = unitSymbols[unit] || unit
  if (power) {
    return `×10${superscript(power)} ${unit === 'acre' ? 'acres' : symbol}`
  }
  return symbol
}
// '1/2' and '2+1/2' - {{convert}} shows '1/2' for '1//2' too
const fractionReg = /^([-−]?)(?:([\d,]+)\+)?(\d+)\/{1,2}(\d+)$/
// '2+1/2' → 2.5
const readNumber = (value: string) => {
  const m = value.match(fractionReg)
  if (!m) {
    return Number(value.replace(/,/g, ''))
  }
  const [, sign, int = '0', top, bottom] = m
  const n = Number(int.replace(/,/g, '')) + Number(top) / Number(bottom)
  return sign ? -n : n
}
// '37 feet', '1 foot', 'kilometers' with sp=us - temperatures are always symbols
const unitName = (str = '', value = '', opts: any = {}) => {
  const { power, unit } = splitPower(str)
  if (power) {
    // '3 million acres', '3-million-acre'
    return powerNames[power] + (opts.adj === 'on' ? '-' : ' ') + unitName(unit, power, opts)
  }
  let names = unitNames[unit] || unitNames[unit.toLowerCase()]
  if (!names) {
    return unitSymbol(unit)
  }
  const us = opts.sp === 'us' && names.length === 4
  // '1 mile' and '1/2 mile', but '0.5 miles'
  const isSingular = fractionReg.test(value) ? Math.abs(readNumber(value)) <= 1 : Number(String(value).replace(/,/g, '')) === 1
  const plural = opts.adj !== 'on' && !isSingular
  let i = plural ? 1 : 0
  if (us) {
    i += 2
  }
  return names[i]
}
// which side gets the spelled-out name: wikipedia abbreviates the output by default
const spellInput = (opts: any = {}) => opts.abbr !== 'on' && opts.abbr !== 'in' && opts.abbr !== 'values'
const spellOutput = (opts: any = {}) => opts.abbr === 'off' || opts.abbr === 'in'

// '4049' → '4,049', keeping any decimals
const withCommas = (str: string) => {
  let [int, dec] = str.split('.')
  if (/^-?\d{4,}$/.test(int)) {
    int = Number(int).toLocaleString('en-US')
  }
  return dec !== undefined ? `${int}.${dec}` : int
}
// as written, with every digit - '1234.50' → '1,234.50', but '1e5' → '100,000'
const groupDigits = (str: string) => {
  if (/\de/i.test(str) && Number.isFinite(Number(str))) {
    str = String(Number(str))
  }
  return withCommas(str)
}
// Module:Convert's default rounding: keep the input's precision (decimal places, or negative for trailing
// zeros), shifted by the conversion ratio, and always at least two significant figures
const moreExact: Record<string, number> = { ft: 0.3048, lb: 0.45359237 }
const defaultPlaces = (value: string, n: number, out: number, to: string, kelvin?: number) => {
  const [int = '', dec = ''] = value.replace(/[^0-9.]/g, '').split('.')
  let prec = dec.length
  if (!dec) {
    while (prec > -int.length && int[int.length + prec - 1] === '0') {
      prec -= 1
    }
  }
  const fraction = value.match(fractionReg)
  if (fraction) {
    prec = Math.max(Math.log10(Number(fraction[4])), 1)
  }
  // tolerance for float noise and our six-digit unit factors
  const fudge = 1e-6
  if (kelvin !== undefined) {
    // temperatures keep three significant figures of the kelvin value
    return Math.max(prec, kelvin < 1e-8 ? 2 : 2 - Math.floor(Math.log10(kelvin) + fudge))
  }
  out = Math.abs(out)
  if (n === 0 || out === 0) {
    return 0
  }
  let adjust = Math.log10(Math.abs(n) / out) + Math.log10(2)
  // integers converted to feet or pounds keep their full precision - 12345 m → 40,502 ft, 75 kg → 165 lb
  if (moreExact[to] && Number.isInteger(n)) {
    adjust = -Math.log10((out / Math.abs(n)) * moreExact[to])
  }
  const minprec = 1 - Math.floor(Math.log10(out) + fudge)
  return Math.max(Math.floor(prec + adjust + fudge), minprec)
}
// 735.48 → '735', 1.7983 → '1.80', 135764 → '135,760'
const roundTo = (out: number, places: number) => {
  if (places > 0) {
    return withCommas(out.toFixed(places))
  }
  const unit = Math.pow(10, -places)
  return withCommas(String(Math.round(out / unit) * unit))
}
const fmtNumber = (n: number, sig: number) => {
  if (!Number.isFinite(n)) {
    return ''
  }
  let str = n.toPrecision(sig)
  if (/e/.test(str)) {
    return Number(str).toLocaleString('en-US')
  }
  // '220.' → '220', but keep '0.80'
  str = str.replace(/\.$/, '')
  return withCommas(str)
}
// 'miles' → 'mi', so {{cvt|80|miles}} converts like {{cvt|80|mi}}
const unitCode = (str = '') => {
  if (!str || units[str] || units[str.toLowerCase()]) {
    return str
  }
  const lower = str.toLowerCase()
  return Object.keys(unitNames).find((code) => unitNames[code].includes(lower)) || str
}
// each table has one factor per unit, so most pairs need a few steps: kn → km/h → mph
const findFactor = (from: string, to: string) => {
  const factors = { [from]: 1 }
  const add = (unit: string, factor: number) => {
    factors[unit] ??= factor
  }
  // units found on the way are visited too
  const queue = [from]
  for (const unit of queue) {
    for (const table of [units, links]) {
      if (Object.hasOwn(table, unit)) {
        add(table[unit].to, factors[unit] * table[unit].factor)
      }
      Object.keys(table).forEach((key) => {
        if (table[key].to === unit) {
          add(key, factors[unit] / table[key].factor)
        }
      })
    }
    if (Object.hasOwn(factors, to)) {
      return factors[to]
    }
    queue.push(...Object.keys(factors).filter((key) => !queue.includes(key)))
  }
  return null
}
// {{convert|37|ft|m}} → 11 m, or null when we don't know the units
const convertUnits = (value: string, from: string, to?: string, opts: any = {}) => {
  // {{convert|3.5|e6acre|e3km2}} converts acre to km2, and then a million to thousands
  const powers = [splitPower(from), splitPower(to)]
  const scale = Math.pow(10, Number(powers[0].power) - Number(powers[1].power))
  const shown = to
  from = unitCode(powers[0].unit)
  to = unitCode(powers[1].unit)
  // acres have no abbreviation
  const outUnit = (unit: string, out: string) =>
    spellOutput(opts) || unit === 'acre' ? unitName(unit, out, opts) : unitSymbol(unit)
  let n = readNumber(value)
  if (!Number.isFinite(n)) {
    return null
  }
  // {{convert|630|km2|sqmi|0}} - decimal places, or sigfig=, else the default rounding
  let format = (out: number, kelvin?: number) => roundTo(out, defaultPlaces(value, n, out, to, kelvin))
  if (opts.sigfig) {
    format = (out: number) => fmtNumber(out, Number(opts.sigfig))
  }
  if (opts.precision !== undefined && /^-?\d+$/.test(opts.precision)) {
    format = (out: number) => roundTo(out, Number(opts.precision))
  }
  // temperature - {{convert|32|degF|degC}} and {{convert|32|°F|°C}} are the same as F and C
  const tempNames = { degC: 'C', degF: 'F', degK: 'K', '°C': 'C', '°F': 'F' }
  from = tempNames[from] || from
  to = tempNames[to] || to
  const temps = { C: ['F', (x) => (x * 9) / 5 + 32], F: ['C', (x) => ((x - 32) * 5) / 9], K: ['C', (x) => x - 273.15] }
  if (Object.hasOwn(temps, from)) {
    let [def, fn] = temps[from]
    to ||= def
    if (to === 'C' && from === 'C') {
      return null
    }
    let out = fn(n)
    if (from === 'C' && to === 'K') {
      out = n + 273.15
    } else if (to !== def) {
      return null
    }
    const kelvin = { C: n + 273.15, F: ((n - 32) * 5) / 9 + 273.15, K: n }[from]
    return `${format(out, kelvin)} ${unitSymbol(to)}`
  }
  const unitKey = (str: string) => (unitNames[str] ? str : str.toLowerCase())
  let unit = units[unitKey(from)]
  if (!unit) {
    return null
  }
  to ||= unit.to
  const factor = to === unit.to ? unit.factor : findFactor(unitKey(from), unitKey(to))
  if (!factor) {
    return null
  }
  const out = format(n * factor * scale)
  return `${out} ${outUnit(powers[1].power ? shown : to, out)}`
}

// the unit {{convert}} uses when none is given - ft → m, C → F
const defaultUnit = (from = '') => {
  const code = unitCode(splitPower(from).unit)
  if (/^(deg|°)?C$/.test(code)) {
    return 'F'
  }
  if (/^(deg|°)?[FK]$/.test(code)) {
    return 'C'
  }
  return (units[code] || units[code.toLowerCase()])?.to || ''
}
// '3.5 ×10⁶ acres' → '3.5×10⁶ acres'
const joinPower = (str: string) => str.replace(/ (×10[³⁶⁹¹])/g, '$1')
// what goes between both sides of {{convert}} - https://en.wikipedia.org/wiki/Template:Convert#Display_options
const joinSides = (left: string, right: string, disp = '') => {
  if (disp === 'or') {
    return `${left} or ${right}`
  }
  if (disp === 'comma') {
    return `${left}, ${right}`
  }
  if (disp === 'semicolon') {
    return `${left}; ${right}`
  }
  if (disp === 'sqbr') {
    return `${left} [${right}]`
  }
  return `${left} (${right})`
}

// between the values of {{convert}} - https://en.wikipedia.org/wiki/Template:Convert#Ranges_of_values
const rangeWords = new Set(['-', '–', 'to', 'and', 'or', 'by', 'x', 'xx', '×'])

// {{sum}}, {{min}} and {{max}} skip blanks and text
const onlyNumbers = (list: string[] = []) =>
  list
    .filter((str) => str.trim() !== '')
    .map(Number)
    .filter((n) => !isNaN(n))

// '5' → '±5', but '+5−3' when the lower one is different
const plusMinus = (upper = '', lower = '') => {
  const [up, low] = [upper, lower].map((str) => str.replace(/^[-+−±]/, ''))
  return low ? `+${up}−${low}` : `±${up}`
}

export default {
  // https://en.wikipedia.org/wiki/Template:± - {{±|5}} → ±5, {{±|5|3}} → +5−3
  '±': (tmpl, parse = defaultParse) => {
    const obj = parse(tmpl, ['upper', 'lower'])
    return { data: null, replacement: plusMinus(obj.upper, obj.lower) }
  },

  transliteration: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['1', '2', '3'])
    // With a scheme in parameter 2, the text moves to parameter 3.
    return { data: null, replacement: obj['3'] ?? obj['2'] ?? '' }
  },

  //https://en.wikipedia.org/wiki/Template:Ra
  // {{RA|5|35|17.3}} → 5h 35m 17.3s
  ra: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['hours', 'minutes', 'seconds'])
    let str = `${obj.hours || 0}h`
    if (obj.minutes !== undefined) {
      str += ` ${obj.minutes}m`
    }
    if (obj.seconds !== undefined) {
      str += ` ${obj.seconds}s`
    }
    return { data: null, replacement: str }
  },

  //https://en.wikipedia.org/wiki/Template:Deg2HMS
  // {{Deg2HMS|83.82}} → 05h 35m 16.8s
  deg2hms: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['degrees', 'sup'])
    let deg = Number(obj.degrees)
    if (!Number.isFinite(deg)) {
      return { data: null, replacement: (obj.degrees || '') + '°' }
    }
    // 360° = 24h, counted in tenths of a second so that 60.0s carries into the minutes
    let tenths = Math.round((((deg % 360) + 360) % 360) * 2400) % 864000
    let h = Math.floor(tenths / 36000)
    let m = Math.floor((tenths % 36000) / 600)
    let sec = (tenths % 600) / 10
    let str = `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${sec.toFixed(1).padStart(4, '0')}s`
    return { data: null, replacement: str }
  },

  //https://en.wikipedia.org/wiki/Template:HMS2deg
  // {{HMS2deg|5|35|17.3}} → 83.822083
  hms2deg: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['hours', 'minutes', 'seconds', 'precision'])
    let h = Number(obj.hours) || 0
    let m = Number(obj.minutes) || 0
    let sec = Number(obj.seconds) || 0
    let deg = (h + m / 60 + sec / 3600) * 15
    let precision = Number(obj.precision)
    if (!Number.isFinite(precision)) {
      precision = 6
    }
    return { data: null, replacement: String(Number(deg.toFixed(precision))) }
  },

  //https://en.wikipedia.org/wiki/Template:Decdeg
  // {{Decdeg|52|31|7|N}} → 52.518611
  decdeg: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['deg', 'min', 'sec', 'hem', 'rnd'])
    let deg = Number(obj.deg ?? obj.degrees)
    if (!Number.isFinite(deg)) {
      return { data: null, replacement: (obj.deg || obj.degrees || '') + '°' }
    }
    let sign = deg < 0 ? -1 : 1
    let num = Math.abs(deg) + (Number(obj.min) || 0) / 60 + (Number(obj.sec) || 0) / 3600
    num *= sign
    if (/^[sw]$/i.test(obj.hem || '')) {
      num *= -1
    }
    let rnd = Number(obj.rnd)
    if (!Number.isFinite(rnd)) {
      rnd = 6
    }
    return { data: null, replacement: String(Number(num.toFixed(rnd))) }
  },
  //https://en.wikipedia.org/wiki/Template:Sortname
  sortname: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['first', 'last', 'target', 'sort'])
    let name = `${obj.first || ''} ${obj.last || ''}`
    name = name.trim()
    if (obj.nolink) {
      return { data: null, replacement: obj.target || name }
    }
    if (obj.dab) {
      name += ` (${obj.dab})`
      if (obj.target) {
        obj.target += ` (${obj.dab})`
      }
    }
    if (obj.target) {
      return { data: null, replacement: `[[${obj.target}|${name}]]` }
    }
    return { data: null, replacement: `[[${name}]]` }
  },

  // https://en.wikipedia.org/wiki/Template:First_word
  'first word': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    let str = obj.text || ''
    if (obj.sep) {
      return { data: null, replacement: str.split(obj.sep)[0] }
    }
    return { data: null, replacement: str.split(' ')[0] }
  },

  trunc: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['str', 'len'])
    return { data: null, replacement: (obj.str || '').substr(0, obj.len) }
  },

  'str mid': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['str', 'start', 'end']) || {}
    let start = parseInt(obj.start, 10) - 1
    let end = parseInt(obj.end, 10)
    return { data: null, replacement: (obj.str || '').substr(start, end) }
  },

  // https://en.wikipedia.org/wiki/Template:Reign
  // {{reign|1901|1910}} → r. 1901–1910
  reign: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['start', 'end'])
    let start = obj.start || ''
    let end = obj.end || ''
    // MOS: a spaced en dash when either side has a space
    let dash = / /.test(start) || / /.test(end) ? ' – ' : '–'
    return { data: null, replacement: `r. ${start}${dash}${end}`.trim() }
  },

  // https://en.wikipedia.org/wiki/Template:Circa
  // {{circa|1901}} → c. 1901, {{circa|1901|1910}} → c. 1901 – c. 1910
  circa: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['start', 'end'])
    if (!obj.start && obj.start !== 0) {
      return { data: null, replacement: 'c. ' }
    }
    let str = `c. ${obj.start}`
    if (obj.end) {
      str += ` – c. ${obj.end}`
    }
    return { data: null, replacement: str }
  },

  // https://en.wikipedia.org/wiki/Template:Duration
  // {{duration|1|2|3}} → 1:02:03, {{duration|m=4|s=5}} → 4:05, {{duration|3:45}} → 3:45
  duration: (tmpl, parse = defaultParse) => {
    const obj = parse(tmpl, ['h', 'm', 's'])
    const isText = obj.duration || (obj.h && !Number.isFinite(Number(obj.h)))
    if (isText) {
      return { data: null, replacement: obj.duration || obj.h }
    }
    // the hours are left out when they're blank, but not when they're zero
    const parts = [obj.m, obj.s]
    if (obj.h) {
      parts.unshift(obj.h)
    }
    const nums = parts.map((str) => Number(str || 0))
    if (!nums.every(Number.isFinite) || nums.every((n) => n === 0)) {
      return { data: null, replacement: '' }
    }
    const padded = nums.map((n, i) => (i > 0 && n < 10 ? `0${n}` : String(n)))
    return { data: null, replacement: padded.join(':') }
  },

  // https://en.wikipedia.org/wiki/Template:Key_press
  // {{key press|Ctrl|C}} → Ctrl+C
  'key press': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    let arr = (obj.list || []).filter((s) => s)
    return { data: null, replacement: arr.join(obj.chain || '+') }
  },

  // https://en.wikipedia.org/wiki/Template:Rnd
  // {{rnd|3.14159|2}} → 3.14
  rnd: (tmpl, parse = defaultParse) => {
    const data = parse(tmpl, ['val', 'decimals'])
    if (data.decimals === undefined) {
      return { data: null, replacement: data.val || '' }
    }
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.round) || data.val || '' }
  },

  // https://en.wikipedia.org/wiki/Template:Abs
  // {{abs|x}} → |x|
  abs: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    // a leading '|' would read as table syntax, so use its entity
    return { data: null, replacement: `&#124;${data.text || ''}&#124;` }
  },

  // https://en.wikipedia.org/wiki/Template:Decade_link
  // [[{{decade link|1960}}]] → [[1960s]], but [[{{decade link|1900}}]] → [[1900s (decade)|1900s]]
  'decade link': (tmpl, parse = defaultParse) => {
    let { year } = parse(tmpl, ['year'])
    return { data: null, replacement: Number(year) % 100 === 0 ? `${year}s (decade)|${year}s` : `${year}s` }
  },

  // https://en.wikipedia.org/wiki/Template:Decade
  decade: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['year'])
    let year = Number(obj.year)
    year = Math.floor(year / 10) * 10 // round to decade
    return { data: null, replacement: `${year}s` }
  },

  // https://en.wikipedia.org/wiki/Template:Century
  century: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['year'])
    let year = parseInt(obj.year, 10)
    let century = Math.floor((year - 1) / 100) + 1 - (year < 1 ? 1 : 0)
    return { data: null, replacement: `${century}` }
  },

  //https://en.wikipedia.org/wiki/Template:Radic
  radic: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['after', 'before'])
    return { data: null, replacement: `${obj.before || ''}√${obj.after || ''}` }
  },

  'medical cases chart/row': (tmpl) => {
    // Deprecated template; we keep it.
    return { data: null, replacement: tmpl }
  },

  //https://en.wikipedia.org/wiki/Template:OldStyleDate - {{OldStyleDate|2 February|1905|20 January}} → 2 February [O.S. 20 January] 1905
  oldstyledate: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['date', 'year', 'old'])
    let old = obj.old ? ` [O.S. ${obj.old}]` : ''
    return { data: null, replacement: `${obj.date}${old}${obj.year ? ' ' + obj.year : ''}` }
  },
  // the year comes before the bracket, or there is none
  oldstyledatedy: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['date', 'year', 'old'])
    return { data: null, replacement: `${obj.date} ${obj.year} [O.S. ${obj.old}]` }
  },
  oldstyledateny: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['date', 'old'])
    return { data: null, replacement: `${obj.date} [O.S. ${obj.old}]` }
  },

  //formatting things - https://en.wikipedia.org/wiki/Template:Nobold
  braces: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    let attrs = ''
    if (obj.list) {
      attrs = '|' + obj.list.join('|')
    }
    return { data: null, replacement: '{{' + (obj.text || '') + attrs + '}}' }
  },

  pagelist: (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    return { data: null, replacement: arr.join(', ') }
  },

  // not perfect - https://en.m.wikipedia.org/wiki/Template:Interlinear
  interlinear: (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    return { data: null, replacement: arr.join('\n\n') }
  },

  //actually rendering these links removes the text.
  //https://en.wikipedia.org/wiki/Template:Catlist
  catlist: (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    return { data: null, replacement: arr.join(', ') }
  },

  //https://en.wikipedia.org/wiki/Template:Br_separated_entries
  'br separated entries': (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    return { data: null, replacement: arr.join('\n\n') }
  },

  'comma separated entries': (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    return { data: null, replacement: arr.join(', ') }
  },

  //https://en.wikipedia.org/wiki/Template:Bare_anchored_list
  'anchored list': (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    arr = arr.map((str, i) => `${i + 1}. ${str}`)
    return { data: null, replacement: arr.join('\n\n') }
  },

  'bulleted list': (tmpl, parse = defaultParse) => {
    let arr = splitItems(parse(tmpl).list).map((str) => '• ' + str)
    return { data: null, replacement: arr.join('\n\n') }
  },

  // {{portal-inline|Science fiction}} → Science fiction portal
  'portal-inline': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['portal'])
    return { data: null, replacement: obj.portal ? `${obj.portal} portal` : '' }
  },

  // {{EC number|2.6.1.12}} → EC 2.6.1.12
  'ec number': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['id'])
    return { data: null, replacement: obj.id ? `EC ${obj.id}` : '' }
  },

  // https://en.wikipedia.org/wiki/Template:Lookfrom
  lookfrom: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['prefix'])
    return { data: null, replacement: obj.prefix ? `All pages with titles beginning with ${obj.prefix}` : '' }
  },

  // an archive link to a deprecated host - only the title is still shown
  'deprecated archive': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    return { data: null, replacement: obj.title || '' }
  },

  //https://en.wikipedia.org/wiki/Template:Term
  term: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['term'])
    return { data: null, replacement: `${obj.term}:` }
  },

  linum: (tmpl, parse = defaultParse) => {
    let { num, text } = parse(tmpl, ['num', 'text'])
    return { data: null, replacement: `${num}. ${text}` }
  },

  'block indent': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    let text = obj['1'] || obj.text || (obj.list || [])[0] || ''
    if (text) {
      return { data: null, replacement: '\n' + text + '\n' }
    }
    return { data: null, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Lbs
  lbs: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: `[[${obj.text} Lifeboat Station|${obj.text}]]` }
  },

  //Foo-class
  lbc: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: `[[${obj.text}-class lifeboat|${obj.text}-class]]` }
  },

  lbb: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: `[[${obj.text}-class lifeboat|${obj.text}]]` }
  },

  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  '#dateformat': (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['date', 'format'])
    return { data: null, replacement: obj.date }
  },

  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  lc: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: (obj.text || '').toLowerCase() }
  },

  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  uc: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: (obj.text || '').toUpperCase() }
  },

  lcfirst: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let text = parse(tmpl, ['text']).text
    if (!text) {
      return { data: null, replacement: '' }
    }
    return { data: null, replacement: text[0].toLowerCase() + text.substr(1) }
  },

  ucfirst: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let text = parse(tmpl, ['text']).text
    if (!text) {
      return { data: null, replacement: '' }
    }
    return { data: null, replacement: text[0].toUpperCase() + text.substr(1) }
  },

  padleft: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['text', 'num', 'str'])
    let text = obj.text || ''
    return { data: null, replacement: text.padStart(Math.min(Number(obj.num) || 0, maxPadding), obj.str || '0') }
  },

  padright: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['text', 'num', 'str'])
    let text = obj.text || ''
    return { data: null, replacement: text.padEnd(Math.min(Number(obj.num) || 0, maxPadding), obj.str || '0') }
  },

  //https://en.wikipedia.org/wiki/Template:Abbrlink
  abbrlink: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['abbr', 'page'])
    if (obj.page) {
      return { data: null, replacement: `[[${obj.page}|${obj.abbr}]]` }
    }
    return { data: null, replacement: `[[${obj.abbr}]]` }
  },

  // https://en.wikipedia.org/wiki/Template:Own
  own: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['author'])
    let str = 'Own work'
    if (obj.author) {
      str += ' by ' + obj.author
    }
    return { data: null, replacement: str }
  },

  //https://www.mediawiki.org/wiki/Help:Magic_words#Formatting
  formatnum: (tmpl, parse = defaultParse) => {
    tmpl = tmpl.replace(/:/, '|')
    let obj = parse(tmpl, ['number', 'flag'])
    let str = obj.number || ''
    str = str.replace(/,/g, '')
    // {{formatnum:1,234|R}} → 1234
    if (obj.flag === 'R' || obj.flag === 'NOSEP') {
      return { data: null, replacement: str }
    }
    return { data: null, replacement: groupDigits(str) }
  },

  //https://en.wikipedia.org/wiki/Template:Frac
  fraction: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['a', 'b', 'c'])
    if (obj.c) {
      return { data: null, replacement: `${obj.a} ${obj.b}/${obj.c}` }
    }
    if (obj.b) {
      return { data: null, replacement: `${obj.a}/${obj.b}` }
    }
    return { data: null, replacement: `1/${obj.a}` }
  },

  //https://en.wikipedia.org/wiki/Template:Convert#Ranges_of_values
  // {{convert|37|ft|m}} → 37 feet (11 m) - the input unit is spelled out, the output abbreviated
  convert: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['num', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'])
    // {{cvt}} is {{convert}} with abbr=on
    if (obj.template === 'cvt' && obj.abbr === undefined) {
      obj.abbr = 'on'
    }
    const fmtNum = (n = '') => {
      if (fractionReg.test(n)) {
        return n.replace('//', '/')
      }
      return /^-?\d+(\.\d+)?$/.test(n) && obj.comma !== 'off' ? withCommas(n) : n
    }
    const input = (unit = '', value = '') => (spellInput(obj) ? unitName(unit, value, obj) : unitSymbol(unit))
    // both sides as { text, num, unit, last }, where last is the number that decides the plural
    const show = (from, to) => {
      if (/^(output )?number( only)?$/.test(obj.disp)) {
        return to.num
      }
      const isFlip = obj.order === 'flip'
      const isOr = obj.disp === 'or'
      // the side that is not first is abbreviated, except in '5 miles or 8 kilometres'
      const spelled = (side) => `${side.num}${obj.adj === 'on' ? '-' : ' '}${input(side.unit, side.last)}`
      const short = (side) => `${side.num} ${spellOutput(obj) ? unitName(side.unit, side.last, obj) : unitSymbol(side.unit)}`
      const left = isFlip ? spelled(to) : from.text
      let right = isFlip ? short(from) : to.text
      if (isOr) {
        right = spelled(isFlip ? from : to)
      }
      if (obj.disp === 'out' || obj.disp === 'output only') {
        return isFlip ? left : right
      }
      return joinSides(left, right, obj.disp)
    }
    // {{convert|7|to|8|km}}, {{convert|5|x|6|x|7|m|ft}}
    const args = [obj.two, obj.three, obj.four, obj.five, obj.six, obj.seven, obj.eight, obj.nine]
    const values = [{ sep: '', num: obj.num }]
    while (rangeWords.has(args[0]) && args[2]) {
      const [sep, num] = args.splice(0, 2)
      values.push({ sep: sep === 'xx' ? ' × ' : ` ${sep} `, num })
    }
    if (values.length > 1) {
      const [from, to] = args
      const last = values.at(-1).num
      const num = values.map((o) => o.sep + fmtNum(o.num)).join('')
      const str = `${num} ${input(from, last)}`
      // {{cvt|68|and|70|cm|in}} → 68 and 70 cm (27 and 28 in)
      const converted = values.map((o) => (to ? convertUnits(o.num, from, to, { abbr: obj.abbr }) : null))
      if (converted.every((c) => c)) {
        const unit = converted.at(-1).replace(/^[^ ]+/, '')
        const out = values.map((o, k) => o.sep + converted[k].split(' ')[0]).join('')
        const side = { text: out + unit, num: out, unit: to, last: converted.at(-1).split(' ')[0] }
        return { data: null, replacement: joinPower(show({ text: str, num, unit: from, last }, side)) }
      }
      return { data: null, replacement: joinPower(str) }
    }
    if (obj.two === '-' || obj.two === 'to' || obj.two === 'and') {
      return { data: null, replacement: `${fmtNum(obj.num)} ${obj.two} ${input(obj.three, obj.num)}` }
    }
    // {{convert|5|ft|11|in|m}} - a second unit pair
    if (obj.three && /^[0-9.]+$/.test(obj.three) && obj.four && /^[a-z]+$/i.test(obj.four)) {
      return {
        data: null,
        replacement: `${fmtNum(obj.num)} ${input(obj.two, obj.num)} ${fmtNum(obj.three)} ${input(obj.four, obj.three)}`,
      }
    }
    let str = `${fmtNum(obj.num)} ${input(obj.two, obj.num)}`
    if (obj.adj === 'on') {
      str = `${fmtNum(obj.num)}-${input(obj.two, obj.num)}`
    }
    // {{convert|5120|km|0}} - a number in place of the output unit is the precision
    let to = obj.three
    let precision = obj.four
    if (/^-?\d+$/.test(obj.three || '') && !obj.four) {
      to = undefined
      precision = obj.three
    }
    let converted = convertUnits(obj.num || '', obj.two || '', to, {
      precision,
      sigfig: obj.sigfig,
      abbr: obj.abbr,
      sp: obj.sp,
    })
    if (converted) {
      const [out] = converted.split(' ')
      const side = { text: converted, num: out, unit: to || defaultUnit(obj.two), last: out }
      str = show({ text: str, num: fmtNum(obj.num), unit: obj.two, last: obj.num }, side)
    }
    return { data: null, replacement: joinPower(str) }
  },

  // https://en.wikipedia.org/wiki/Template:Tl - {{tl|foo}} → {{foo}}, {{tlx|foo|bar}} → {{foo|bar}}
  tl: (tmpl, parse = defaultParse) => {
    let arr = (parse(tmpl).list || []).filter((s) => s)
    return { data: null, replacement: arr.length ? `{{${arr.join('|')}}}` : '' }
  },
  // https://en.wikipedia.org/wiki/Template:Annotated_link - {{annotated link|Foo|Bar}} → [[Foo|Bar]]
  // (wikipedia appends the page's short description, which we don't have)
  'annotated link': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['page', 'text'])
    if (!obj.page) {
      return { data: null, replacement: '' }
    }
    return { data: null, replacement: `[[${obj.page}|${obj.text || obj.page}]]` }
  },
  // https://en.wikipedia.org/wiki/Template:Gloss - {{gloss|something learned}} → 'something learned'
  gloss: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text'])
    return { data: null, replacement: obj.text ? `'${obj.text}'` : '' }
  },
  // {{elc|ammonia|NH3}} → NH3 - the second argument is the text, if given
  elc: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['first', 'second'])
    return { data: null, replacement: obj.second || obj.first || '' }
  },
  // https://en.wikipedia.org/wiki/Template:Para - {{para|url|value}} → url=value
  // (wikipedia shows a leading pipe, but a line starting with '|' would parse as a list)
  para: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['name', 'value'])
    return { data: null, replacement: `${obj.name || ''}=${obj.value || ''}` }
  },
  // --- talk-page templates - https://en.wikipedia.org/wiki/Template:No_ping
  noping: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    let names = (obj.list || []).map((name, i) => obj[`label${i + 1}`] || obj.label || name)
    return { data: null, replacement: names.join(', ') }
  },
  // {{user|JayWalsh}} → JayWalsh (talk · contribs)
  user: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['name'])
    return { data: null, replacement: obj.name ? `${obj.name} (talk · contribs)` : '' }
  },
  // {{querylink|Special:Search|qs=search=Foo|Foo}} → Foo
  querylink: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['page', 'text'])
    return { data: null, replacement: obj.text || obj.page || '' }
  },

  //this one's a little different
  won: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    return { data: null, replacement: data.place || data.text || titlecase(data.template) }
  },

  //a convulated way to make a xml tag - https://en.wikipedia.org/wiki/Template:Tag
  tag: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['tag', 'open'])
    const ignore = {
      span: true,
      div: true,
      p: true,
    }
    //pair, empty, close, single
    if (!obj.open || obj.open === 'pair') {
      //just skip generating spans and things..
      if (ignore[obj.tag]) {
        return { data: null, replacement: obj.content || '' }
      }
      return { data: null, replacement: `<${obj.tag} ${obj.attribs || ''}>${obj.content || ''}</${obj.tag}>` }
    }
    return { data: null, replacement: '' }
  },

  //dumb inflector - https://en.wikipedia.org/wiki/Template:Plural
  plural: (tmpl, parse = defaultParse) => {
    // {{PLURAL:n|singular|plural}} is the parser-function form
    if (/^\{\{\s*plural\s*:/i.test(tmpl)) {
      tmpl = tmpl.replace(/plural\s*:/i, 'plural|')
      let obj = parse(tmpl, ['num', 'singular', 'plural'])
      let n = Number(String(obj.num || '').replace(/,/g, ''))
      if (Math.abs(n) === 1) {
        return { data: null, replacement: obj.singular || '' }
      }
      return { data: null, replacement: obj.plural ?? obj.singular ?? '' }
    }
    const { num = '', word = '', plural } = parse(tmpl, ['num', 'word', 'plural'])
    if (Math.abs(Number(num.replace(/,/g, ''))) === 1) {
      return { data: null, replacement: `${num} ${word}` }
    }
    // 'city' → 'cities', but 'day' → 'days'
    const guess = /[^aeiou]y$/.test(word) ? word.replace(/y$/, 'ies') : `${word}s`
    return { data: null, replacement: `${num} ${plural || guess}`.trim() }
  },

  //https://en.wikipedia.org/wiki/Template:DEC
  dec: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['degrees', 'minutes', 'seconds'])
    let str = (obj.degrees || 0) + '°'
    if (obj.minutes) {
      str += obj.minutes + `′`
    }
    if (obj.seconds) {
      str += obj.seconds + '″'
    }
    return { data: null, replacement: str }
  },

  //https://en.wikipedia.org/wiki/Template:Val
  val: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['number', 'uncertainty', 'lower'])
    let num = obj.number
    if (num && Number(num)) {
      num = groupDigits(num)
    }
    let str = num || ''
    // {{val|1.234|0.005}} → 1.234±0.005, {{val|1.234|(5)}} → 1.234(5)
    if (obj.uncertainty?.startsWith('(')) {
      str += obj.uncertainty
    } else if (obj.uncertainty) {
      str += plusMinus(obj.uncertainty, obj.lower)
      // the exponent is for both numbers - (1.5±0.2)×10³
      if (obj.e && !obj.lower) {
        str = `(${str})`
      }
    }
    // {{val|1.234|e=5}} → 1.234×10⁵
    if (obj.e) {
      str += `×10${superscript(obj.e)}`
    }
    //prefix/suffix
    if (obj.p) {
      str = obj.p + str
    }
    if (obj.s) {
      str += obj.s
    }
    //add units, too
    if (obj.u || obj.ul || obj.upl) {
      str = str + ' ' + unitSymbol(obj.u || obj.ul || obj.upl)
    }
    return { data: null, replacement: str }
  },

  //{{percentage | numerator | denominator | decimals to round to (zero or greater) }}
  percentage: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['numerator', 'denominator', 'decimals'])
    let num = Number(obj.numerator) / Number(obj.denominator)
    num *= 100
    if (isNaN(num)) {
      return { data: null, replacement: '' }
    }
    let dec = Number(obj.decimals) || 0
    return { data: null, replacement: `${num.toFixed(dec)}%` }
  },
  // this one is re-used by i18n
  small: (tmpl, _parse = defaultParse, opts) => {
    let obj = parseArguments(tmpl, [], opts)
    if (obj.list && obj.list[0]) {
      return { data: null, replacement: obj.list[0].wiki }
    }
    return { data: null, replacement: '' }
  },

  // {{Percent-done|done=N|total=N|digits=N}}
  'percent-done': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['done', 'total', 'digits'])
    let num = percentage({
      numerator: obj.done,
      denominator: obj.total,
      decimals: obj.digits,
    })
    if (num === null) {
      return { data: null, replacement: '' }
    }
    return { data: null, replacement: `${obj.done} (${num}%) done` }
  },

  loop: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['times', 'text'])
    let n = Math.min(Number(data.times) || 0, maxPadding)
    let out = ''
    for (let i = 0; i < n; i += 1) {
      out += data.text || ''
    }
    return { data: null, replacement: out }
  },
  'str len': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    return { data: null, replacement: String((data.text || '').trim().length) }
  },
  digits: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    return { data: null, replacement: (data.text || '').replace(/[^0-9]/g, '') }
  },
  resize: (tmpl, _parse = defaultParse, opts) => {
    const { n, text } = parseArguments(tmpl, ['n', 'text'], opts)
    return { data: null, replacement: text?.wiki || n?.wiki || '' }
  },
  'last word': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    let arr = (data.text || '').split(/ /g)
    return { data: null, replacement: arr.at(-1) || '' }
  },
  // https://en.wikipedia.org/wiki/Template:Replace - replaces every occurrence
  replace: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text', 'from', 'to'])
    if (!data.from) {
      return { data: null, replacement: data.text || '' }
    }
    // {{replace|foo_bar|_| }} - a whitespace replacement is trimmed away by the argument parser
    let to = data.to || (/\|\s+\}\}$/.test(tmpl) ? ' ' : '')
    return { data: null, replacement: (data.text || '').split(data.from).join(to) }
  },
  // https://en.wikipedia.org/wiki/Template:Str_rep - replaces only the first occurrence
  'str rep': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text', 'from', 'to'])
    if (!data.from) {
      return { data: null, replacement: data.text || '' }
    }
    return { data: null, replacement: (data.text || '').replace(data.from, () => data.to || '') }
  },
  // https://en.wikipedia.org/wiki/Template:Delink - [[a|b]] → b
  delink: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    let str = data.text || ''
    // keep the label of a piped link, or the page name of a bare one
    str = str.replace(/\[\[([^\][]*)\]\]/g, (_m, inner) => inner.split('|').pop())
    return { data: null, replacement: str }
  },
  'title case': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    let txt = data.text || ''
    return {
      data: null,
      replacement: txt
        .split(/ /)
        .map((w, i) => {
          if ((i > 0 && w === 'the') || w === 'of') {
            return w
          }
          return titlecase(w)
        })
        .join(' '),
    }
  },
  'no spam': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['account', 'domain'])
    return { data: null, replacement: `${data.account || ''}@${data.domain}` }
  },
  'baseball year': (tmpl, parse = defaultParse) => {
    let year = parse(tmpl, ['year']).year || ''
    return { data: null, replacement: `[[${year} in baseball|${year}]]` }
  },
  'mlb year': (tmpl, parse = defaultParse) => {
    let year = parse(tmpl, ['year']).year || ''
    return { data: null, replacement: `[[${year} Major League Baseball season|${year}]]` }
  },
  'nlds year': (tmpl, parse = defaultParse) => {
    let { year } = parse(tmpl, ['year'])
    return { data: null, replacement: `[[${year || ''} National League Division Series|${year}]]` }
  },
  'alds year': (tmpl, parse = defaultParse) => {
    let { year } = parse(tmpl, ['year'])
    return { data: null, replacement: `[[${year || ''} American League Division Series|${year}]]` }
  },
  'nfl year': (tmpl, parse = defaultParse) => {
    let { year, other } = parse(tmpl, ['year', 'other'])
    if (other && year) {
      return { data: null, replacement: `[[${year} NFL season|${year}]]–[[${other} NFL season|${other}]]` }
    }
    return { data: null, replacement: `[[${year || ''} NFL season|${year}]]` }
  },
  'nfl playoff year': (tmpl, parse = defaultParse) => {
    let { year } = parse(tmpl, ['year'])
    year = Number(year)
    let after = year + 1
    return { data: null, replacement: `[[${year}–${after} NFL playoffs|${year}]]` }
  },
  // {{nba year|2001}} → 2001–02
  'nba year': (tmpl, parse = defaultParse) => {
    let { year } = parse(tmpl, ['year'])
    year = Number(year)
    let after = year + 1
    return { data: null, replacement: `[[${year}–${after} NBA season|${year}–${shortYear(year, after)}]]` }
  },
  'mhl year': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['year'])
    let year = Number(data.year)
    let after = year + 1
    return { data: null, replacement: `[[${year}–${after} NHL season|${year}–${shortYear(year, after)}]]` }
  },
  // some math
  min: (tmpl, parse = defaultParse) => {
    const nums = onlyNumbers(parse(tmpl).list)
    return { data: null, replacement: nums.length > 0 ? String(Math.min(...nums)) : '' }
  },
  max: (tmpl, parse = defaultParse) => {
    const nums = onlyNumbers(parse(tmpl).list)
    return { data: null, replacement: nums.length > 0 ? String(Math.max(...nums)) : '' }
  },
  // US-politics
  uspolabbr: (tmpl, parse = defaultParse) => {
    let { party, state, house } = parse(tmpl, ['party', 'state', 'house', 'link'])
    if (!party || !state) {
      return { data: null, replacement: '' }
    }
    let out = `${party}‑${state}`
    if (house) {
      out += ` ${toOrdinal(house)}`
    }
    return { data: null, replacement: out }
  },
  // https://en.wikipedia.org/wiki/Template:Ushr
  ushr: (tmpl, parse = defaultParse) => {
    const obj = parse(tmpl, ['state', 'num', 'type'])
    const { abbr, name } = usState(obj.state)
    const type = obj.type || ''
    const isAtLarge = /^(?:al|at-large)$/i.test(obj.num || '')
    const nth = isAtLarge ? 'at-large' : toOrdinal(Number(obj.num))
    const short = isAtLarge ? 'At-large' : obj.num
    const link = `${name}'s ${nth} congressional district`
    const shown = {
      e: short,
      t: `${name} ${nth}`,
      u: name,
      x: `${name} ${short}`,
      b: `${abbr} ${short}`,
    }[type.toLowerCase()]
    // any other type is the text of the link
    return { data: null, replacement: `[[${link}|${shown || type || link}]]` }
  },

  // transit station links
  metro: (tmpl, parse = defaultParse) => {
    let { name, dab } = parse(tmpl, ['name', 'dab'])
    if (dab) {
      return { data: null, replacement: `[[${name} station (${dab})|${name}]]` }
    }
    return { data: null, replacement: `[[${name} station|${name}]]` }
  },
  station: (tmpl, parse = defaultParse) => {
    let { name, dab } = parse(tmpl, ['name', 'x', 'dab'])
    if (dab) {
      return { data: null, replacement: `[[${name} station (${dab})|${name}]]` }
    }
    return { data: null, replacement: `[[${name} station|${name}]]` }
  },
  bssrws: (tmpl, parse = defaultParse) => {
    let { one, two } = parse(tmpl, ['one', 'two'])
    let name = one
    if (two) {
      name += ' ' + two
    }
    return { data: null, replacement: `[[${name} railway station|${name}]]` }
  },
  stnlnk: (tmpl, parse = defaultParse) => {
    let { name, dab } = parse(tmpl, ['name', 'dab'])
    if (dab) {
      return { data: null, replacement: `[[${name} railway station (${dab})|${name}]]` }
    }
    return { data: null, replacement: `[[${name} railway station|${name}]]` }
  },
  // https://en.wikipedia.org/wiki/Template:Station_link
  'station link': (tmpl, parse = defaultParse) => {
    let { station, system } = parse(tmpl, ['system', 'station']) //incomplete
    return { data: null, replacement: station || system }
  },
  'line link': (tmpl, parse = defaultParse) => {
    let { station, system } = parse(tmpl, ['system', 'station']) //incomplete
    return { data: null, replacement: station || system }
  },
  subway: (tmpl, parse = defaultParse) => {
    let { name } = parse(tmpl, ['name'])
    return { data: null, replacement: `[[${name} subway station|${name}]]` }
  },
  'lrt station': (tmpl, parse = defaultParse) => {
    let { name } = parse(tmpl, ['name'])
    return { data: null, replacement: `[[${name} LRT station|${name}]]` }
  },
  'mrt station': (tmpl, parse = defaultParse) => {
    let { name } = parse(tmpl, ['name'])
    return { data: null, replacement: `[[${name} MRT station|${name}]]` }
  },
  rht: (tmpl, parse = defaultParse) => {
    let { name } = parse(tmpl, ['name'])
    return { data: null, replacement: `[[${name} railway halt|${name}]]` }
  },
  ferry: (tmpl, parse = defaultParse) => {
    let { name } = parse(tmpl, ['name'])
    return { data: null, replacement: `[[${name} ferry wharf|${name}]]` }
  },
  tram: (tmpl, parse = defaultParse) => {
    let { name, dab } = parse(tmpl, ['name', 'dab'])
    if (dab) {
      return { data: null, replacement: `[[${name} tram stop (${dab})|${name}]]` }
    }
    return { data: null, replacement: `[[${name} tram stop|${name}]]` }
  },
  tstop: (tmpl, parse = defaultParse) => {
    let { name, dab } = parse(tmpl, ['name', 'dab'])
    if (dab) {
      return { data: null, replacement: `[[${name} ${dab} stop|${name}]]` }
    }
    return { data: null, replacement: `[[${name} stop|${name}]]` }
  },
  // boats
  // {{ship|Japanese battleship|Yamato}}, {{ship|HMS|Dreadnought|1906|2}}
  ship: (tmpl, parse = defaultParse) => {
    let { prefix, name, id, format } = parse(tmpl, ['prefix', 'name', 'id', 'format'])
    return { data: null, replacement: shipLink(prefix, name, id, format) }
  },
  sclass: (tmpl, parse = defaultParse) => {
    let { cl, type } = parse(tmpl, ['cl', 'type', 'fmt'])
    return { data: null, replacement: `[[${cl}-class ${type} |''${cl}''-class]] [[${type}]]` }
  },
  'center block': (tmpl, _parse = defaultParse, opts) => {
    const { text } = parseArguments(tmpl, ['text'], opts)
    return { data: null, replacement: text?.wiki || '' }
  },
  align: (tmpl, _parse = defaultParse, opts) => {
    const { text } = parseArguments(tmpl, ['dir', 'text'], opts)
    return { data: null, replacement: text?.wiki || '' }
  },
  font: (tmpl, _parse = defaultParse, opts) => {
    const { text } = parseArguments(tmpl, ['text'], opts)
    return { data: null, replacement: text?.wiki || '' }
  },
  float: (tmpl, _parse = defaultParse, opts) => {
    const { text, dir } = parseArguments(tmpl, ['dir', 'text'], opts)
    return { data: null, replacement: text?.wiki || dir?.wiki || '' }
  },
  lower: (tmpl, _parse = defaultParse, opts) => {
    const { text, n } = parseArguments(tmpl, ['n', 'text'], opts)
    return { data: null, replacement: text?.wiki || n?.wiki || '' }
  },
  splitspan: (tmpl, parse = defaultParse) => {
    let list = parse(tmpl).list || []
    // renders as two spans with a <br/>, which we collapse to a space
    return { data: null, replacement: (list[0] || '') + ' ' + (list[1] || '') }
  },
  bracket: (tmpl, parse = defaultParse) => {
    let { text } = parse(tmpl, ['text'])
    if (text) {
      return { data: null, replacement: `[${text}]` }
    }
    return { data: null, replacement: '[' }
  },

  // https://en.wikipedia.org/wiki/Template:In_title
  'in title': (tmpl, parse = defaultParse) => {
    let { title, text } = parse(tmpl, ['title', 'text'])
    if (text) {
      return { data: null, replacement: text }
    }
    if (title) {
      return { data: null, replacement: `All pages with titles containing ${title}` } //[[Special: ..]]
    }
    return { data: null, replacement: '' }
  },
  'look from': (tmpl, parse = defaultParse) => {
    let { title, text } = parse(tmpl, ['title', 'text'])
    if (text) {
      return { data: null, replacement: text }
    }
    if (title) {
      return { data: null, replacement: `All pages with titles beginning with ${title}` } //[[Special: ..]]
    }
    return { data: null, replacement: '' }
  },

  'literal translation': (tmpl, parse = defaultParse) => {
    let arr = parse(tmpl).list || []
    arr = arr.map((str) => `'${str}'`)
    return { data: null, replacement: 'lit. ' + arr.join(' or ') }
  },
  overset: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['over', 'base'])
    return { data: null, replacement: [data.over || '', data.base || ''].join(' ') }
  },
  underset: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['under', 'base'])
    return { data: null, replacement: [data.base || '', data.under || ''].join(' ') }
  },
  ceil: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['txt'])
    return { data: null, replacement: `⌈${data.txt}⌉` }
  },
  floor: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['txt'])
    return { data: null, replacement: `⌊${data.txt}⌋` }
  },
  'vol.': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['n'])
    return { data: null, replacement: `vol. ${data.n}` }
  },
  gaps: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl)
    return { data: null, replacement: (data.list || []).join('  ') }
  },
  bra: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a'])
    return { data: null, replacement: `⟨${data.a || ''}|` }
  },
  ket: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a'])
    // a leading '|' would read as table syntax, so use its entity
    return { data: null, replacement: `&#124;${data.a || ''}⟩` }
  },
  'angle bracket': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['txt'])
    return { data: null, replacement: `⟨${data.txt || ''}⟩` }
  },
  'bra-ket': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a', 'b'])
    return { data: null, replacement: `⟨${data.a || ''}|${data.b || ''}⟩` }
  },
  braket: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['sym', 'a', 'b'])
    if (data.sym === 'bra') {
      return { data: null, replacement: `⟨${data.a}|` }
    } else if (data.sym === 'ket') {
      return { data: null, replacement: `&#124;${data.a || ''}⟩` }
    } else {
      return { data: null, replacement: `⟨${data.a || ''}|${data.b || ''}⟩` }
    }
  },
  pars: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text', 's'])
    return { data: null, replacement: `(${data.text || ''})` }
  },
  circumfix: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['text'])
    return { data: null, replacement: `⟩${data.text || ''}⟨` }
  },
  fluc: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val', 'type'])
    let n = Number(data.val)
    if (data['custom label']) {
      return { data: null, replacement: data['custom label'] }
    }
    if (n > 0) {
      return { data: null, replacement: ` +${n}` } //▲
    } else if (n < 0) {
      return { data: null, replacement: ` ${n}` } //▼
    } else if (n === 0) {
      return { data: null, replacement: ` no change ` }
    }
    return { data: null, replacement: data.val || '' }
  },

  'p.': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a', 'b'])
    if (data.b) {
      if (parseInt(data.b, 10)) {
        return { data: null, replacement: `pp. ${data.a}–${data.b}` } //page-range
      } else {
        return { data: null, replacement: `pp. ${data.a}${data.b}` }
      }
    }
    return { data: null, replacement: `p. ${data.a || ''}` }
  },
  subsup: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['symbol', 'subscript', 'superscript'])
    return { data: null, replacement: `${data.symbol || ''} ${data.subscript || ''} ${data.superscript || ''}` }
  },
  su: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['p', 'b'])
    return { data: null, replacement: `${data.p || ''} ${data.b || ''}` }
  },
  precision: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['num'])
    let num = data.num || ''
    if (!num.includes('.') && num !== '0') {
      let end = num.length
      while (end > 0 && num[end - 1] === '0') {
        end -= 1
      }
      return { data: null, replacement: (num.length - end) * -1 }
    }
    let dec = num.split(/\./)[1] || ''
    return { data: null, replacement: dec.length }
  },
  intmath: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['sign', 'subscript', 'superscript'])
    const signs = {
      int: '∫',
      iint: '∬',
      iiint: '∭',
      oint: '∮',
      varointclockwise: '∲',
      ointctrclockwise: '∳',
      oiint: '∯',
      oiiint: '∰',
    }
    return { data: null, replacement: `${signs[data.sign] || ''} ${data.superscript || ''} ${data.subscript || ''} ` }
  },
  ldelim: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a', 'b', 'sub', 'sup'])
    let after = `${data.sub || ''}${data.sup || ''}`
    if (data.a === 'square') {
      return { data: null, replacement: `[${data.b || ''}]${after}` }
    } else if (data.a === 'round') {
      return { data: null, replacement: `(${data.b || ''})${after}` }
    } else if (data.a === 'vert') {
      return { data: null, replacement: `|${data.b || ''}|${after}` }
    } else if (data.a === 'doublevert') {
      return { data: null, replacement: `||${data.b || ''}||${after}` }
    }
    return { data: null, replacement: `${data.b || ''} ${after}` }
  },
  multiply: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a', 'b'])
    return { data: null, replacement: Number(data.a) * Number(data.b) }
  },
  sum: (tmpl, parse = defaultParse) => {
    const total = onlyNumbers(parse(tmpl).list).reduce((sum, n) => sum + n, 0)
    // 0.1 + 0.2 → 0.3
    return { data: null, replacement: String(Number(total.toPrecision(14))) }
  },
  round: (tmpl, parse = defaultParse) => {
    const data = parse(tmpl, ['val', 'decimals'])
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.round) }
  },
  rounddown: (tmpl, parse = defaultParse) => {
    const data = parse(tmpl, ['val', 'decimals'])
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.floor) }
  },
  roundup: (tmpl, parse = defaultParse) => {
    const data = parse(tmpl, ['val', 'decimals'])
    return { data: null, replacement: roundNumber(data.val, data.decimals, Math.ceil) }
  },
  parity: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val', 'even', 'odd'])
    if (Number(data.val) % 2 === 0) {
      return { data: null, replacement: data.even || 'even' }
    }
    return { data: null, replacement: data.odd || 'odd' }
  },
  hexadecimal: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val'])
    let n = Number(data.val)
    if (!n) {
      return { data: null, replacement: data.val }
    }
    return { data: null, replacement: n.toString(16).toUpperCase() }
  },
  octal: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val'])
    let n = Number(data.val)
    if (!n) {
      return { data: null, replacement: data.val }
    }
    return { data: null, replacement: n.toString(8).toUpperCase() + '₈' }
  },
  decimal2base: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['n', 'radix'])
    let n = Number(data.n)
    let radix = Number(data.radix)
    if (!n || !radix) {
      return { data: null, replacement: data.n }
    }
    return { data: null, replacement: n.toString(radix).toUpperCase() }
  },
  hex2dec: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val'])
    return { data: null, replacement: parseInt(data.val, 16) || data.val }
  },
  ifnotempty: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['cond', 'a', 'b'])
    if (data.cond) {
      return { data: null, replacement: data.a }
    }
    return { data: null, replacement: data.b }
  },
  both: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['a', 'b'])
    if (data.a && data.b) {
      return { data: null, replacement: '1' }
    }
    return { data: null, replacement: '' }
  },
  ifnumber: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['n', 'yes', 'no'])
    if (!isNaN(Number(data.n))) {
      return { data: null, replacement: data.yes || '1' }
    }
    return { data: null, replacement: data.no || '' }
  },
  'order of magnitude': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['val'])
    const num = Math.abs(Number(data.val))
    if (!Number.isFinite(num) || num === 0) {
      return { data: null, replacement: '0' }
    }
    return { data: null, replacement: String(Math.floor(Math.log10(num))) }
  },
  'percent and number': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['number', 'total', 'decimals'])
    let n = Number(data.number) / Number(data.total)
    n *= 100
    let dec = Number(data.decimals) || 0
    return { data: null, replacement: `${n.toFixed(dec)}% (${groupDigits(String(data.number))})` }
  },
  music: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['glyph'])
    // these have unicode working character subs
    let glyphs = {
      flat: '♭',
      b: '♭',
      sharp: '♯',
      '#': '♯',
      natural: '♮',
      n: '♮',
      doubleflat: '𝄫',
      bb: '𝄫',
      '##': '𝄪',
      doublesharp: '𝄪',
      quarternote: '♩',
      quarter: '♩',
      treble: '𝄞',
      trebleclef: '𝄞',
      bass: '𝄢',
      bassclef: '𝄢',
      altoclef: '𝄡',
      alto: '𝄡',
      tenor: '𝄡',
      tenorclef: '𝄡',
    }
    if (Object.hasOwn(glyphs, data.glyph)) {
      return { data: null, replacement: glyphs[data.glyph] }
    }
    return { data: null, replacement: '' }
  },
  simplenuclide: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['name', 'mass'])
    return { data: null, replacement: `[[${data.name}|${data.mass || ''}${data.name}]]` }
  },
  'font color': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['fg', 'bg', 'text'])
    if (data.bg && data.text) {
      return { data: null, replacement: data.text }
    }
    return { data: null, replacement: data.bg }
  },
  'colored link': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['color', 'title', 'text'])
    return { data: null, replacement: `[[${data.title}|${data.text || data.title}]]` }
  },
  nftu: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['age', 'team'])
    return { data: null, replacement: `${data.team} U${data.age}` }
  },
  tls: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['name', 'one', 'two'])
    let out = `subst:${data.name}`
    if (data.one) {
      out += '|' + data.one
    }
    if (data.two) {
      out += '|' + data.two
    }
    return { data: null, replacement: `{{${out}}}` }
  },
}
