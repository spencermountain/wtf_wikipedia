import Links from '../link/Links.ts'
import type { ListData } from '../../../types/index.ts'
import Block from '../../Block/Block.ts'
import Blocks from '../../Block/Blocks.ts'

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

  json(format = 'lg') {
    if (format === 'xl') {
      return structuredClone(this.#data)
    }
    return { items: this.items().map((b) => b.json(format)) }
  }

  text() {
    const items = this.#data.items
    return items
      .map((s) => {
        let str = s.text
        return ' * ' + str
      })
      .join('\n')
  }

  wikitext() {
    return this.#data.wiki || ''
  }
}

export default List
