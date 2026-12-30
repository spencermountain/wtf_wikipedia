import { isBlock, exactSpans, attachAll, type Span, type Item } from './_lib.ts'
import type { TableData } from '../../../../types/index.ts'

// the cells of a table, in page order: its headers, then each row's cells
const tableCells = (table: TableData) => {
  const cells = [...(table.headers || [])]
  table.rows.forEach((row) => {
    Object.values(row).forEach((cell) => {
      if (isBlock(cell)) {
        cells.push(cell)
      }
    })
  })
  return cells
}

// place records into a table's cells. a cell's wikitext is cut from the table's, so the cells are found in order
const placeInTable = (table: TableData, items: Item[], base: number) => {
  const spans: Span[] = exactSpans(table.wiki, tableCells(table))
  attachAll(spans, items, base)
}

export default placeInTable
