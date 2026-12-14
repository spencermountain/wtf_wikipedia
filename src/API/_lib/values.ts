import { defaultWorld } from '../../world/index.ts'
import type Block from '../Block/Block.ts'

// a sorta-typed layer over wikitext values, shared by Infobox, Table, List and Template.
// the parsers live on the world, so plugins can swap them for other languages

const toNumber = (text = '') => defaultWorld.parsers.number(text)

const toDate = (text = '') => defaultWorld.parsers.date(text)

// title of the first link to a page on this wiki - never an external or interwiki link
const toPage = (block?: Block) => {
  const link = block?.links().find((l) => l.type() === 'internal')
  return link ? link.page() : null
}

// the linked page if there is one, otherwise the plain text - for spouses without an article
const toPageOrText = (block?: Block) => {
  if (!block) {
    return null
  }
  return toPage(block) ?? block.text()
}

export { toNumber, toDate, toPage, toPageOrText }
