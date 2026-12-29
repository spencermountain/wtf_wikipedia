import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'
import parseArguments from '../../../parse/templates/parse/toJSON/index.ts'
import parseImgString from '../../../parse/03-paragraph/02-images/parse.ts'
import { sisterProjects, toNumber, splitItems } from '../_lib.ts'

// block-level templates with their own parsers: quotes, charts, tables and boxes
export default {
  quote: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text', 'author'])
    //create plaintext version
    if (obj.text) {
      let str = `"${obj.text}"`
      if (obj.author) {
        str += '\n\n'
        str += `    - ${obj.author}`
      }
      return { data: obj, replacement: str + '\n' }
    }
    return { data: obj, replacement: '' }
  },

  'spoken wikipedia': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['file', 'date'])
    obj.template = 'audio'
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Redirect
  redirect: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl, ['redirect'])
    let lines = data.list || []
    let links = []
    for (let i = 0; i < lines.length; i += 2) {
      links.push({
        page: lines[i + 1],
        desc: lines[i],
      })
    }
    let obj = {
      template: 'redirect',
      redirect: data.redirect,
      links: links,
    }
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Sister_project_links
  'sister project links': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl)
    //rename 'wd' to 'wikidata'
    let links = {}
    Object.keys(sisterProjects).forEach((k) => {
      if (Object.hasOwn(data, k) === true) {
        links[sisterProjects[k]] = data[k] //.text();
      }
    })
    let obj = {
      template: 'sister project links',
      links: links,
    }
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Subject_bar
  'subject bar': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl)
    Object.keys(data).forEach((k) => {
      //rename 'voy' to 'wikivoyage'
      if (Object.hasOwn(sisterProjects, k)) {
        data[sisterProjects[k]] = data[k]
        delete data[k]
      }
    })
    let obj = {
      template: 'subject bar',
      links: data,
    }
    return { data: obj, replacement: '' }
  },

  //amazingly, this one does not obey any known patterns
  //https://en.wikipedia.org/wiki/Template:Gallery
  gallery: (tmpl, _parse = defaultParse, opts) => {
    const args = parseArguments(tmpl, [], opts)
    const items = args.list || []
    const images = []
    for (let i = 0; i < items.length; i += 2) {
      const file = items[i].wiki.trim()
      const caption = items[i + 1]?.wiki || ''
      const image = parseImgString(`[[${file}|${caption}]]`, opts)
      if (image) {
        const alt = args[`alt${i / 2 + 1}`]
        if (alt) {
          image.alt = alt.text
        }
        images.push(image)
      }
    }
    return { data: { images }, replacement: '' }
  },

  // Parse https://en.wikipedia.org/wiki/Template:Medical_cases_chart -- see
  // https://en.wikipedia.org/wiki/Module:Medical_cases_chart for the original
  // parsing code.
  'medical cases chart': (tmpl, parse = defaultParse) => {
    let order = [
      'date',
      'deathsExpr',
      'recoveriesExpr',
      'casesExpr',
      '4thExpr',
      '5thExpr',
      'col1',
      'col1Change',
      'col2',
      'col2Change',
    ]

    let obj = parse(tmpl)
    obj.data ||= ''
    let rows = obj.data.split('\n')

    // Mimic row parsing in _buildBars in the Lua source, from the following
    // line on:
    //
    //     for parameter in mw.text.gsplit(line, ';') do
    let dataArray = rows.map((row) => {
      let parameters = row.split(';')
      let rowObject = {
        options: new Map(),
      }
      let positionalIndex = 0
      for (let i = 0; i < parameters.length; i++) {
        let parameter = parameters[i].trim()
        if (parameter.match(/^[a-z_]/i)) {
          // Named argument
          let [key, value] = parameter.split('=')
          // At this point, the Lua code evaluates alttot1 and alttot2 values as
          // #expr expressions, but we just pass them through. See also:
          // https://www.mediawiki.org/wiki/Help:Extension:ParserFunctions##expr
          if (value === undefined) {
            value = null
          }
          rowObject.options.set(key, value)
        } else {
          // Positional argument
          // Here again, the Lua code evaluates arguments at index 1 through 5
          // as #expr expressions, but we just pass them through.
          if (positionalIndex < order.length) {
            rowObject[order[positionalIndex]] = parameter
          }
          positionalIndex++
        }
      }
      for (; positionalIndex < order.length; positionalIndex++) {
        rowObject[order[positionalIndex]] = null
      }
      return rowObject
    })
    obj.data = dataArray
    return { data: obj, replacement: '' }
  },

  graph: (tmpl, parse = defaultParse) => {
    let data = parse(tmpl)
    if (data.x) {
      data.x = data.x.split(',').map((str) => str.trim())
    }
    if (data.y) {
      data.y = data.y.split(',').map((str) => str.trim())
    }
    let y = 1
    while (data['y' + y]) {
      data['y' + y] = data['y' + y].split(',').map((str) => str.trim())
      y += 1
    }
    return { data: data, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Historical_populations
  'historical populations': (tmpl, parse = defaultParse) => {
    let data = parse(tmpl)
    data.list ||= []
    let years = []
    for (let i = 0; i < data.list.length; i += 2) {
      let num = data.list[i + 1]
      years.push({
        year: data.list[i],
        val: Number(num) || num,
      })
    }
    data.data = years
    delete data.list
    return { data: data, replacement: '' }
  },

  // this one is a handful!
  //https://en.wikipedia.org/wiki/Template:Weather_box
  'weather box': (tmpl, parse = defaultParse) => {
    const hasMonth = /^jan /i
    const isYear = /^year /i
    let obj = parse(tmpl)
    const monthList = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
    let byMonth = {}
    let properties = Object.keys(obj).filter((k) => hasMonth.test(k))
    properties = properties.map((k) => k.replace(hasMonth, ''))
    properties.forEach((prop) => {
      byMonth[prop] = []
      monthList.forEach((m) => {
        let key = `${m} ${prop}`
        if (Object.hasOwn(obj, key)) {
          let num = toNumber(obj[key])
          delete obj[key]
          byMonth[prop].push(num)
        }
      })
    })
    //add these to original
    obj.byMonth = byMonth
    //collect year-based data
    let byYear = {}
    Object.keys(obj).forEach((k) => {
      if (isYear.test(k)) {
        let prop = k.replace(isYear, '')
        byYear[prop] = obj[k]
        delete obj[k]
      }
    })
    obj.byYear = byYear
    return { data: obj, replacement: '' }
  },

  //The 36 parameters are: 12 monthly highs (C), 12 lows (total 24) plus an optional 12 monthly rain/precipitation
  //https://en.wikipedia.org/wiki/Template:Weather_box/concise_C
  'weather box/concise c': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    obj.list = (obj.list || []).map((s) => toNumber(s))
    obj.byMonth = {
      'high c': obj.list.slice(0, 12),
      'low c': obj.list.slice(12, 24),
      'rain mm': obj.list.slice(24, 36),
    }
    delete obj.list
    obj.template = 'weather box'
    return { data: obj, replacement: '' }
  },

  'weather box/concise f': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    obj.list = (obj.list || []).map((s) => toNumber(s))
    obj.byMonth = {
      'high f': obj.list.slice(0, 12),
      'low f': obj.list.slice(12, 24),
      'rain inch': obj.list.slice(24, 36),
    }
    delete obj.list
    obj.template = 'weather box'
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:Climate_chart
  'climate chart': (tmpl, parse = defaultParse) => {
    let lines = parse(tmpl).list || []
    let title = lines[0]
    let source = lines[38]
    lines = lines.slice(1)
    //amazingly, they use '−' symbol here instead of negatives...
    lines = lines.map((str) => {
      if (str && str[0] === '−') {
        str = str.replace(/−/, '-')
      }
      return str
    })
    let months = []
    //groups of three, for 12 months
    for (let i = 0; i < 36; i += 3) {
      months.push({
        low: toNumber(lines[i]),
        high: toNumber(lines[i + 1]),
        precip: toNumber(lines[i + 2]),
      })
    }
    let obj = {
      template: 'climate chart',
      title: title,
      source: source,
      months: months,
    }
    return { data: obj, replacement: '' }
  },

  //https://en.wikipedia.org/wiki/Template:MedalCount
  medalcount: (tmpl, parse = defaultParse) => {
    let all = parse(tmpl).list || []
    let lines = []
    for (let i = 0; i < all.length; i += 4) {
      lines.push({
        name: all[i],
        '1st': Number(all[i + 1]),
        '2nd': Number(all[i + 2]),
        '3rd': Number(all[i + 3]),
      })
    }
    let obj = {
      template: 'medalcount',
      list: lines,
    }
    return { data: obj, replacement: '' }
  },
  // https://en.wikipedia.org/wiki/Template:Ordered_list
  'ordered list': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    obj.list ||= []
    let lines = obj.list.map((str, i) => `${i + 1}. ${str}`)
    return { data: obj, replacement: lines.join('\n\n') }
  },

  //https://en.wikipedia.org/wiki/Template:Columns-list
  'columns-list': (tmpl, parse = defaultParse) => {
    let lines = splitItems(parse(tmpl).list)
    const payload = {
      template: 'columns-list',
      list: lines,
    }
    lines = lines.map((s) => '• ' + s)
    return { data: payload, replacement: lines.join('\n\n') }
  },

  // https://en.wikipedia.org/wiki/Template:Blockquote
  blockquote: (tmpl, parse = defaultParse) => {
    let props = ['text', 'author', 'title', 'source', 'character']
    let obj = parse(tmpl, props)
    let txt = obj.text
    // used first un-named param
    if (!txt) {
      obj.list ||= []
      txt = obj.list[0] || ''
    }
    // replace double quotes with singles and put the text inside double quotes
    let result = txt.replace(/"/g, "'")
    result = '"' + result + '"'
    return { data: obj, replacement: result }
  },

  // https://en.wikipedia.org/wiki/Template:Quote_box - {{quote box|quote=Words.|author=Huxley}} → "Words.", like blockquote
  'quote box': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text', 'author', 'source'])
    obj.text = obj.quote || obj.quotetext || obj.content || obj.text || ''
    let result = '"' + obj.text.replace(/"/g, "'") + '"'
    return { data: obj, replacement: result }
  },

  'poem quote': (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl, ['text', 'char', 'sign', 'source', 'title'])
    let out = obj.text || ''
    if (obj.char || obj.sign || obj.source || obj.title) {
      out += '\n\n —'
      out += obj.char ? ' ' + obj.char : ''
      out += obj.sign ? ' ' + obj.sign : ''
      out += obj.source ? ' ' + obj.source : ''
      out += obj.title ? ' ' + obj.title : ''
    }
    return { data: obj, replacement: out }
  },

  tweet: (tmpl, parse = defaultParse) => {
    let obj = parse(tmpl)
    let out = obj.text || ''
    out += obj.date ? ' ' + obj.date : ''
    return { data: obj, replacement: out }
  },
}
