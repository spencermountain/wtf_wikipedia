import { sizes, shapes } from '../src/index.js'

// is `size` at or above `min`?
const atLeast = (size, min) => sizes.indexOf(size) >= sizes.indexOf(min)

// a size name, or throw
const normalize = (size = 'lg') => {
  if (!sizes.includes(size)) {
    throw new Error(`wtf_wikipedia/schema: unknown size '${size}'. sizes are ${sizes.join(', ')}`)
  }
  return size
}

// a shape by name, or throw
const shape = (name) => {
  if (!shapes[name]) {
    throw new Error(`wtf_wikipedia/schema: unknown shape '${name}'. shapes are ${Object.keys(shapes).join(', ')}`)
  }
  return shapes[name]
}

// the fields of a shape that exist at this size
const fieldsAt = (name, size) => shape(name).fields.filter((f) => atLeast(size, f.size || 'xs'))

// a type's kind: a scalar name, or list / struct / map / json / oneOf
const kindOf = (type) => (typeof type === 'string' ? type : Object.keys(type)[0])

// sql identifiers that need quoting in every dialect we emit
const reserved = new Set(['index', 'references', 'group', 'order', 'select', 'from', 'where', 'table', 'end'])
const quote = (name) => (reserved.has(name.toLowerCase()) ? `"${name}"` : name)

// comment-column alignment, like the hand-written files had
const pad = (str, n) => str + ' '.repeat(Math.max(1, n - str.length))

export { atLeast, normalize, shape, fieldsAt, kindOf, reserved, quote, pad }
