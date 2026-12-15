// options for .text() - each subject is 'none' | 'bare' | 'full'. headings take a format in place of 'full'
type HeadingMode = 'none' | 'bare' | 'markdown' | 'wikitext'
type ListMode = 'none' | 'bare' | 'full'

type TextOptions = {
  headings?: HeadingMode | 'full' | boolean
  lists?: ListMode | boolean
}
type TextOpts = { headings: HeadingMode; lists: ListMode }

const modes: Record<keyof TextOpts, string[]> = {
  headings: ['none', 'bare', 'markdown', 'wikitext'],
  lists: ['none', 'bare', 'full'],
}
const defaults: TextOpts = { headings: 'none', lists: 'full' }
// false hides a subject, true is its fullest form
const aliases: Record<keyof TextOpts, Record<string, string>> = {
  headings: { false: 'none', true: 'markdown', full: 'markdown' },
  lists: { false: 'none', true: 'full' },
}

const pick = (key: keyof TextOpts, val: unknown) => {
  if (val === undefined || val === null) {
    return defaults[key]
  }
  const str = aliases[key][String(val)] || String(val)
  if (modes[key].includes(str)) {
    return str
  }
  console.warn(`wtf_wikipedia: unknown text option ${key}: '${String(val)}' - using '${defaults[key]}'. choices are ${modes[key].join(', ')}`) // eslint-disable-line no-console
  return defaults[key]
}

// idempotent, so a document can normalize once and pass the result down to its sections
const normalizeText = (options: TextOptions = {}): TextOpts => {
  return {
    headings: pick('headings', options.headings) as HeadingMode,
    lists: pick('lists', options.lists) as ListMode,
  }
}

// a section's title line, or '' for the untitled lead and for 'none'
const renderHeading = (title: string, depth: number, mode: HeadingMode) => {
  if (!title || mode === 'none') {
    return ''
  }
  if (mode === 'bare') {
    return title + ':'
  }
  // '==' is a top-level wikitext section, so depth 0 is level 2 in both formats
  if (mode === 'wikitext') {
    const eq = '='.repeat(depth + 2)
    return `${eq} ${title} ${eq}`
  }
  return `${'#'.repeat(depth + 2)} ${title}`
}

export { normalizeText, renderHeading }
export type { TextOptions, TextOpts, HeadingMode, ListMode }
