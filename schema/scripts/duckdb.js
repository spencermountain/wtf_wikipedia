import { sizeNotes } from '../src/index.js'
import { normalize, fieldsAt, kindOf, quote, pad } from './_lib.js'

const scalars = { string: 'VARCHAR', int: 'INTEGER', bigint: 'BIGINT', double: 'DOUBLE', bool: 'BOOLEAN' }

// a duckdb type for a shape type, on one line. structs are written out in full
const type = (t, size = 'lg') => {
  size = normalize(size)
  const kind = kindOf(t)
  if (scalars[kind]) {
    return scalars[kind]
  }
  if (kind === 'list') {
    return `${type(t.list, size)}[]`
  }
  if (kind === 'struct') {
    const inner = fieldsAt(t.struct, size).map((f) => `${quote(f.name)} ${type(f.type, size)}`)
    return `STRUCT(${inner.join(', ')})`
  }
  // map, json, oneOf: opaque
  return 'JSON'
}

// does a struct hold another struct or list? then it gets one field per line
const isDeep = (name, size) => fieldsAt(name, size).some((f) => ['list', 'struct'].includes(kindOf(f.type)))

// the struct behind a type, if it is a struct or a list of one
const structOf = (t) => {
  const kind = kindOf(t)
  if (kind === 'struct') {
    return t.struct
  }
  if (kind === 'list' && kindOf(t.list) === 'struct') {
    return t.list.struct
  }
  return null
}

// lines of `  name TYPE` with a trailing comment, commas on every line but the last
const columnLines = (fields, size, indent) => {
  const all = fields.map((f) => {
    const name = structOf(f.type)
    // a deep struct gets its fields on their own lines
    if (name && isDeep(name, size)) {
      const suffix = kindOf(f.type) === 'list' ? ')[]' : ')'
      const inner = columnLines(fieldsAt(name, size), size, indent + '  ')
      return { lines: [`${indent}${quote(f.name)} STRUCT(`, ...inner, `${indent}${suffix}`], note: f.note }
    }
    return { lines: [`${indent}${quote(f.name)} ${type(f.type, size)}`], note: f.note }
  })
  return all.flatMap((col, i) => {
    const lines = [...col.lines]
    const last = lines.length - 1
    if (i < all.length - 1) {
      lines[last] += ','
    }
    if (col.note) {
      lines[0] = pad(lines[0], 42) + `-- ${col.note}`
    }
    return lines
  })
}

// the json_transform / from_json structure, as the object duckdb wants: {"a": "VARCHAR", "b": ["BIGINT"]}
const structureOf = (t, size) => {
  const kind = kindOf(t)
  if (scalars[kind]) {
    return scalars[kind]
  }
  if (kind === 'list') {
    return [structureOf(t.list, size)]
  }
  if (kind === 'struct') {
    const out = {}
    fieldsAt(t.struct, size).forEach((f) => {
      out[f.name] = structureOf(f.type, size)
    })
    return out
  }
  return 'JSON'
}

// a json string, for json_transform(json, '...') or from_json(json, '...')
const structure = (size = 'lg') => JSON.stringify(structureOf({ struct: 'page' }, normalize(size)))

// the columns = {...} argument of read_json, so the schema drives parsing instead of inference
const columns = (size = 'lg') => {
  size = normalize(size)
  const arr = fieldsAt('page', size).map((f) => `"${f.name}": '${type(f.type, size)}'`)
  return `{${arr.join(', ')}}`
}

// CREATE TABLE for one size
const table = (size = 'lg', options = {}) => {
  size = normalize(size)
  const name = options.name || 'pages'
  const lines = columnLines(fieldsAt('page', size), size, '  ')
  const header = `-- wtf_wikipedia doc.json('${size}') in DuckDB: one page per row.\n-- ${sizeNotes[size]}`
  return `${header}\n\nCREATE TABLE ${name} (\n${lines.join('\n')}\n);\n`
}

export default { type, table, columns, structure }
