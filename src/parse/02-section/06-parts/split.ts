import { isList } from '../../03-paragraph/01-lists/parse.ts'
import nested_find from '../../03-paragraph/02-images/nested_find.ts'
import { defaultWorld } from '../../../world/index.ts'

// walk a section's wikitext line-by-line and chop it into ordered parts,
// without parsing any of them. runs after templates and refs are gone, so
// the block-level shapes left are tables, lists, standalone images, and prose.
export interface PartChunk {
  kind: 'paragraph' | 'list' | 'image' | 'table' | 'rule'
  wiki: string
  // where it starts in the text it was cut from
  start: number
}

const tableOpen = /^\s*\{\|/
const tableClose = /^\s*\|\}/
const blank = /^[ \t]*\r?$/
// a horizontal rule, as mediawiki draws it: four or more dashes starting a line
const rule = /^-{4,}[ \t]*\r?$/
// Real sections have far fewer. Later tables stay in the text.
const maxTables = 500
// a caption may run over a few lines, but not many
const maxImageLines = 20

// pair-up '{|' and '|}' lines, so that an unclosed table can be treated as prose
const matchTables = function (lines: string[]) {
  const opens = new Set<number>()
  const closes = new Set<number>()
  const stack: number[] = []
  for (let i = 0; i < lines.length; i += 1) {
    if (tableOpen.test(lines[i])) {
      stack.push(i)
    } else if (tableClose.test(lines[i]) && stack.length > 0) {
      opens.add(stack.pop())
      closes.add(i)
    }
  }
  return { opens, closes }
}

// how many lines, from i, make up one standalone [[File:..]] - or 0
const grabImage = function (lines: string[], i: number, imgStart: RegExp) {
  if (!imgStart.test(lines[i])) {
    return 0
  }
  let str = ''
  for (let n = 1; n <= maxImageLines && i + n <= lines.length; n += 1) {
    str = lines.slice(i, i + n).join('\n').trim()
    const found = nested_find(str)
    if (found.length > 0) {
      // the whole thing must be one bracket pair
      return found.length === 1 && found[0] === str ? n : 0
    }
  }
  return 0
}

const splitParts = function (wiki: string) {
  const parts: PartChunk[] = []
  const lines = wiki.split('\n')
  const { opens, closes } = matchTables(lines)
  const imgStart = new RegExp('^\\s*\\[\\[\\s*' + defaultWorld._cached.fileReg.source, 'i')
  // where each line starts in the text
  const lineStart: number[] = []
  lines.reduce((at, line) => {
    lineStart.push(at)
    return at + line.length + 1
  }, 0)
  // prose lines being collected into the current paragraph, the line it began on, and its unclosed [[ brackets
  let block: string[] = []
  let blockAt = 0
  let depth = 0
  // open tables - only the innermost collects lines, so an outer table excludes its inner ones
  let tables: { lines: string[]; at: number }[] = []
  let found = 0

  const flushBlock = () => {
    const str = block.join('\n')
    if (str.trim() !== '') {
      parts.push({ kind: 'paragraph', wiki: str, start: blockAt })
    }
    block = []
    depth = 0
  }
  // a list template inside an image caption can leave blank lines within the [[File:..]]
  const pushLine = (line: string, i: number) => {
    if (block.length === 0) {
      blockAt = lineStart[i]
    }
    block.push(line)
    depth += (line.match(/\[\[/g) || []).length - (line.match(/\]\]/g) || []).length
  }
  const addTable = (table: { lines: string[]; at: number }) => {
    if (found < maxTables) {
      parts.push({ kind: 'table', wiki: table.lines.join('\n'), start: table.at })
      found += 1
      return
    }
    if (block.length === 0) {
      blockAt = table.at
    }
    block.push(...table.lines)
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (opens.has(i)) {
      flushBlock()
      tables.push({ lines: [line], at: lineStart[i] })
      continue
    }
    if (tables.length > 0) {
      tables[tables.length - 1].lines.push(line)
      if (closes.has(i)) {
        // inner tables close first, so they come before their parent
        addTable(tables.pop())
      }
      continue
    }
    if (blank.test(line)) {
      if (depth > 0 && block.length < maxImageLines) {
        pushLine(line, i)
        continue
      }
      flushBlock()
      continue
    }
    if (rule.test(line)) {
      flushBlock()
      parts.push({ kind: 'rule', wiki: line, start: lineStart[i] })
      continue
    }
    // a run of list lines is one list
    if (isList(line)) {
      flushBlock()
      let end = i
      while (end < lines.length && isList(lines[end])) {
        end += 1
      }
      parts.push({ kind: 'list', wiki: lines.slice(i, end).join('\n'), start: lineStart[i] })
      i = end - 1
      continue
    }
    // an image on its own line(s) is a block image
    const imgLines = grabImage(lines, i, imgStart)
    if (imgLines > 0) {
      flushBlock()
      parts.push({ kind: 'image', wiki: lines.slice(i, i + imgLines).join('\n'), start: lineStart[i] })
      i += imgLines - 1
      continue
    }
    pushLine(line, i)
  }
  flushBlock()
  return parts
}

export default splitParts
