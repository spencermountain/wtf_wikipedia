import { sizeNotes } from '../src/index.js'
import { normalize, fieldsAt, kindOf, reserved, pad } from './_lib.js'

const scalars = { string: 'TEXT', int: 'INTEGER', bigint: 'BIGINT', double: 'DOUBLE PRECISION', bool: 'BOOLEAN' }

// lists of strings are native arrays. everything else nested is jsonb
const type = (t) => {
  const kind = kindOf(t)
  if (scalars[kind]) {
    return scalars[kind]
  }
  if (kind === 'list' && kindOf(t.list) === 'string') {
    return 'TEXT[]'
  }
  return 'JSONB'
}

// postgres folds unquoted names to lowercase: keep pageID as pageID
const quote = (name) => (/[A-Z]/.test(name) || reserved.has(name) ? `"${name}"` : name)

// CREATE TABLE for one size
const table = (size = 'lg', options = {}) => {
  size = normalize(size)
  const name = options.name || 'pages'
  const fields = fieldsAt('page', size)
  const lines = fields.map((f, i) => {
    const col = `  ${quote(f.name)} ${type(f.type)}` + (i < fields.length - 1 ? ',' : '')
    return f.note ? pad(col, 42) + `-- ${f.note}` : col
  })
  const header = `-- wtf_wikipedia doc.json('${size}') in Postgres: one page per row.\n-- ${sizeNotes[size]}\n-- camelCase columns are quoted: SELECT "pageID", sections->0->>'title' FROM pages`
  return `${header}\n\nCREATE TABLE ${name} (\n${lines.join('\n')}\n);\n`
}

export default { type, table, quote }
