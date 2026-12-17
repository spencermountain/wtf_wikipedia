/** the json output sizes, smallest first */
export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** a database-neutral type: a scalar name, or a wrapper of another type */
export type ShapeType =
  | 'string'
  | 'int'
  | 'bigint'
  | 'bool'
  | 'any'
  | { list: ShapeType }
  | { struct: string }
  | { map: ShapeType }
  | { json: ShapeType }
  | { oneOf: ShapeType[] }

export interface Field {
  name: string
  type: ShapeType
  /** the smallest size this field appears at. defaults to its container's */
  size?: Size
  /** the key may be missing */
  optional?: boolean
  /** the value may be null */
  nullable?: boolean
  /** the allowed values, for a string */
  enum?: string[]
  note?: string
}

export interface Shape {
  note: string
  fields: Field[]
}

export const sizes: Size[]
/** what each size adds, for file headers */
export const sizeNotes: Record<Size, string>
/** every shape by name. `page` is the document; structs refer to the others */
export const shapes: Record<string, Shape>

/** DuckDB, by size */
export const duckdb: Record<
  Size,
  {
    /** CREATE TABLE pages (...) with every column typed */
    table: string
    /** the columns = {...} argument of read_json, so the schema drives parsing instead of inference */
    columns: string
    /** the structure string for json_transform(json, '...') or from_json(json, '...') */
    structure: string
  }
>

/** SQLite, by size. nested values are json text, bools are 0 or 1 */
export const sqlite: Record<
  Size,
  {
    table: string
    /** INSERT INTO pages (...) VALUES (?, ...), in column order */
    insert: string
  }
>

/** Postgres, by size. nested values are JSONB, categories is TEXT[] */
export const postgres: Record<Size, { table: string }>

/** a json-schema (draft 2020-12) document for doc.json(size), by size */
export const jsonSchema: Record<Size, Record<string, unknown>>

/** the shape of doc.json(size) as data, and a schema for it in each engine. strings and objects only */
declare const schema: {
  sizes: typeof sizes
  sizeNotes: typeof sizeNotes
  shapes: typeof shapes
  duckdb: typeof duckdb
  sqlite: typeof sqlite
  postgres: typeof postgres
  jsonSchema: typeof jsonSchema
}
export default schema
