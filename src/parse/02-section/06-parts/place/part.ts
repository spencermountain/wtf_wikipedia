import placeInParagraph from './paragraph.ts'
import placeInTable from './table.ts'
import attach from '../../../_lib/attach.ts'
import { isBlock, exactSpans, attachAll, type Item } from './_lib.ts'
import type { PartData } from '../../../../types/index.ts'

// the wikitext a part was cut from its text run with, or null for one that was not cut from it
const partWiki = (part: PartData) => {
  if (part.kind === 'template') {
    return null
  }
  return part.data.wiki || null
}

// place the records that sit in a part, which starts at `base` in the section's rendered text
const placeInPart = (part: PartData, items: Item[], base: number) => {
  if (part.kind === 'paragraph') {
    placeInParagraph(part.data, items, base)
  } else if (part.kind === 'list') {
    attachAll(exactSpans(part.data.wiki, part.data.items), items, base)
  } else if (part.kind === 'table') {
    placeInTable(part.data, items, base)
  } else if (part.kind === 'image' && isBlock(part.data.caption)) {
    // a standalone image holds its records in its caption
    items.forEach((item) => attach(part.data.caption, item.record))
  }
}

export { partWiki, placeInPart }
