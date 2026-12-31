import parseBlock from '../../block/index.ts'
import cleanText from './_lib/cleanText.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'

const columnKey = (headers, i) => {
  const h = headers[i]?.text || 'col' + (i + 1)
  return normalizeKey(h.slice(0, 2000))
}

// Key each parsed cell by its header, falling back to a column number.
const parseRow = function (arr, headers, opts) {
  let row = {}
  let reserved: Set<string> | null = null
  arr.forEach((str, i) => {
    let h = columnKey(headers, i)

    let s = parseBlock(str, opts)
    s.text = cleanText(s.text)
    // keep every cell when headers repeat or only differ inside parentheses
    if (Object.hasOwn(row, h)) {
      if (!reserved) {
        reserved = new Set(arr.map((_, j) => columnKey(headers, j)))
      }
      let end = h.length
      while (end > 0 && h[end - 1] === '_') {
        end -= 1
      }
      const base = h.slice(0, end)
      let n = 2
      while (reserved.has(base + '_' + n) || Object.hasOwn(row, base + '_' + n)) {
        n += 1
      }
      h = base + '_' + n
    }
    row[h] = s
  })
  // row attributes from the '|-' line, hidden from json/key-iteration
  if (arr.attrs) {
    Object.defineProperty(row, '_attrs', { value: arr.attrs, enumerable: false })
  }
  return row
}

export default parseRow
