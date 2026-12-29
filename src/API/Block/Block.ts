import type { BlockData } from '../../types/index.ts'
import { atLeast } from '../_lib/jsonSize.ts'
import Link from '../03-paragraph/link/Link.ts'
import Links from '../03-paragraph/link/Links.ts'

class Block {
  #data: BlockData
  constructor(data: BlockData) {
    this.#data = data
  }
  links() {
    const items = this.#data.links || []
    return Links.from(items.map((item) => new Link(item)))
  }
  bolds() {
    return this.#data.bolds || []
  }
  italics() {
    return this.#data.italics || []
  }
  text() {
    return this.#data.text || ''
  }
  // the value a template handler parsed, or null
  number() {
    return this.#data.number ?? null
  }
  json(size = 'lg'): any {
    const json = structuredClone(this.#data)
    if (size === 'xl') {
      return json
    }
    // links and formatting arrive at lg. a parsed number is data, and stays at every size
    if (!atLeast(size, 'lg')) {
      return json.number === undefined ? { text: json.text } : { text: json.text, number: json.number }
    }
    delete json.wiki
    json.links?.forEach((link) => {
      delete link.wiki
    })
    json.bolds?.forEach((span) => {
      delete span.wiki
    })
    json.italics?.forEach((span) => {
      delete span.wiki
    })
    return json
  }
  wikitext() {
    return this.#data.wiki || ''
  }
}

export default Block
