import Links from '../../03-paragraph/link/Links.ts'
import templateJson from '../../_lib/templateJson.ts'
import { isBlock, dataLinks } from '../../_lib/templateData.ts'
import Block from '../../Block/Block.ts'
import Blocks from '../../Block/Blocks.ts'
import type { TemplateData } from '../../../types/index.ts'
import Link from '../../03-paragraph/link/Link.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'
import { toNumber, toDate, toPage, toPageOrText } from '../../_lib/values.ts'

class Template {
  #data: TemplateData

  constructor(data: TemplateData) {
    this.#data = data
  }
  get type() {
    return this.#data.kind || this.#data.template.toLowerCase().replace(/_/g, ' ')
  }
  get kind() {
    return this.#data.kind
  }
  // 'block', 'inline' or 'none' - how the template sits on the page
  get display() {
    return this.#data.display
  }
  text() {
    return this.#data.text
  }
  // every link in the template's params
  links() {
    return Links.from(dataLinks(this.#data.data).map((link) => new Link(link)))
  }

  // a param as a Block - the first key that exists, when given several. positional params are '1', '2', ...
  get(key: string | string[]) {
    const data = this.#data.data || {}
    for (const k of [key].flat()) {
      const value = data[k] ?? data[normalizeKey(k)]
      const block = Array.isArray(value) ? value[0] : value
      if (isBlock(block)) {
        return new Block(block)
      }
    }
    return undefined
  }

  // the positional params - '1', '2', … in order, as Blocks. integer keys already enumerate in numeric order
  list() {
    const data = this.#data.data || {}
    const values = Object.keys(data)
      .filter((k) => /^[0-9]+$/.test(k))
      .flatMap((k) => [data[k]].flat())
    return Blocks.from(values.filter(isBlock).map((b) => new Block(b)))
  }

  // sorta-typed accessors - plain values instead of a Block, null when missing
  getText(key: string | string[]) {
    return this.get(key)?.text() ?? null
  }
  // the number the handler parsed, else one read from the text
  getNumber(key: string | string[]) {
    const block = this.get(key)
    return block?.number() ?? toNumber(block?.text() || '')
  }
  getDate(key: string | string[]) {
    return toDate(this.getText(key) || '')
  }
  getPage(key: string | string[]) {
    return toPage(this.get(key))
  }
  getPageOrText(key: string | string[]) {
    return toPageOrText(this.get(key))
  }
  // the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone
  sentence() {
    return this.#data.block ? new Block(this.#data.block) : null
  }
  // the parameter of the enclosing template this sits in - positional ones by number - or null at the top level
  field() {
    return this.#data.field ?? null
  }
  json(size = 'lg') {
    return templateJson(this.#data, size)
  }
  wikitext() {
    return this.#data.wiki
  }
  static empty() {
    return new Template({ template: '', kind: null, display: 'inline', wiki: '', text: '', data: {} })
  }
}

export default Template
