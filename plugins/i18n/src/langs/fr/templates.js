// french inline templates for numbers, dates and units - the text they print, and nothing else.
// these names are too generic to claim globally, so fr/index.js registers them as gated.
const sups = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '−': '⁻' }
const superscript = (str = '') => String(str).split('').map((c) => sups[c] || c).join('')

// {{unité|105|km|2}} → 105 km², {{unité|3|m|s|-1}} → 3 m s⁻¹ - after the number, a numeric part is the exponent of the unit before it
const unit = (tmpl, parse) => {
  const obj = parse(tmpl)
  const [num = '', ...rest] = (obj.list || []).map((s) => String(s).trim())
  let str = num
  if (obj.e) {
    str += `×10${superscript(obj.e)}`
  }
  rest.forEach((part) => {
    if (/^[-−]?\d+$/.test(part)) {
      str += superscript(part)
    } else if (part) {
      str += ` ${part}`
    }
  })
  return { data: null, replacement: str }
}

// {{tmp|15.1|°C}} → 15.1 °C
const tmp = (tmpl, parse) => {
  const obj = parse(tmpl, ['num', 'unit'])
  return { data: null, replacement: [obj.num, obj.unit].filter((s) => s).join(' ') }
}

// {{heure|22}} → 22 h, {{heure|22|30}} → 22 h 30
const heure = (tmpl, parse) => {
  const obj = parse(tmpl, ['hour', 'minute'])
  if (!obj.hour) {
    return { data: null, replacement: '' }
  }
  return { data: null, replacement: obj.minute ? `${obj.hour} h ${obj.minute}` : `${obj.hour} h` }
}

const months = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre'
const monthReg = new RegExp(`^(${months})$`, 'i')
// {{date|1|janvier|2023}} → 1er janvier 2023, {{date|25 août}} → 25 août - a fourth part is a link qualifier
const date = (tmpl, parse) => {
  const list = (parse(tmpl).list || []).map((s) => String(s).trim()).filter((s) => s)
  if (list.length >= 2 && monthReg.test(list[1])) {
    const day = list[0] === '1' ? '1er' : list[0]
    return { data: null, replacement: [day, list[1], list[2]].filter((s) => s).join(' ') }
  }
  return { data: null, replacement: list[0] || '' }
}

// {{s-|XVI}} → XVIe siècle, {{s-|I}} → Ier siècle, {{-s|III}} → IIIe siècle av. J.-C.
const ordinal = (roman = '') => (roman.toUpperCase() === 'I' ? 'Ier' : `${roman.toUpperCase()}e`)
const century = (tmpl, parse) => {
  const obj = parse(tmpl, ['num', 'era'])
  if (!obj.num) {
    return { data: null, replacement: '' }
  }
  const bc = obj.era || (/^\{\{\s*-s/i.test(tmpl) ? 'av. J.-C.' : '')
  return { data: null, replacement: `${ordinal(obj.num)} siècle${bc ? ' ' + bc : ''}` }
}
// {{s2|XVI|XVII}} → XVIe et XVIIe siècles
const centuries = (tmpl, parse) => {
  const obj = parse(tmpl, ['a', 'b', 'era'])
  if (!obj.a || !obj.b) {
    return century(tmpl, parse)
  }
  const str = `${ordinal(obj.a)} et ${ordinal(obj.b)} siècles`
  return { data: null, replacement: obj.era ? `${str} ${obj.era}` : str }
}

export default {
  'unité': unit,
  'tmp': tmp,
  'heure': heure,
  'date': date,
  'date-': date,
  's': century,
  's-': century,
  '-s': century,
  '-s-': century,
  'siècle': century,
  's2': centuries,
  's2-': centuries,
}
