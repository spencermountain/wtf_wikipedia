// <ref> tags, as spans. three shapes: a plain pair, a self-closing reuse, and an attributed pair.
// a body may not contain another <ref tag, so one <ref is never rescanned from a later start (redos).
// a body is capped, so that a runaway tag cannot swallow the page
const refReg =
  /<ref\b(?:>((?:[^<]|<(?!\/?ref\b)){0,4000})<\/ref>|[^<>]{0,200}?\/>|[^<>]{0,200}>((?:[^<]|<(?!\/?ref\b)){0,4000})<\/ref>)/gi
// a lone <ref ...> or </ref> that no pair claimed
const orphanReg = /<\/?ref\b[^<>]{0,200}>/gi
const nameReg = /\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i
const groupReg = /\bgroup\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i

// Attribute values may use double quotes, single quotes, or no quotes.
const attribute = (tag: string, reg: RegExp) => {
  const m = tag.match(reg)
  return m?.[1] ?? m?.[2] ?? m?.[3] ?? ''
}

export interface RefSpan {
  start: number
  end: number
  // the tag as written
  wiki: string
  // null for a self-closing reuse, or an orphan tag - neither defines anything
  body: string | null
  name: string
  group: string
}

const findRefs = (wiki: string): RefSpan[] => {
  const spans: RefSpan[] = []
  for (const m of wiki.matchAll(refReg)) {
    const tag = m[0]
    const opening = tag.slice(0, tag.indexOf('>') + 1)
    spans.push({
      start: m.index,
      end: m.index + m[0].length,
      wiki: tag,
      body: m[1] ?? m[2] ?? null,
      name: attribute(opening, nameReg),
      group: attribute(opening, groupReg),
    })
  }
  // an unclosed <ref>, or one whose body ran past the cap, leaves its tags behind: swallow them.
  // pairs and tags both arrive in page order, so one index walks the pairs as the tags advance
  const pairs = spans.length
  let i = 0
  for (const m of wiki.matchAll(orphanReg)) {
    while (i < pairs && spans[i].end <= m.index) {
      i += 1
    }
    const inside = i < pairs && m.index >= spans[i].start
    if (!inside) {
      spans.push({ start: m.index, end: m.index + m[0].length, wiki: m[0], body: null, name: '', group: '' })
    }
  }
  return spans.sort((a, b) => a.start - b.start)
}

export default findRefs
