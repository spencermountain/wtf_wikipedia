import { sizeNotes } from '../src/index.js'
import { normalize, fieldsAt, kindOf, quote, pad } from './_lib.js'

// sqlite has no bool, list or struct: nested values are json text
const scalars = { string: 'TEXT', int: 'INTEGER', bigint: 'INTEGER', double: 'REAL', bool: 'INTEGER' }

const type = (t) => scalars[kindOf(t)] || 'TEXT'

// what the column holds, for the comment
const holds = (t) => {
  const kind = kindOf(t)
  if (kind === 'bool') {
    return '0 or 1'
  }
  if (['list', 'struct', 'map', 'json'].includes(kind)) {
    return 'json'
  }
  return ''
}

// CREATE TABLE for one size. json columns get a CHECK so bad rows fail early
const table = (size = 'lg', options = {}) => {
  size = normalize(size)
  const name = options.name || 'pages'
  const fields = fieldsAt('page', size)
  const lines = fields.map((f, i) => {
    let col = `  ${quote(f.name)} ${type(f.type)}`
    if (holds(f.type) === 'json') {
      col += ` CHECK (${quote(f.name)} IS NULL OR json_valid(${quote(f.name)}))`
    }
    if (i < fields.length - 1) {
      col += ','
    }
    const note = [holds(f.type), f.note].filter(Boolean).join(' - ')
    return note ? pad(col, 42) + `-- ${note}` : col
  })
  const header = `-- wtf_wikipedia doc.json('${size}') in SQLite: one page per row.\n-- ${sizeNotes[size]}\n-- nested values are json text: use json_extract(sections, '$[0].title') or the json_each table function.`
  return `${header}\n\nCREATE TABLE ${name} (\n${lines.join('\n')}\n);\n`
}

// a parameterized INSERT for one size, in column order. bind bools as 0/1 and nested values as JSON text
const insert = (size = 'lg', options = {}) => {
  const names = fieldsAt('page', normalize(size)).map((f) => quote(f.name))
  return `INSERT INTO ${options.name || 'pages'} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`
}

export default { type, table, insert }
