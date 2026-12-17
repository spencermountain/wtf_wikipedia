# wtf_wikipedia/schema

The shape of `doc.json(size)`, as data: a `CREATE TABLE` for each database and each size, a JSON Schema per size, and the neutral field definitions they are generated from.

No functions, no dependencies. Every export is a string or a plain object.

```js
import { duckdb, sqlite, postgres, jsonSchema, shapes } from 'wtf_wikipedia/schema'
```

### DuckDB

```js
await conn.run(duckdb.lg.table) // CREATE TABLE pages (...)

// load a newline-delimited file of doc.json('lg') objects
await conn.run(`INSERT INTO pages SELECT * FROM
  read_json('pages.jsonl', format = 'newline_delimited', columns = ${duckdb.lg.columns})`)

// or type a json string already in a table
await conn.run(`SELECT json_transform(json, '${duckdb.lg.structure}') FROM raw`)
```

### SQLite

Nested values are stored as json text, booleans as 0/1.

```js
import { DatabaseSync } from 'node:sqlite'
const db = new DatabaseSync('pages.db')
db.exec(sqlite.sm.table)
db.prepare(sqlite.sm.insert).run(...values) // INSERT INTO pages (...) VALUES (?, ...)
```

### Postgres

```js
await client.query(postgres.md.table) // JSONB for nested values, TEXT[] for string lists
```

### JSON Schema

A draft 2020-12 schema object per size, for any validator.

```js
ajv.validate(jsonSchema.xl, doc.json('xl'))
```

### The neutral shape

For writing your own generator.

```js
shapes.section.fields // [{ name: 'title', type: 'string', note: '...' }, { name: 'depth', type: 'int' }, ...]
sizes // ['xs', 'sm', 'md', 'lg', 'xl'] - each size is a superset of the last
```

## Layout

- `src/index.js` - the shape definitions. The only file to edit.
- `scripts/` - generators for each format. Not exported.
- `builds/` - generated: `duckdb/`, `sqlite/`, `postgres/`, `json-schema/` per size, and `index.js`, the data module that `wtf_wikipedia/schema` resolves to.

```sh
pnpm build   # regenerate builds/ from src/
pnpm test    # loads every fixture page into DuckDB and SQLite, validates against the JSON Schema
```
