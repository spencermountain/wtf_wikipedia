import parseBlock from '../../../block/index.ts'
import type { DocInfo } from '../../../../types/index.ts'

// Handlers work on argument wikitext; the data a template exposes is plain text.
// Blocks a handler built itself (they carry a 'wiki' key) are kept as they are.
const toText = (value, opts?: DocInfo) => {
  if (typeof value === 'string') {
    return parseBlock(value, opts).text
  }
  if (Array.isArray(value)) {
    return value.map((v) => toText(v, opts))
  }
  if (value && typeof value === 'object' && !Object.hasOwn(value, 'wiki')) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toText(v, opts)]))
  }
  return value
}

export default toText
