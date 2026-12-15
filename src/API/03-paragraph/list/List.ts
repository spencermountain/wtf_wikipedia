import Links from '../link/Links.ts'
import { partJson } from '../../_lib/jsonSize.ts'
import { normalizeText, type TextOptions } from '../../_lib/textOptions.ts'
import type { ListData } from '../../../types/index.ts'
import Block from '../../Block/Block.ts'
import Blocks from '../../Block/Blocks.ts'
import { toNumber, toDate, toPage, toPageOrText } from '../../_lib/values.ts'

class List {
  #data: ListData

  constructor(data: ListData) {
    this.#data = data
  }

  get kind() {
    return 'list' as const
  }

  lines() {
    return this.items()
  }
  items() {
    return Blocks.from(this.#data.items.map((item) => new Block(item)))
  }

  links() {
    return Links.from(this.items().flatMap((block) => block.links()))
  }

  // sorta-typed accessors - one plain value per item, null where an item has none
  getText() {
    return this.items().map((b) => b.text())
  }
  getNumber() {
    return this.items().map((b) => toNumber(b.text()))
  }
  getDate() {
    return this.items().map((b) => toDate(b.text()))
  }
  getPage() {
    return this.items().map((b) => toPage(b))
  }
  getPageOrText() {
    return this.items().map((b) => toPageOrText(b))
  }

  // { kind, text, data } - like every section part. data arrives at md
  json(size = 'lg') {
    const data = () => ({ items: this.items().map((b) => b.json(size)) })
    return partJson('list', this.text(), size, data, this.wikitext())
  }

  // 'bare' is one item per line, 'full' keeps the bullets and numbering
  text(options?: TextOptions) {
    const items = this.#data.items
    if (normalizeText(options).lists === 'bare') {
      return items.map((s) => s.text.replace(/^\d+\) /, '')).join('\n')
    }
    return items
      .map((s) => {
        // numbered items already carry their '1) ' marker from the parser
        if (/^\d+\) /.test(s.text)) {
          return ' ' + s.text
        }
        return ' * ' + s.text
      })
      .join('\n')
  }

  wikitext() {
    return this.#data.wiki || ''
  }
}

export default List
