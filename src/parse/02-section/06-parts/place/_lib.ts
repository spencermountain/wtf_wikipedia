import attach from '../../../_lib/attach.ts'
import type { BlockData, TemplateData } from '../../../../types/index.ts'

type Span = { start: number; end: number; block: BlockData }

const isBlock = (value: unknown): value is BlockData => {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && typeof (value as any).wiki === 'string'
}

// the spans of blocks whose wikitext is cut, exactly and in order, from a text
const exactSpans = (text: string, blocks: BlockData[]) => {
  const spans: Span[] = []
  let cursor = 0
  blocks.forEach((block) => {
    const at = block.wiki ? text.indexOf(block.wiki, cursor) : -1
    if (at === -1) {
      return
    }
    spans.push({ start: at, end: at + block.wiki.length, block })
    cursor = at + block.wiki.length
  })
  return spans
}

// the block a record sits in: the one whose span holds its start. a record that rendered as
// nothing may sit right at a span's end
const spanAt = (spans: Span[], offset: number) => {
  return spans.find((span) => span.start <= offset && offset <= span.end)
}

// hand each record to the block at its offset, when there is one
const attachAll = (spans: Span[], records: TemplateData[], base: number) => {
  records.forEach((record) => {
    const found = spanAt(spans, record.span.start - base)
    if (found) {
      attach(found.block, record)
    }
  })
}

export { isBlock, exactSpans, spanAt, attachAll }
export type { Span }
