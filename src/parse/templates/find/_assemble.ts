import trimResidue from './_residue.ts'
import type { NestedNode } from '../types.ts'
import type { TemplateData, Placement } from '../../../types/index.ts'

// where a node's rendered text sits in the text being built
type Span = { start: number; end: number }

// a ref's space is wanted between these: not after an opener or a space, not before a space, a separator or a closer
const leftOf = /[^\s([{（［]$/u
const rightOf = /^[^\s,;:.)\]}，、；：）］]/u

// residue trimming only looks this far ahead
const window = 100

// the text that follows child i, with the children after it already rendered - so that residue trimming
// sees what will be there, not the raw templates and refs still to be evaluated. only as far as it looks
const lookahead = (body: string, children: NestedNode[], replacements: string[], i: number) => {
  let str = ''
  for (let j = i; j < children.length && str.length < window; j += 1) {
    const next = children[j + 1]
    str += body.slice(children[j].end, next ? next.start : body.length)
    if (next) {
      str += replacements[j + 1]
    }
  }
  return str.slice(0, window)
}

// a template that renders as nothing takes its glue punctuation with it. a ref renders as a space, so that
// the words on either side stay apart - but not where the text already keeps them apart.
// gap: how far the raw text runs before the next child, which the skip may not cross
const glue = (before: string, replacement: string, after: string, gap: number) => {
  if (replacement !== '' && replacement !== ' ') {
    return { before, replacement, skip: 0 }
  }
  const trimmed = trimResidue(before, after)
  const skip = Math.min(trimmed.skip, gap)
  const spaced = replacement === ' ' && leftOf.test(trimmed.before) && rightOf.test(after.slice(skip))
  return { before: trimmed.before, replacement: spaced ? ' ' : '', skip }
}

// residue trimming cut the text back to limit: a span that ran past it is cut back too
const clamp = (spans: Span[], limit: number) => {
  for (let i = spans.length - 1; i >= 0 && spans[i].end > limit; i -= 1) {
    spans[i].start = Math.min(spans[i].start, limit)
    spans[i].end = limit
  }
}

// note where a node's records sit, and the template they are nested in - kept apart from the records, for the placer
const place = (
  placements: Map<TemplateData, Placement>,
  records: TemplateData[] | undefined,
  span: Span,
  parent?: TemplateData,
  field?: string
) => {
  ;(records || []).forEach((record) => {
    const placement: Placement = { start: span.start, end: span.end }
    if (parent) {
      placement.parent = parent
    }
    if (field) {
      placement.field = field
    }
    placements.set(record, placement)
  })
}

// render the children into a body, in page order. returns the body, and where each child's text sits in it
const assemble = (body: string, children: NestedNode[], replacements: string[]) => {
  const spans: Span[] = []
  if (children.length === 0) {
    return { body, spans }
  }
  let out = ''
  let cursor = 0
  children.forEach((child, i) => {
    const gap = (children[i + 1]?.start ?? body.length) - child.end
    const before = out + body.slice(cursor, child.start)
    const fixed = glue(before, replacements[i], lookahead(body, children, replacements, i), gap)
    if (fixed.before.length < before.length) {
      clamp(spans, fixed.before.length)
    }
    spans.push({ start: fixed.before.length, end: fixed.before.length + fixed.replacement.length })
    cursor = child.end + fixed.skip
    out = fixed.before + fixed.replacement
  })
  return { body: out + body.slice(cursor), spans }
}

export { lookahead, glue, clamp, place }
export type { Span }
export default assemble
