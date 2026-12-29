import type { BlockData, ReferenceData } from '../../types/index.ts'
import blockJson from '../_lib/blockJson.ts'
import Link from '../03-paragraph/link/Link.ts'
import Links from '../03-paragraph/link/Links.ts'
import Image from '../03-paragraph/image/Image.ts'
import Images from '../03-paragraph/image/Images.ts'
import registry from './_records.ts'

class Block {
  #data: BlockData
  constructor(data: BlockData) {
    this.#data = data
  }
  links() {
    const items = this.#data.links || []
    return Links.from(items.map((item) => new Link(item)))
  }
  // inline [[File:..]] images, removed from the text. the lang-specific url needs the section's info
  images() {
    const items = this.#data.images || []
    return Images.from(items.map((item) => new Image(item)))
  }
  // the templates that sit in this text, in order - a sentence's, a list item's, a table cell's, or a field's
  templates() {
    const items = (this.#data.templates || []).filter((t) => !t.format)
    return registry.Templates.from(items.map((item) => new registry.Template(item)))
  }
  // the references that sit in this text, in order
  references() {
    const items = (this.#data.templates || []).filter((t): t is ReferenceData => Boolean(t.format))
    return registry.References.from(items.map((item) => new registry.Reference(item)))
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
  // links, formatting and images arrive at lg. a parsed number is data, and stays at every size
  json(size = 'lg'): any {
    const json = blockJson(this.#data, size)
    if (json.images && size !== 'xl') {
      json.images = this.images().map((image) => image.json(size))
    }
    return json
  }
  wikitext() {
    return this.#data.wiki || ''
  }
}

export default Block
