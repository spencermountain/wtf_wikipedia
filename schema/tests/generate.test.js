import fs from 'node:fs'
import test from 'tape'
import { sizes, shapes } from '../src/index.js'
import { formats, columns, fields, indexModule } from '../scripts/_formats.js'
import duckdb from '../scripts/duckdb.js'
import sqlite from '../scripts/sqlite.js'
import postgres from '../scripts/postgres.js'
import built from '../builds/index.js'

// the files in builds/ are what the scripts derive from src/ now - run `pnpm build` in schema/ when this fails
test('generated files are current', (t) => {
  Object.entries(formats).forEach(([format, { ext, render }]) => {
    sizes.forEach((size) => {
      const file = new URL(`../builds/${format}/${size}.${ext}`, import.meta.url)
      t.equal(fs.readFileSync(file, 'utf8'), render(size), `schema/builds/${format}/${size}.${ext}`)
    })
  })
  t.equal(fs.readFileSync(new URL('../builds/index.js', import.meta.url), 'utf8'), indexModule(), 'schema/builds/index.js')
  t.end()
})

// the package exports data only: no function anywhere in it
test('the export is plain data', (t) => {
  const found = []
  const walk = (val, path) => {
    if (typeof val === 'function') {
      found.push(path)
    } else if (val && typeof val === 'object') {
      Object.entries(val).forEach(([k, v]) => walk(v, `${path}.${k}`))
    }
  }
  walk(built, 'schema')
  t.deepEqual(found, [], 'no functions in the export')
  t.deepEqual(Object.keys(built), ['sizes', 'sizeNotes', 'shapes', 'duckdb', 'sqlite', 'postgres', 'jsonSchema'], 'export keys')
  t.deepEqual(built.shapes, shapes, 'the shape is exported as-is')
  t.equal(built.duckdb.lg.table, duckdb.table('lg'), 'duckdb table matches the file')
  t.ok(built.sqlite.xs.insert.startsWith('INSERT INTO pages (title, pageID'), 'sqlite insert')
  t.equal(built.jsonSchema.md.title, "wtf_wikipedia doc.json('md')", 'json-schema by size')
  t.end()
})

test('sizes only add columns', (t) => {
  for (let i = 1; i < sizes.length; i += 1) {
    const [prev, next] = [columns(sizes[i - 1]), columns(sizes[i])]
    t.ok(prev.every((c) => next.includes(c)), `${sizes[i - 1]} ⊂ ${sizes[i]}`)
  }
  t.deepEqual(columns('xs'), ['title', 'pageID', 'description', 'intro', 'image', 'categories', 'redirect', 'isDisambiguation', 'isStub'], 'xs columns')
  t.equal(columns('xl').at(-1), 'wiki', 'wiki is last at xl')
  t.end()
})

test('every struct reference resolves', (t) => {
  const walk = (type, from) => {
    if (typeof type === 'string') {
      return
    }
    if (type.struct) {
      t.ok(shapes[type.struct], `${from} -> ${type.struct}`)
      return
    }
    const inner = type.list || type.map || type.json
    if (inner) {
      walk(inner, from)
    }
    ;(type.oneOf || []).forEach((o) => walk(o, from))
  }
  Object.entries(shapes).forEach(([name, shape]) => shape.fields.forEach((f) => walk(f.type, `${name}.${f.name}`)))
  t.end()
})

test('generators', (t) => {
  t.equal(fields('sm', 'section').map((f) => f.name).join(','), 'title,depth,index,order,paragraphs,lists,images,tables', 'section fields at sm')
  t.equal(duckdb.type({ list: { struct: 'span' } }, 'lg'), 'STRUCT(text VARCHAR, start INTEGER, "end" INTEGER)[]', 'duckdb type')
  t.equal(duckdb.type('bigint'), 'BIGINT', 'scalar')
  t.equal(sqlite.type({ list: 'string' }), 'TEXT', 'sqlite nested is text')
  t.equal(postgres.type({ list: 'string' }), 'TEXT[]', 'postgres string list is an array')
  t.equal(postgres.type({ list: { struct: 'section' } }), 'JSONB', 'postgres nested is jsonb')
  t.ok(duckdb.table('xs', { name: 'wiki' }).includes('CREATE TABLE wiki ('), 'table name')
  t.ok(duckdb.columns('xl').startsWith(`{"title": 'VARCHAR'`), 'read_json columns')
  const structure = JSON.parse(duckdb.structure('md'))
  t.deepEqual(structure.infobox, { template: 'VARCHAR', kind: 'VARCHAR', display: 'VARCHAR', text: 'VARCHAR', data: 'JSON' }, 'structure nests structs')
  t.deepEqual(structure.categories, ['VARCHAR'], 'structure lists')
  t.throws(() => duckdb.table('huge'), /unknown size/, 'unknown size throws')
  t.equal(sqlite.insert('xs'), 'INSERT INTO pages (title, pageID, description, intro, image, categories, redirect, isDisambiguation, isStub) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', 'insert')
  t.end()
})
