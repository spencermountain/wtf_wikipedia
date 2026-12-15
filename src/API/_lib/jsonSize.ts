// the json() output sizes, smallest first. each size only adds keys to the one before it
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']

// anything that isn't a size - including the old json({...}) options object - means the default
const normalize = (size: unknown) => {
  if (typeof size === 'string') {
    if (sizes.includes(size)) {
      return size
    }
    console.warn(`wtf_wikipedia: unknown json size '${size}' - using 'lg'. sizes are ${sizes.join(', ')}`) // eslint-disable-line no-console
  }
  return 'lg'
}

// is this size at or above the given one?
const atLeast = (size: unknown, min: string) => sizes.indexOf(normalize(size)) >= sizes.indexOf(min)

// the json shape shared by every section part: kind and text, then data from md, then wiki at xl
const partJson = (kind: string, text: string, size: unknown, data: () => Record<string, unknown>, wiki: string) => {
  const json: Record<string, unknown> = { kind, text }
  if (atLeast(size, 'md')) {
    json.data = data()
  }
  if (normalize(size) === 'xl') {
    json.wiki = wiki
  }
  return json
}

export { sizes, normalize, atLeast, partJson }
