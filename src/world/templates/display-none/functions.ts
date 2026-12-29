import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'

import { getLang } from '../_lib.ts'
import { keys as ipacKeys, labels as ipacLabels } from './_ipac-en.ts'

export default {
  // just parse it and do nothing
  'citation needed': (tmpl, parse = defaultParse) => {
    const payload = parse(tmpl)
    return { data: payload, replacement: '' }
  },
  // https://en.wikipedia.org/wiki/Template:IPA
  // {{IPA|/ˈlɔːrəm/}} is the transcription alone; with two or more positionals the language code comes first
  ipa: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['transcription'])
    if (obj.list && obj.list.length > 0) {
      obj = parse(tmpl, ['lang', 'transcription', 'label', 'audio'])
    }
    obj.lang = getLang(obj.template) || obj.lang || null
    obj.template = 'ipa'
    return { data: obj, replacement: '' } //obj.transcription
  },
  //https://en.wikipedia.org/wiki/Template:IPAc-en
  // {{IPAc-en|ˈ|s|ʌ|m}} → /ˈsʌm/  (pronunciations are kept as data, not text)
  ipac: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    let lang = getLang(obj.template)
    let arr = (obj.list || []).map((s) => s.trim())
    if (lang === 'en') {
      arr = arr.filter((s) => !ipacLabels.has(s.toLowerCase()))
      let str = arr.map((s) => ipacKeys[s] ?? ipacKeys[s.toLowerCase()] ?? s).join('')
      obj.transcription = `/${str}/`
    } else {
      obj.transcription = arr.join(',')
    }
    delete obj.list
    obj.lang = lang
    obj.template = 'ipac'
    return { data: obj, replacement: '' }
  },

  //this one sucks - https://en.wikipedia.org/wiki/Template:GNIS
  'cite gnis': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['id', 'name', 'type'])
    obj.type = 'gnis'
    obj.template = 'citation'
    return { data: obj, replacement: '' }
  },

  //yellow card
  yel: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['min'])
    if (obj.min) {
      return { data: obj, replacement: `yellow: ${obj.min || ''}'` } //no yellow-card emoji
    }
    return { data: obj, replacement: '' }
  },

  subon: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['min'])
    if (obj.min) {
      return { data: obj, replacement: `sub on: ${obj.min || ''}'` } //no yellow-card emoji
    }
    return { data: obj, replacement: '' }
  },

  suboff: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['min'])
    if (obj.min) {
      return { data: obj, replacement: `sub off: ${obj.min || ''}'` } //no yellow-card emoji
    }
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Sfn
  // {{sfn|Smith|Jones|2001|p=4}} - up to four surnames, then the year
  sfn: (tmpl, parser = defaultParse) => {
    let obj = parser(tmpl)
    const list = (obj.list || []).map((s) => s.trim()).filter((s) => s)
    delete obj.list
    if (list.length > 1 && (/^[0-9]{4}[a-z]?$|^n\.d\.$/i.test(list.at(-1)) || list.length > 4)) {
      obj.year = list.pop()
    }
    list.slice(0, 4).forEach((name, i) => {
      obj[i === 0 ? 'author' : 'author' + (i + 1)] = name
    })
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Refn
  // an explanatory footnote - its text is the reference, like a bare <ref>
  refn: (tmpl, parser = defaultParse) => {
    let obj = parser(tmpl, ['inline'])
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Sky
  sky: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, [
      'asc_hours',
      'asc_minutes',
      'asc_seconds',
      'dec_sign',
      'dec_degrees',
      'dec_minutes',
      'dec_seconds',
      'distance',
    ])
    let template = {
      template: 'sky',
      ascension: {
        hours: obj.asc_hours,
        minutes: obj.asc_minutes,
        seconds: obj.asc_seconds,
      },
      declination: {
        sign: obj.dec_sign,
        degrees: obj.dec_degrees,
        minutes: obj.dec_minutes,
        seconds: obj.dec_seconds,
      },
      distance: obj.distance,
    }
    return { data: template, replacement: '' }
  },

  r: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['name'])
    obj.template = 'citation'
    return { data: obj, replacement: '' }
  },
}
