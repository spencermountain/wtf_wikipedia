import parseBlock from '../../../block/index.ts'
import type { DocInfo } from '../../../../types/index.ts'

// Handlers work on argument wikitext and return strings, numbers, lists and nested objects.
// The data a template exposes is blocks: a string becomes a block, a number a block that also
// carries `number`. Blocks a handler built itself (they carry a 'wiki' key) are kept as they are.
const toBlock = (value, opts?: DocInfo) => {
  if (typeof value === 'string') {
    return parseBlock(value, opts)
  }
  if (typeof value === 'number') {
    return { text: String(value), wiki: String(value), number: value }
  }
  if (Array.isArray(value)) {
    return value.map((v) => toBlock(v, opts))
  }
  if (value && typeof value === 'object' && !Object.hasOwn(value, 'wiki')) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toBlock(v, opts)]))
  }
  return value
}

// positional params are collected as `list` for handlers, and published numbered from 1, as mediawiki names them.
// a param a handler named explicitly, like '1=', wins over the positional one
const numberPositional = (data) => {
  if (!Array.isArray(data.list)) {
    return data
  }
  const { list, ...rest } = data
  const numbered = {}
  list.forEach((value, i) => {
    numbered[String(i + 1)] = value
  })
  return { ...numbered, ...rest }
}

export { toBlock, numberPositional }
