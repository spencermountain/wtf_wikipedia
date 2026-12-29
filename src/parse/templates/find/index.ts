import findNested from './nested.ts'
import evaluateNode from './_lib.ts'
import trimResidue from './_residue.ts'
import parseLinks from '../../block/links/parse.ts'
import type { DocInfo, SequenceItem, TemplateData } from '../../../types/index.ts'

// is the template alone on its line(s)? only whitespace between it and the newline on either side
const ownLine = (wiki: string, start: number, end: number) => {
  const lineStart = wiki.lastIndexOf('\n', start - 1) + 1
  let lineEnd = wiki.indexOf('\n', end)
  if (lineEnd === -1) {
    lineEnd = wiki.length
  }
  return wiki.slice(lineStart, start).trim() === '' && wiki.slice(end, lineEnd).trim() === ''
}

// tables opened minus tables closed in a stretch of text, so a template within a table is not cut out of it
const tableDepth = (str: string) => (str.match(/^[ \t]*\{\|/gm) || []).length - (str.match(/^[ \t]*\|\}/gm) || []).length

// a block template alone on its line, outside any table, is a part of the section in its own right
const isPart = (result: TemplateData | null | undefined, wiki: string, at: number, end: number, depth: number) => {
  return result?.display === 'block' && depth <= 0 && ownLine(wiki, at, end)
}

// Evaluate children before parents, collecting results in that same order.
// The text comes back as a sequence: stretches of wikitext with templates rendered into them,
// alternating with the block templates that stand on their own.
const allTemplates = (wiki: string, opts: DocInfo) => {
  const roots = findNested(wiki)
  const sequence: SequenceItem[] = []
  const state = { templates: [], room: wiki.length * 4 + 10000 }
  const pushText = (str: string) => {
    if (str.trim() !== '') {
      sequence.push({ text: str })
    }
  }
  let out = ''
  let cursor = 0
  let depth = 0
  // step-into each root to parse it - they're in page order
  for (let i = 0; i < roots.length; i += 1) {
    const at = wiki.indexOf(roots[i].wiki, cursor)
    const end = at + roots[i].wiki.length
    const between = wiki.slice(cursor, at)
    depth += tableDepth(between)
    const replacement = evaluateNode(roots[i], state, opts)
    cursor = end
    if (isPart(roots[i].result, wiki, at, end, depth)) {
      pushText(out + between)
      const result = roots[i].result
      // its rendered text joins no sentence, so the links in it are kept with the template, for Section.links()
      const rendered = parseLinks(String(replacement), opts) || []
      if (rendered.length > 0) {
        result.links = [...(result.links || []), ...rendered]
      }
      sequence.push({ template: result })
      out = ''
      continue
    }
    let before = out + between
    // a template that renders as nothing takes its glue punctuation with it
    if (replacement === '') {
      const trimmed = trimResidue(before, wiki.slice(cursor, cursor + 100))
      before = trimmed.before
      cursor += trimmed.skip
    }
    out = before + replacement
  }
  pushText(out + wiki.slice(cursor))
  return { templates: state.templates, sequence }
}

export default allTemplates
