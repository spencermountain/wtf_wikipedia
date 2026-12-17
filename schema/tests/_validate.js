// a small json-schema validator, for the subset jsonSchema() emits:
// type, properties, required, additionalProperties, items, enum, oneOf and local $refs.
// returns the first error as 'path: message', or null when valid
const typeOf = (val) => {
  if (val === null) {
    return 'null'
  }
  if (Array.isArray(val)) {
    return 'array'
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? 'integer' : 'number'
  }
  return typeof val
}

const validate = (val, schema, root = schema, path = '$') => {
  if (schema.$ref) {
    const name = schema.$ref.replace('#/$defs/', '')
    return validate(val, root.$defs[name], root, path)
  }
  if (schema.oneOf) {
    const errors = schema.oneOf.map((s) => validate(val, s, root, path))
    const ok = errors.filter((e) => e === null).length
    if (ok === 1) {
      return null
    }
    return `${path}: matched ${ok} of ${schema.oneOf.length} oneOf (${errors.filter(Boolean).join('; ')})`
  }
  if (schema.type) {
    const types = [].concat(schema.type)
    const actual = typeOf(val)
    if (!types.includes(actual) && !(actual === 'integer' && types.includes('number'))) {
      return `${path}: expected ${types.join('|')}, got ${actual}`
    }
  }
  if (schema.enum && !schema.enum.includes(val)) {
    return `${path}: '${val}' not in ${schema.enum.join(', ')}`
  }
  if (Array.isArray(val) && schema.items) {
    for (let i = 0; i < val.length; i += 1) {
      const err = validate(val[i], schema.items, root, `${path}[${i}]`)
      if (err) {
        return err
      }
    }
  }
  if (typeOf(val) !== 'object') {
    return null
  }
  for (const key of schema.required || []) {
    if (!Object.hasOwn(val, key)) {
      return `${path}: missing '${key}'`
    }
  }
  for (const [key, child] of Object.entries(val)) {
    const sub = schema.properties?.[key]
    if (sub) {
      const err = validate(child, sub, root, `${path}.${key}`)
      if (err) {
        return err
      }
      continue
    }
    if (schema.additionalProperties === false) {
      return `${path}: unexpected key '${key}'`
    }
    if (typeof schema.additionalProperties === 'object') {
      const err = validate(child, schema.additionalProperties, root, `${path}.${key}`)
      if (err) {
        return err
      }
    }
  }
  return null
}

export default validate
