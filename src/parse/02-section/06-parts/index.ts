import splitParts, { type PartChunk } from './split.ts'
import parseTable from '../05-tables/parse.ts'
import parseParagraph from '../../03-paragraph/index.ts'
import { grabList } from '../../03-paragraph/01-lists/parse.ts'
import parseImgString from '../../03-paragraph/02-images/parse.ts'
import placeTemplates from './place/index.ts'
import type { DocInfo, SectionData, PartData, TemplateData } from '../../../types/index.ts'

// a '----' line is kept as a template, like the other literals
const horizontalRule = (wiki: string): TemplateData => {
  return { template: 'horizontal-rule', kind: 'literal', display: 'block', text: '', data: null, wiki }
}

// parse one chunk of a text run into a part - null when there is nothing to keep.
// a chunk that fails its parser falls back to being a paragraph.
const parseChunk = (chunk: PartChunk, section: SectionData, opts?: DocInfo): PartData | null => {
  if (chunk.kind === 'table') {
    const { headers, rows } = parseTable(chunk.wiki, opts)
    // table markup with no rows is dropped, rather than leaking into prose
    if (rows && rows.length > 0) {
      return { kind: 'table', data: { wiki: chunk.wiki, rows, headers } }
    }
    return null
  }
  if (chunk.kind === 'list') {
    // a bullet whose template or ref was stripped leaves an empty item. a list of only those is dropped.
    // an item that was only an image keeps its image
    const items = grabList(chunk.wiki.split('\n'), 0, opts).filter((s) => s.text !== '' || s.images)
    if (items.length > 0) {
      return { kind: 'list', data: { items, wiki: chunk.wiki } }
    }
    return null
  }
  if (chunk.kind === 'rule') {
    const data = horizontalRule(chunk.wiki)
    section.templates.push(data)
    return { kind: 'template', data }
  }
  if (chunk.kind === 'image') {
    const image = parseImgString(chunk.wiki, opts)
    if (image) {
      return { kind: 'image', data: image }
    }
  }
  return { kind: 'paragraph', data: parseParagraph(chunk.wiki, opts) }
}

// walk the section's sequence: each stretch of text is chopped into ordered parts, and each one handed to
// its own parser. a block template in the sequence is already parsed, and becomes a part as it is.
const parseParts = function (section: SectionData, opts?: DocInfo) {
  const parts: PartData[] = []
  // where each part starts in the section's rendered text - null for a block template, which takes no room
  const starts: (number | null)[] = []
  let base = 0
  const sequence = section.sequence || [{ text: section.remaining || '' }]
  sequence.forEach((item) => {
    if (item.template) {
      parts.push({ kind: 'template', data: item.template })
      starts.push(null)
      return
    }
    splitParts(item.text).forEach((chunk) => {
      const part = parseChunk(chunk, section, opts)
      if (part) {
        parts.push(part)
        starts.push(base + chunk.start)
      }
    })
    base += item.text.length
  })
  section.parts = parts
  // the templates and references sit in these parts
  placeTemplates(section, starts)
  return section
}

export default parseParts
