import { sizeNotes } from '../src/index.js'
import { normalize, shape, fieldsAt, kindOf } from './_lib.js'

const scalars = { string: 'string', int: 'integer', bigint: 'integer', double: 'number', bool: 'boolean' }

// the json-schema for a shape type. structs become $refs, filled in below
const schemaOf = (t, size, seen) => {
  const kind = kindOf(t)
  if (kind === 'any') {
    return {}
  }
  if (scalars[kind]) {
    return { type: scalars[kind] }
  }
  if (kind === 'list') {
    return { type: 'array', items: schemaOf(t.list, size, seen) }
  }
  if (kind === 'struct') {
    seen.add(t.struct)
    return { $ref: `#/$defs/${t.struct}` }
  }
  if (kind === 'map') {
    return { type: 'object', additionalProperties: schemaOf(t.map, size, seen) }
  }
  if (kind === 'json') {
    return schemaOf(t.json, size, seen)
  }
  if (kind === 'oneOf') {
    return { oneOf: t.oneOf.map((o) => schemaOf(o, size, seen)) }
  }
  throw new Error(`wtf_wikipedia/schema: unknown type ${JSON.stringify(t)}`)
}

// one field's schema, with its flags
const fieldSchema = (f, size, seen) => {
  let out = schemaOf(f.type, size, seen)
  // an enum on a list constrains its items
  if (f.enum && out.type === 'array') {
    out.items = { ...out.items, enum: f.enum }
  } else if (f.enum) {
    out.enum = f.enum
  }
  if (f.note) {
    out.description = f.note
  }
  if (f.nullable) {
    out = out.type ? { ...out, type: [out.type, 'null'] } : { oneOf: [out, { type: 'null' }] }
  }
  return out
}

// an object schema for a shape at this size. every known key is listed, unknown keys fail
const objectOf = (name, size, seen) => {
  const fields = fieldsAt(name, size)
  const properties = {}
  fields.forEach((f) => {
    properties[f.name] = fieldSchema(f, size, seen)
  })
  const out = { type: 'object', description: shape(name).note, properties }
  const required = fields.filter((f) => !f.optional).map((f) => f.name)
  if (required.length) {
    out.required = required
  }
  out.additionalProperties = false
  return out
}

// the full json-schema document for doc.json(size), with every reachable shape in $defs
const jsonSchema = (size = 'lg') => {
  size = normalize(size)
  const seen = new Set()
  const root = objectOf('page', size, seen)
  const $defs = {}
  // walking a def can reach new defs
  const pending = () => [...seen].filter((name) => !$defs[name])
  while (pending().length) {
    pending().forEach((name) => {
      $defs[name] = objectOf(name, size, seen)
    })
  }
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `https://github.com/spencermountain/wtf_wikipedia/schema/builds/json-schema/${size}.json`,
    title: `wtf_wikipedia doc.json('${size}')`,
    description: `one wikipedia page. ${sizeNotes[size]}`,
    ...root,
    $defs,
  }
}

export default jsonSchema
