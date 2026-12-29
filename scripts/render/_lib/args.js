// parse argv: positional title, --lang=en, --headings=, --lists=, and boolean flags
const defaults = { lang: 'en', context: 8 }

const parseArgs = (argv) => {
  const positional = []
  const opts = { ...defaults }
  argv.forEach((arg) => {
    if (!arg.startsWith('--')) {
      positional.push(arg)
      return
    }
    const [key, val] = arg.slice(2).split('=')
    opts[key] = val === undefined ? true : val
  })
  opts.title = positional[0] || 'Toronto Raptors'
  // legacy form: pnpm render "Title" fr
  if (positional[1]) {
    opts.lang = positional[1]
  }
  opts.context = Number(opts.context)
  return opts
}

// --headings= --lists= become doc.text() options
// defaults mirror TextExtracts: '== Title ==' headings and list items with no bullets
const textOptions = (opts) => {
  const out = { headings: 'wikitext', lists: 'bare' }
  if (opts.headings) {
    out.headings = opts.headings
  }
  if (opts.lists) {
    out.lists = opts.lists
  }
  return out
}

export { parseArgs, textOptions }
