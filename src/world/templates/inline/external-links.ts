import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'
import entries, { type Entry, type Args } from './_external-links.ts'
import { isYes } from './dates/_format.ts'

// External-link templates - https://en.wikipedia.org/wiki/Category:External_link_templates
// Each entry renders as '[url label]' (optionally '... at Site'), so the link is collected by
// the containing block like any other external link, and the arguments are kept as data.

// '20200101' → '2020-01-01'
const fmtDate = (str = '') => str.replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3')
const archiveSite = (url = '') => {
  if (/archive\.(today|is|ph|li|fo|md|vn)/.test(url)) {
    return 'archive.today'
  }
  if (/webcitation\.org/.test(url)) {
    return 'WebCite'
  }
  return 'the Wayback Machine'
}

// {{bibleverse||John|3:16|KJV}} / {{bibleref|John|3:16}} → John 3:16
const bibleverse = (tmpl, parse = defaultParse) => {
  let obj = parse(tmpl)
  let arr = (obj.list || []).map((s) => s.trim())
  // the first positional is an optional book-number prefix, like '1' for 1 Kings
  let num = ''
  if (/^[123]?$/.test(arr[0] || '')) {
    num = arr.shift() || ''
  }
  let [book = '', verse = '', version = ''] = arr
  let ref = `${num} ${book} ${verse}`.trim().replace(/\s+/g, ' ')
  if (!book) {
    return { data: obj, replacement: '' }
  }
  let url = `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}`
  if (version) {
    url += `&version=${encodeURIComponent(version)}`
  }
  return { data: { book: `${num} ${book}`.trim(), verse, version, ref }, replacement: `[${url} ${ref}]` }
}

// {{PDB|1abc|2def}} → PDB: [1abc], [2def]
const pdb = (tmpl, parse = defaultParse) => {
  let ids = (parse(tmpl).list || []).map((s) => s.trim()).filter((s) => s)
  if (ids.length === 0) {
    return { data: null, replacement: '' }
  }
  let links = ids.map((id) => `[https://www.rcsb.org/structure/${encodeURIComponent(id)} ${id}]`)
  return { data: { ids }, replacement: `PDB: ${links.join(', ')}` }
}

// {{google books|id|title|page=12}} → [url title], p. 12, at Google Books - or the bare url with plainurl=yes
const googleBooks = (tmpl, parse = defaultParse, opts: any = {}) => {
  let obj = parse(tmpl, ['id', 'title'])
  let id = (obj.id || '').trim()
  if (!id) {
    return { data: obj, replacement: '' }
  }
  let page = obj.page || obj.pg || obj.p || ''
  let url = `https://books.google.com/books?id=${encodeURIComponent(id)}`
  if (page) {
    url += `&pg=PA${encodeURIComponent(page)}`
  }
  if (isYes(obj.plainurl) || isYes(obj['plain-url'])) {
    return { data: obj, replacement: url }
  }
  let title = obj.title || opts.title || 'Google Books'
  let str = `[${url} ${title}]`
  if (page) {
    str += `, p. ${page},`
  }
  return { data: obj, replacement: `${str} at Google Books` }
}

// these ones take more ids, like {{OCLC|1|2|3}}
const severalIds = ['doi', 'issn', 'oclc', 'pmid', 'pmc', 'arxiv', 'bibcode', 'mr', 'zbl', 'hdl', 'ssrn', 's2cid']
// the ids after the first one - a blank one ends the list
const moreIds = (list: string[] = []) => {
  const ids = list.map((s) => s.trim())
  const end = ids.indexOf('')
  return end === -1 ? ids : ids.slice(0, end)
}

const makeHandler = (name: string, entry: Entry) => {
  return (tmpl, parse = defaultParse, opts: any = {}) => {
    let obj = parse(tmpl, entry.order)
    let d: Args = { ...obj }
    // {{MusicBrainz artist|mbid=...}} names its id
    if (!d.id && d.mbid) {
      d.id = d.mbid
    }
    let title = opts.title || ''
    let label = entry.label ? entry.label(d, title) : d.name || d.title || title || d.id || ''
    let url = null
    try {
      url = d.id || !entry.order.includes('id') ? entry.url(d, title) : null
      // youtube can be keyed by user/channel instead
      if (!url && (d.u || d.user || d.c || d.channel)) {
        url = entry.url(d, title)
      }
    } catch {
      url = null
    }
    // {{AllMusic|id=...|pure_url=yes}} → just the url
    if (url && isYes(d.pure_url)) {
      return { data: d, replacement: url }
    }
    let str = label
    if (url && label) {
      str = `[${url} ${label}]`
    }
    // {{OCLC|1|2|3}} → OCLC 1, 2, 3
    if (url && severalIds.includes(name)) {
      const links = moreIds(obj.list).map((id) => `[${entry.url({ ...d, id })} ${id}]`)
      str = [str, ...links].join(', ')
    }
    // 'Archived 2020-01-01 at the Wayback Machine'
    if (name === 'webarchive' || name === 'wayback') {
      let date = fmtDate(d.date || '')
      str = [str, date, `at ${archiveSite(d.url || '')}`].filter((s) => s).join(' ')
      if (d.title && name === 'webarchive') {
        str = `${d.title} ${str}`
      }
      // {{webarchive|url=..|date=..|url2=..|date2=..}} → 'Additional archives: 6 August 2011.'
      let more = [2, 3, 4, 5].map((i) => fmtDate(d[`date${i}`] || '')).filter((s) => s)
      if (more.length > 0) {
        str += `. Additional archives: ${more.join(', ')}.`
      }
    } else if (entry.site && label) {
      str += ` ${entry.joiner || 'at'} ${entry.site}`
    }
    // 'Media related to [Alchemy] at Wikimedia Commons'
    if (entry.prefix && label) {
      str = `${entry.prefix} ${str}`
    }
    // {{Soccerway|id|accessdate=25 January 2022}} → '... at Soccerway. Retrieved 25 January 2022.'
    let accessed = d.accessdate || d['access-date']
    if (accessed && str) {
      str += `. Retrieved ${accessed}.`
    }
    return { data: obj, replacement: str }
  }
}

let templates: Record<string, any> = { bibleverse, pdb, 'google books': googleBooks }
Object.keys(entries).forEach((name) => {
  templates[name] = makeHandler(name, entries[name])
})
export default templates
