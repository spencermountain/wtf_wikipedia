const entities = /&#?\w{1,8};/g

// the named entities that core decodes, besides the spaces, &nbsp; and &amp;
const named = {
  '&ndash;': '–',
  '&mdash;': '—',
  '&quot;': '"',
  '&apos;': "'",
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&lt;': '<',
  '&gt;': '>',
  '&shy;': '',
  '&zwj;': '',
  '&zwnj;': '',
  '&hellip;': '…',
  '&minus;': '−',
  '&times;': '×',
  '&deg;': '°',
}

// the same character that core puts in the text. the letters in the others are not words
const decode = (entity) => {
  if (Object.hasOwn(named, entity)) {
    return named[entity]
  }
  const [, hex, decimal] = entity.match(/^&#(?:x([\da-f]+)|(\d+));$/i) || []
  const code = hex ? parseInt(hex, 16) : Number(decimal)
  return code <= 0x10ffff ? String.fromCodePoint(code) : ' '
}

// rough plaintext of some wikitext, enough to count words. `kept` has the entities that are still in the text
const stripWiki = (str, kept) =>
  str
    .replace(/<ref[^<>]*\/>/g, '')
    .replace(/<ref(?:(?!<ref)[\s\S])*?<\/ref>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '') // once more, for one level of nesting
    .replace(/\[\[(?:[^\][|]*\|)?([^\][]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/(?:(?!\[https?:)\S)+ ((?:(?!\[https?:)[^\]])*)\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/&nbsp;/g, '\xa0')
    .replace(/&amp;/g, '&')
    .replace(entities, (entity) => (kept.has(entity) ? entity : decode(entity)))

// outermost first. spans of the same words keep their order
const sortSpans = (spans) => spans.sort((a, b) => a.start - b.start || b.end - a.end)

// core takes the styling off the front of a table cell's text, but not off its wikitext or its offsets
const trimCell = (cell) => {
  if (!cell.wiki) {
    return cell
  }
  const wiki = cell.wiki
    .replace(/^[^[|]*\|/, '') // class="unsortable"|title
    .replace(/^([^[]*?)style=['"].*?["']/, '$1')
    .replace(/^!/, '')
    .trimStart()
  // the offsets come from text with single spaces
  const cut = cell.wiki.slice(0, cell.wiki.length - wiki.length).replace(/ {2,}/g, ' ').length
  const move = (fmt) => ({ ...fmt, start: fmt.start - cut, end: fmt.end - cut })
  return { ...cell, wiki, bolds: cell.bolds?.map(move), italics: cell.italics?.map(move) }
}

const letter = /[\p{L}\p{N}_]/u

// the next place that the words stand alone, or else the next place they are at all.
// `from` can be the end of a link, and the words may follow it without a space
const findWords = (text, str, from = 0) => {
  const next = text.indexOf(str, from)
  if (next === -1 && from > 0) {
    return findWords(text, str)
  }
  const isAlone = (i) => (i === from || !letter.test(text.charAt(i - 1))) && !letter.test(text.charAt(i + str.length))
  let at = next
  while (at !== -1 && !isAlone(at)) {
    at = text.indexOf(str, at + 1)
  }
  return at === -1 ? next : at
}

// where the bolds or italics are, in the text
const formatSpans = (text, formats, wrap) =>
  formats
    .map((fmt) => {
      const isRight = fmt.start >= 0 && text.startsWith(fmt.text, fmt.start)
      const start = isRight ? fmt.start : findWords(text, fmt.text)
      return { start, end: start + fmt.text.length, wrap }
    })
    .filter((span) => span.start !== -1 && span.end > span.start)

// where each link is in the wikitext, in page order. json() leaves the wikitext out, unless it is 'xl'
const locateLinks = (sentence) => {
  const wiki = sentence.wikitext()
  const taken = new Set()
  const next = new Map()
  return sentence
    .links()
    .map((link) => {
      const str = link.wikitext()
      let at = str ? wiki.indexOf(str, next.get(str)) : -1
      // '[[cat]]' is also found in '[[cat]]s'
      while (at !== -1 && taken.has(at)) {
        at = wiki.indexOf(str, at + 1)
      }
      taken.add(at)
      next.set(str, at + 1)
      return { link, at, end: at === -1 ? 0 : at + str.length }
    })
    .sort((a, b) => a.at - b.at)
}

// words can repeat, so pass over one in the text for each one that comes before the link.
// `last` is where the link before it ends. `passed` remembers how far we got, for the next link with the same words
const findRepeat = (text, str, before, last, passed) => {
  let { from, start } = passed.get(str) || { from: 0, start: text.indexOf(str) }
  let at = before.indexOf(str, from)
  while (at !== -1) {
    from = at + str.length
    at = before.indexOf(str, from)
    const next = text.indexOf(str, start + str.length)
    start = next === -1 ? start : next
  }
  if (start < last) {
    const next = text.indexOf(str, last)
    start = next === -1 ? start : next
  }
  passed.set(str, { from, start })
  return start
}

// where the links are, in the text
const linkSpans = (sentence, toWrap) => {
  const text = sentence.text()
  const wiki = sentence.wikitext()
  const kept = new Set(text.match(entities))
  const passed = new Map()
  const spans = []
  let before = ''
  let cursor = 0
  let last = 0
  locateLinks(sentence).forEach(({ link, at, end }) => {
    const str = link.text()
    if (at > cursor) {
      before += stripWiki(wiki.slice(cursor, at), kept)
    }
    cursor = Math.max(cursor, end)
    if (str) {
      // with no wikitext to count in, it is somewhere after the last one
      const start = at === -1 ? findWords(text, str, last) : findRepeat(text, str, before, last, passed)
      if (start !== -1) {
        last = start + str.length
        spans.push({ start, end: last, wrap: toWrap(link) })
        before += str
      }
    }
  })
  // a link can't be inside another
  last = 0
  return sortSpans(spans).filter((span) => {
    const isFree = span.start >= last
    last = isFree ? span.end : last
    return isFree
  })
}

// write from start to end, wrapping the spans inside it. spans can nest, but one that crosses another is skipped
const writeSpans = (text, spans, escape, start, end) => {
  let out = ''
  while (spans.length > 0 && spans[0].start < end) {
    const span = spans.shift()
    if (span.start >= start && span.end <= end) {
      out += escape(text.slice(start, span.start))
      out += span.wrap(writeSpans(text, spans, escape, span.start, span.end))
      start = span.end
    }
  }
  return out + escape(text.slice(start, end))
}

// wrap each span of the text in its markup
const wrapSpans = (text, spans, escape = String) => writeSpans(text, sortSpans(spans), escape, 0, text.length)

export { formatSpans, linkSpans, trimCell, wrapSpans }
