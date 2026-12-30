import { partWiki, placeInPart } from './part.ts'
import attach from '../../../_lib/attach.ts'
import { isBlock, type Item } from './_lib.ts'
import { normalizeKey } from '../../../../_lib/helpers.ts'
import type { SectionData, TemplateData, PartData, Placement } from '../../../../types/index.ts'

type Placed = { start: number; end: number; part: PartData }

// a nested template sits in a parameter of its parent: attach it to that parameter's block, when there is one
const placeInField = (record: TemplateData, placement: Placement) => {
  const data = placement.parent?.data
  if (!data || !placement.field) {
    return
  }
  const value = data[placement.field] ?? data[normalizeKey(placement.field)]
  if (isBlock(value)) {
    attach(value, record)
  }
}

// tables nest, and an inner one is listed before the one around it - how many steps back to look
const maxDepth = 20

// the part an offset sits in: the last one starting at or before it that reaches it. one that rendered
// as nothing may sit right at a part's end
const partAt = (placed: Placed[], offset: number) => {
  let lo = 0
  let hi = placed.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (placed[mid].start <= offset) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  for (let i = lo - 1; i >= 0 && i >= lo - maxDepth; i -= 1) {
    if (offset <= placed[i].end) {
      return placed[i]
    }
  }
  return undefined
}

// hand each root record to the part it sits in, by its place in the section's rendered text
const placeRoots = (section: SectionData, starts: (number | null)[], roots: Item[]) => {
  const placed: Placed[] = []
  section.parts.forEach((part, i) => {
    const wiki = partWiki(part)
    if (starts[i] !== null && wiki) {
      placed.push({ start: starts[i], end: starts[i] + wiki.length, part })
    }
  })
  placed.sort((a, b) => a.start - b.start)
  // the records of each part, in order
  const groups = new Map<Placed, Item[]>()
  roots.forEach((item) => {
    const found = partAt(placed, item.start)
    if (found) {
      const group = groups.get(found)
      if (group) {
        group.push(item)
      } else {
        groups.set(found, [item])
      }
    }
  })
  groups.forEach((items, found) => placeInPart(found.part, items, found.start))
}

// find the block of text each template and reference sits in: a sentence, list item, table cell, caption,
// or a parameter of the template around it. the section still owns every record; this only says where each sits
const placeTemplates = (section: SectionData, starts: (number | null)[]) => {
  const placements = section.placements || new Map<TemplateData, Placement>()
  const records = Array.from(new Set([...section.templates, ...section.references]))
  const roots: Item[] = []
  records.forEach((record) => {
    const placement = placements.get(record)
    if (!placement) {
      return
    }
    if (placement.parent) {
      placeInField(record, placement)
    } else if (!record.block) {
      // a heading's references already sit in the title
      roots.push({ record, start: placement.start })
    }
  })
  if (roots.length > 0) {
    roots.sort((a, b) => a.start - b.start)
    placeRoots(section, starts, roots)
  }
  return section
}

export default placeTemplates
