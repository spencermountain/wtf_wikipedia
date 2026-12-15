import splitParts from './split.ts'
import parseTable from '../05-tables/parse.ts'
import parseParagraph from '../../03-paragraph/index.ts'
import { grabList } from '../../03-paragraph/01-lists/parse.ts'
import parseImgString from '../../03-paragraph/02-images/parse.ts'
import type { DocInfo, SectionData, PartData } from '../../../types/index.ts'

// chop the section into ordered parts, then hand each one to its own parser.
// a chunk that fails its parser falls back to being a paragraph.
const parseParts = function (section: SectionData, opts?: DocInfo) {
  const parts: PartData[] = []
  splitParts(section.remaining).forEach((chunk) => {
    if (chunk.kind === 'table') {
      const { headers, rows } = parseTable(chunk.wiki, opts)
      // table markup with no rows is dropped, rather than leaking into prose
      if (rows && rows.length > 0) {
        parts.push({ kind: 'table', data: { wiki: chunk.wiki, rows, headers } })
      }
      return
    }
    if (chunk.kind === 'list') {
      // a bullet whose template or ref was stripped leaves an empty item. a list of only those is dropped
      const items = grabList(chunk.wiki.split('\n'), 0, opts).filter((s) => s.text !== '')
      if (items.length > 0) {
        parts.push({ kind: 'list', data: { items, wiki: chunk.wiki } })
      }
      return
    }
    if (chunk.kind === 'image') {
      const image = parseImgString(chunk.wiki, opts)
      if (image) {
        parts.push({ kind: 'image', data: image })
        return
      }
    }
    parts.push({ kind: 'paragraph', data: parseParagraph(chunk.wiki, opts) })
  })
  section.parts = parts
  return section
}

export default parseParts
