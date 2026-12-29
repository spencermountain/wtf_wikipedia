import findNested from './nested.ts'
import evaluateNode from './_lib.ts'
import { lookahead, glue } from './_assemble.ts'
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

// Evaluate children before parents, collecting results in that same order - templates and <ref> tags alike.
// The text comes back as a sequence: stretches of wikitext with templates rendered into them,
// alternating with the block templates that stand on their own.
const allTemplates = (wiki: string, opts: DocInfo) => {
  const roots = findNested(wiki)
  const sequence: SequenceItem[] = []
  // named: the <ref name=x> definitions seen, so a repeat defines nothing again
  const state = { templates: [], named: new Set<string>(), room: wiki.length * 4 + 10000 }
  const pushText = (str: string) => {
    if (str.trim() !== '') {
      sequence.push({ text: str })
    }
  }
  // step-into each root to parse it - they're in page order
  const replacements = roots.map((root) => evaluateNode(root, state, opts))
  if (roots.length === 0) {
    pushText(wiki)
    return { templates: state.templates, sequence }
  }
  let out = ''
  let cursor = 0
  let depth = 0
  for (let i = 0; i < roots.length; i += 1) {
    const at = roots[i].start
    const end = roots[i].end
    const between = wiki.slice(cursor, at)
    depth += tableDepth(between)
    const replacement = replacements[i]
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
    // a template that renders as nothing takes its glue punctuation with it
    const gap = (roots[i + 1]?.start ?? wiki.length) - end
    const fixed = glue(out + between, replacement, lookahead(wiki, roots, replacements, i), gap)
    cursor += fixed.skip
    out = fixed.before + fixed.replacement
  }
  pushText(out + wiki.slice(cursor))
  return { templates: state.templates, sequence }
}

export default allTemplates
