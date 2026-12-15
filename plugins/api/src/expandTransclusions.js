import { defaults, toUrlParams, apiBase } from './_fns.js'
import makeHeaders from './_headers.js'
import { findTransclusions, isContent, cleanExpansion } from './transclusions.js'

// the api renders templates server-side, as it would on the page itself
const params = {
  action: 'expandtemplates',
  prop: 'wikitext',
  format: 'json',
  formatversion: '2',
  origin: '*',
}

// html comments are dropped by the preprocessor - a plain line survives
const marker = '\nWTFWIKIPEDIASPLIT\n'

const makeUrl = function (templates, options) {
  let url = apiBase(options)
  url += toUrlParams(params)
  if (options.title) {
    url += `&title=${encodeURIComponent(options.title)}`
  }
  url += `&text=${encodeURIComponent(templates.map((t) => t.wikitext()).join(marker))}`
  return url
}

// swap each kept template for its expansion, walking forward so repeats stay in order
const splice = function (wiki, templates, expansions) {
  let out = ''
  let cursor = 0
  templates.forEach((tmpl, i) => {
    const raw = tmpl.wikitext()
    const at = wiki.indexOf(raw, cursor)
    if (at === -1) {
      return
    }
    const next = expansions[i] === null ? raw : expansions[i]
    out += wiki.slice(cursor, at) + next
    cursor = at + raw.length
  })
  return out + wiki.slice(cursor)
}

// expand this page's content transclusions, and re-parse into a new document
const expandTransclusions = async function (doc, _options, http, wtf, references) {
  const options = { ...defaults, ...doc.options(), ..._options }
  const templates = findTransclusions(doc, references)
  if (templates.length === 0) {
    return doc
  }
  const res = await http(makeUrl(templates, options), makeHeaders(options), options.silent)
  const text = res?.expandtemplates?.wikitext
  if (typeof text !== 'string') {
    return doc
  }
  const parts = text.split(marker.trim())
  if (parts.length !== templates.length) {
    return doc
  }
  const expansions = parts.map(cleanExpansion).map((part) => (isContent(part) ? part : null))
  if (expansions.every((e) => e === null)) {
    return doc
  }
  const wiki = splice(doc.wikitext(), templates, expansions)
  return wtf(wiki, doc.options())
}

export default expandTransclusions
