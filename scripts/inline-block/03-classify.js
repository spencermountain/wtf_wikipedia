/* eslint-disable no-console */
// Decide block / inline / none from the html Wikipedia rendered around our markers.
// Hidden subtrees (display:none, <style>, comments) are dropped first, then we look at
// what sits between WTFSTART and WTFEND:
//   - any block-level tag          → block
//   - visible text or an image     → inline
//   - nothing                      → none
//
//   node scripts/inline-block/03-classify.js
//
// reads _output/renders.json, writes _output/classified.json
import { readJson, writeJson } from './_lib/io.js'

const START = 'WTFSTART'
const END = 'WTFEND'
const BLOCK = new Set(['p', 'div', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th', 'caption', 'ul', 'ol', 'dl', 'li', 'dd', 'dt', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'pre', 'figure', 'figcaption', 'hr', 'center', 'section', 'aside', 'nav', 'header', 'footer', 'form', 'fieldset', 'address', 'details', 'summary'])
const VOID = new Set(['br', 'hr', 'img', 'link', 'meta', 'input', 'wbr', 'source', 'track', 'col'])
const VISUAL = new Set(['img', 'svg', 'math', 'audio', 'video', 'canvas'])
// never shown, whatever they contain
const HIDDEN = new Set(['style', 'link', 'meta', 'script', 'noscript', 'template'])

const tokenize = (html) => html.match(/<!--[\s\S]*?-->|<[^<>]*>|[^<]+|</g) || []
const isTag = (tok) => tok.startsWith('<') && !tok.startsWith('<!--')
const isClose = (tok) => tok.startsWith('</')
const tagName = (tok) => {
  const m = tok.match(/^<\/?\s*([a-z][a-z0-9]*)/i)
  return m ? m[1].toLowerCase() : ''
}
const isOpen = (tok) => isTag(tok) && !isClose(tok) && !tok.endsWith('/>') && !VOID.has(tagName(tok))
const isHidden = (tok) => HIDDEN.has(tagName(tok)) || /style="[^"]*display\s*:\s*none/i.test(tok)

// drop comments and any subtree that would not be shown
const visible = (tokens) => {
  const out = []
  let skipping = null
  let depth = 0
  for (const tok of tokens) {
    if (skipping) {
      if (isTag(tok) && tagName(tok) === skipping) {
        depth += isClose(tok) ? -1 : 1
        if (depth === 0) {
          skipping = null
        }
      }
      continue
    }
    if (tok.startsWith('<!--')) {
      continue
    }
    if (isOpen(tok) && isHidden(tok)) {
      skipping = tagName(tok)
      depth = 1
      continue
    }
    if (isTag(tok) && isHidden(tok)) {
      continue // a hidden void tag, like <link>
    }
    out.push(tok)
  }
  return out
}

// what Wikipedia put between our two markers
const between = (tokens) => {
  const a = tokens.findIndex((tok) => !isTag(tok) && tok.includes(START))
  const b = tokens.findIndex((tok) => !isTag(tok) && tok.includes(END))
  if (a === -1 || b === -1 || b < a) {
    return null
  }
  if (a === b) {
    const tok = tokens[a]
    return { tags: [], text: tok.slice(tok.indexOf(START) + START.length, tok.indexOf(END)) }
  }
  const head = tokens[a].slice(tokens[a].indexOf(START) + START.length)
  const tail = tokens[b].slice(0, tokens[b].indexOf(END))
  const mid = tokens.slice(a + 1, b)
  const tags = mid.filter(isTag).map(tagName)
  const text = head + mid.filter((tok) => !isTag(tok)).join('') + tail
  return { tags, text }
}

const decode = (str) => str.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n))).replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&')

// { display, reason, tags }
const classify = (html) => {
  const tokens = visible(tokenize(html))
  const found = between(tokens)
  if (!found) {
    return { display: 'unknown', reason: 'markers missing', tags: [] }
  }
  const tags = [...new Set(found.tags)]
  const text = decode(found.text).replace(/[\u200b\ufeff\u200e\u200f]/g, '').trim()
  const visuals = tags.filter((t) => VISUAL.has(t))
  const blocks = tags.filter((t) => BLOCK.has(t))
  // a hidden block leaves an empty paragraph break behind - that is still nothing shown
  if (text === '' && visuals.length === 0 && blocks.every((t) => t === 'p')) {
    return { display: 'none', reason: 'empty', tags }
  }
  if (blocks.length > 0) {
    return { display: 'block', reason: blocks.join(','), tags }
  }
  if (text !== '') {
    return { display: 'inline', reason: 'text', tags }
  }
  return { display: 'inline', reason: visuals.join(','), tags }
}

// one verdict for a template, from its samples.
// a template that renders empty on some pages but a box or text on others takes the shown layout
const verdict = (samples) => {
  const set = new Set(samples.map((s) => s.display).filter((d) => d !== 'unknown'))
  set.delete('none')
  if (set.size === 0) {
    return samples.some((s) => s.display === 'none') ? 'none' : 'unknown'
  }
  return set.size === 1 ? [...set][0] : 'mixed'
}

const main = () => {
  const out = readJson('renders.json').map((tmpl) => {
    const samples = tmpl.samples.map((s) => {
      const res = s.error ? { display: 'unknown', reason: s.error, tags: [] } : classify(s.html)
      return { title: s.title, invocation: s.invocation, ...res }
    })
    return { name: tmpl.name, count: tmpl.count, fixture: tmpl.fixture, display: verdict(samples), samples }
  })
  writeJson('classified.json', out)
  const tally = {}
  for (const t of out) {
    tally[t.display] = (tally[t.display] || 0) + 1
  }
  console.error(`wrote ${out.length} templates to _output/classified.json`, tally)
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/^.*scripts/, 'scripts'))) {
  main()
}

export { classify, verdict }
