import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'tape'
import { sizes, duckdb } from '../builds/index.js'
import { pagesAs, allPages } from './_lib.js'

// duckdb is a devDependency of the main package. the exported table, columns and structure must load every
// cached page the way a user would, with the schema driving parsing rather than read_json_auto's inference
const { DuckDBInstance } = await import('@duckdb/node-api').catch(() => ({}))
const dir = mkdtempSync(join(tmpdir(), 'wtf-schema-'))

const scalar = async (conn, sql) => {
  const val = (await conn.runAndReadAll(sql)).getRows()[0][0]
  return typeof val === 'bigint' ? Number(val) : val
}

sizes.forEach((size) => {
  test(`duckdb schema: ${size}`, { skip: !DuckDBInstance && '@duckdb/node-api not available' }, async (t) => {
    const file = join(dir, `${size}.jsonl`)
    writeFileSync(file, pagesAs(size).map((json) => JSON.stringify(json)).join('\n') + '\n')
    const db = await DuckDBInstance.create(':memory:')
    const conn = await db.connect()
    await conn.run(duckdb[size].table)
    const read = `read_json('${file}', format = 'newline_delimited', maximum_object_size = 50000000, columns = ${duckdb[size].columns})`
    await conn.run(`INSERT INTO pages SELECT * FROM ${read}`)
    t.equal(await scalar(conn, 'SELECT count(*) FROM pages'), allPages.length, `${allPages.length} pages loaded via columns`)
    // the same pages, parsed from a json column with the structure string
    await conn.run(`CREATE TABLE raw AS SELECT json FROM read_json_objects('${file}', format = 'newline_delimited', maximum_object_size = 50000000)`)
    const typed = `SELECT json_transform(json, '${duckdb[size].structure}') AS page FROM raw`
    t.equal(await scalar(conn, `SELECT count(*) FROM (${typed}) WHERE page.title IS NOT NULL`), allPages.length, 'structure parses every page')
    if (size !== 'xs') {
      t.equal(await scalar(conn, `SELECT page.sections[1].title FROM (${typed}) WHERE page.title = 'Radiohead'`), '', 'lead section via structure')
    }
    conn.closeSync()
    db.closeSync()
    t.end()
  })
})

test.onFinish(() => rmSync(dir, { recursive: true, force: true }))
