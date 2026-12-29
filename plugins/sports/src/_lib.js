// more than any real page has, and each one means walking the sections
const maxCandidates = 50

// a section plus every subsection nested under it
const withChildren = function (doc, section, all = doc.sections()) {
  const start = section.index()
  const depth = section.depth()
  const res = [section]
  for (let i = start + 1; i < all.length; i += 1) {
    if (all[i].depth() <= depth) {
      break
    }
    res.push(all[i])
  }
  return res
}

// first title wins - 'game log' should beat an earlier 'regular season' prose section
const findSection = function (doc, titles = []) {
  const sections = doc.sections()
  for (const title of titles) {
    const want = title.toLowerCase()
    const found = sections.find((s) => s.title().trim().toLowerCase() === want)
    if (found) {
      return found
    }
  }
  return null
}

// table rows use normalized keys ('box_score'), but callers may pass raw ones ('Box Score')
const soften = (k = '') =>
  String(k)
    .toLowerCase()
    .replace(/[^a-z0-9#+/−]/g, '')

// the key a column actually landed under, allowing combined headers like 'Opponent / Time'
const findKey = function (row = {}, names = []) {
  const keys = Object.keys(row)
  for (const name of names) {
    const soft = soften(name)
    const key = keys.find((k) => soften(k) === soft) || keys.find((k) => soften(k).startsWith(soft))
    if (key) {
      return key
    }
  }
  return null
}

const getCell = function (row = {}, names = []) {
  for (const name of names) {
    if (row[name] !== undefined && row[name] !== '') {
      return row[name]
    }
  }
  const keys = Object.keys(row)
  for (const name of names) {
    const soft = soften(name)
    const key = keys.find((k) => soften(k) === soft)
    if (key && row[key] !== undefined && row[key] !== '') {
      return row[key]
    }
  }
  return ''
}

// 'Stolarz (0–1–0)' → 'Stolarz',  'Smith (1)‡' → 'Smith'
const stripNotes = function (str = '') {
  return String(str)
    .replace(/\([^()]*\)/g, '')
    .replace(/[‡†*]/g, '')
    .trim()
}

// split '4–2' on any dash variant
const dashSplit = /[–\-−—]|&[nm]dash;/

export { withChildren, findSection, getCell, findKey, stripNotes, dashSplit, maxCandidates }

// a template field in json() is a block - { text, links?, number? }
const blockKeys = new Set(['text', 'links', 'bolds', 'italics', 'number'])
const isBlock = (val) => typeof val?.text === 'string' && Object.keys(val).every((k) => blockKeys.has(k))

// a template's data with every block as its text, the way these parsers read it
const plainData = function (value) {
  if (Array.isArray(value)) {
    return value.map(plainData)
  }
  if (value && typeof value === 'object') {
    if (isBlock(value)) {
      return value.text
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainData(v)]))
  }
  return value
}
const templateData = (tmpl) => plainData(tmpl.json().data || {})
export { templateData }
