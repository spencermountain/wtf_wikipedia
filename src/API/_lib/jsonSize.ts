// the json() output sizes, smallest first. each size only adds keys to the one before it
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']

// anything that isn't a size - including the old json({...}) options object - means the default
const normalize = (size: unknown) => {
  if (typeof size === 'string' && sizes.includes(size)) {
    return size
  }
  return 'lg'
}

// is this size at or above the given one?
const atLeast = (size: unknown, min: string) => sizes.indexOf(normalize(size)) >= sizes.indexOf(min)

// the json shape shared by every section part: kind and text, then data from md
const partJson = (kind: string, text: string, size: unknown, data: () => Record<string, unknown>) => {
  const json: Record<string, unknown> = { kind, text }
  if (atLeast(size, 'md')) {
    json.data = data()
  }
  return json
}

export { sizes, normalize, atLeast, partJson }
