import Links from '../../03-paragraph/link/Links.ts'
import Images from '../../03-paragraph/image/Images.ts'
import { partJson } from '../../_lib/jsonSize.ts'
import type { TableData } from '../../../types/index.ts'
import Block from '../../Block/Block.ts'
import Blocks from '../../Block/Blocks.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'
import { toNumber, toDate, toPage, toPageOrText } from '../../_lib/values.ts'

const emptyCell = { text: '', wiki: '' }

class Table {
  #data: TableData

  constructor(data: TableData) {
    this.#data = data
  }

  get kind() {
    return 'table' as const
  }

  cells() {
    let arr = [...this.#data.headers]
    this.#data.rows.forEach((row) => {
      Object.values(row).forEach((cell) => {
        arr.push(cell)
      })
    })
    return Blocks.from(arr.map((cell) => new Block(cell)))
  }
  links() {
    return Links.from(this.cells().flatMap((block) => block.links()))
  }
  images() {
    return Images.from(this.cells().flatMap((block) => block.images()))
  }

  cols() {
    const row = this.#data.rows[0]
    return Object.keys(row || {})
  }
  headers() {
    return Blocks.from(this.#data.headers.map((header) => new Block(header)))
  }
  rows() {
    // simplify data into one string per cell
    return this.#data.rows.map((row) => {
      const result = {}
      Object.keys(row).forEach((key) => {
        result[key] = row[key].text || ''
      })
      // carry-over any row attributes, still hidden from key-iteration
      const attrs = (row as { _attrs?: string })._attrs
      if (attrs) {
        Object.defineProperty(result, '_attrs', { value: attrs, enumerable: false })
      }
      return result
    })
  }
  // one block per row, for the first column that exists
  get(input: string | string[]) {
    const cols = this.cols()
    const col = [input].flat().map(normalizeKey).find((c) => cols.includes(c))
    if (!col) {
      return Blocks.from([])
    }
    return Blocks.from(this.#data.rows.map((row) => new Block(row[col] || emptyCell)))
  }
  // sorta-typed accessors - one plain value per row, null where a cell has none
  getText(col: string | string[]) {
    return this.get(col).map((b) => b.text())
  }
  getNumber(col: string | string[]) {
    return this.get(col).map((b) => toNumber(b.text()))
  }
  getDate(col: string | string[]) {
    return this.get(col).map((b) => toDate(b.text()))
  }
  getPage(col: string | string[]) {
    return this.get(col).map((b) => toPage(b))
  }
  getPageOrText(col: string | string[]) {
    return this.get(col).map((b) => toPageOrText(b))
  }

  // return only the requested cols
  getRows(requested: string[] | string | object) {
    const rows = this.rows()
    if (!requested) {
      return rows
    }
    // ['foo', 'bar']
    if (Array.isArray(requested)) {
      const columns = requested.map((col) => normalizeKey(col))
      return rows.map((row) => columns.map((col) => row[col]))
    }
    // 'foo'
    if (typeof requested === 'string') {
      return rows.map((row) => row[normalizeKey(requested)])
    }
    // { foo:true, bar: true}
    if (typeof requested === 'object') {
      return rows.map((row) => {
        let result = {}
        Object.entries(requested).forEach(([key, val]) => {
          if (val) {
            let clean = normalizeKey(key)
            result[clean] = row[clean]
          }
        })
        return result
      })
    }
    return []
  }

  // { text, rows, headers } - rows and headers arrive at md
  json(size = 'lg') {
    const data = () => {
      const toJson = (b) => new Block(b).json(size)
      const rows = this.#data.rows.map((row) => {
        const out = {}
        Object.entries(row).forEach(([k, cell]) => {
          out[k] = toJson(cell)
        })
        return out
      })
      return { rows, headers: this.#data.headers.map(toJson) }
    }
    return partJson(this.text(), size, data, this.wikitext())
  }

  // header row, then one tab-separated line per row
  text() {
    const rows = this.#data.rows.map((row) => Object.values(row).map((cell: any) => cell.text).join('\t'))
    const headers = (this.#data.headers || []).map((h) => h.text).join('\t')
    if (headers !== '') {
      rows.unshift(headers)
    }
    return rows.join('\n')
  }
  wikitext() {
    return this.#data.wiki || ''
  }
}

export default Table
