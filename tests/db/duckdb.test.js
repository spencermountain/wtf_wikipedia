import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DuckDBInstance } from '@duckdb/node-api'
import test from 'tape'
import wtf from '../lib/index.js'
import { allPages, readPage } from '../_examples/index.js'
import queries from './_queries.js'

// every cached page, as doc.json(size), must load into the shipped
// schema/builds/duckdb/<size>.sql table the way a user would: one json per line,
// read by duckdb. catches top-level keys and column types drifting from the
// schema. then the queries in _queries.js check the loaded rows look right.
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
const dir = mkdtempSync(join(tmpdir(), 'wtf-schema-'))

const schemaFor = (size) => readFileSync(new URL(`../../schema/builds/duckdb/${size}.sql`, import.meta.url), 'utf8')

const writeJsonl = (size) => {
  const lines = allPages.map((page) => JSON.stringify(wtf(readPage(page), { title: page }).json(size)))
  const file = join(dir, `${size}.jsonl`)
  writeFileSync(file, lines.join('\n') + '\n')
  return file
}

// duckdb hands back BIGINT as bigint
const scalar = (reader) => {
  const rows = reader.getRows()
  const val = rows.length ? rows[0][0] : null
  return typeof val === 'bigint' ? Number(val) : val
}

const check = (t, val, expect, name) => {
  if (typeof expect === 'function') {
    t.ok(expect(val), `${name}: ${JSON.stringify(val)}`)
    return
  }
  t.equal(val, expect, name)
}

// the table's own column types, as read_json's columns={...} argument. the schema drives
// parsing, so a JSON column stays the raw object and a missing struct key is null, where
// read_json_auto would infer one union struct for every part's data and null-fill it
const columnsOf = async (conn) => {
  const sql = `SELECT string_agg('"' || column_name || '": ' || '''' || data_type || '''', ', ' ORDER BY ordinal_position)
    FROM information_schema.columns WHERE table_name = 'pages'`
  return (await conn.runAndReadAll(sql)).getRows()[0][0]
}

const loadPages = async (size) => {
  const db = await DuckDBInstance.create(':memory:')
  const conn = await db.connect()
  await conn.run(schemaFor(size))
  const file = writeJsonl(size)
  const columns = await columnsOf(conn)
  await conn.run(`INSERT INTO pages SELECT * FROM read_json('${file}', format = 'newline_delimited', maximum_object_size = 50000000, columns = {${columns}})`)
  return { db, conn }
}

for (const size of sizes) {
  test(`duckdb schema: ${size}`, async (t) => {
    const { db, conn } = await loadPages(size)
    const count = scalar(await conn.runAndReadAll('SELECT count(*) FROM pages'))
    t.equal(count, allPages.length, `${allPages.length} pages loaded as ${size}`)
    // this size's queries, and every smaller size's
    const upTo = sizes.slice(0, sizes.indexOf(size) + 1)
    for (const q of upTo.flatMap((s) => queries[s])) {
      check(t, scalar(await conn.runAndReadAll(q.sql)), q.expect, q.name)
    }
    conn.closeSync()
    db.closeSync()
    t.end()
  })
}

test.onFinish(() => rmSync(dir, { recursive: true, force: true }))
