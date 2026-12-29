import test from 'tape'
import { sizes, sqlite } from '../builds/index.js'
import { pagesAs, allPages } from './_lib.js'

// node:sqlite ships with node >= 22.5. every cached page goes into the sqlite table the way a user would
const { DatabaseSync } = await import('node:sqlite').catch(() => ({}))

// the bound values for sqlite.insert: bools to 0/1, nested values as json text, in column order
const columnsOf = (insert) => insert.slice(insert.indexOf('(') + 1, insert.indexOf(')')).split(', ')
const toRow = (json, insert) =>
  columnsOf(insert).map((col) => {
    const val = json[col]
    if (val === null || val === undefined) {
      return null
    }
    if (typeof val === 'boolean') {
      return val ? 1 : 0
    }
    return typeof val === 'object' ? JSON.stringify(val) : val
  })

const load = (size) => {
  const db = new DatabaseSync(':memory:')
  db.exec(sqlite[size].table)
  const stmt = db.prepare(sqlite[size].insert)
  pagesAs(size).forEach((json) => stmt.run(...toRow(json, sqlite[size].insert)))
  return db
}

const one = (db, sql) => Object.values(db.prepare(sql).get())[0]

sizes.forEach((size) => {
  test(`sqlite schema: ${size}`, { skip: !DatabaseSync && 'node:sqlite not available' }, (t) => {
    const db = load(size)
    t.equal(one(db, 'SELECT count(*) FROM pages'), allPages.length, `${allPages.length} pages loaded`)
    t.equal(one(db, `SELECT redirect FROM pages WHERE title = 'Redirect'`), 'Toronto', 'redirect target')
    t.equal(one(db, `SELECT isDisambiguation FROM pages WHERE title = 'Barry'`), 1, 'bool as 1')
    t.ok(one(db, `SELECT json_array_length(categories) FROM pages WHERE title = 'Radiohead'`) > 5, 'categories is a json array')
    if (size !== 'xs') {
      t.equal(one(db, `SELECT json_extract(infobox, '$.template') FROM pages WHERE title = 'Radiohead'`), 'Infobox musical artist', 'infobox json')
      t.equal(one(db, `SELECT json_extract(sections, '$[0].title') FROM pages WHERE title = 'Radiohead'`), '', 'lead section')
      const missing = one(db, `SELECT count(*) FROM pages, json_each(sections) AS s, json_each(s.value, '$.paragraphs') AS p WHERE json_extract(p.value, '$.order') IS NULL`)
      t.equal(missing, 0, 'every paragraph has its order')
      const first = one(db, `SELECT count(*) FROM pages, json_each(sections) AS s, json_each(s.value, '$.tables') AS tb WHERE json_extract(tb.value, '$.order') = 0`)
      t.ok(first > 0, 'a table can be the first part')
    }
    if (size === 'xl') {
      t.equal(one(db, `SELECT count(*) FROM pages WHERE wiki IS NULL OR wiki = ''`), 0, 'page wiki')
    }
    db.close()
    t.end()
  })
})
