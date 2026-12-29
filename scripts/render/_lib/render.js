/* eslint-disable no-console */
// paint hunks: dim context, red italic for words we are missing, cyan italic for words we added
import {
  enabled,
  dim,
  bold,
  underline,
  red,
  cyan,
  magenta,
  blue,
  redItalic,
  cyanItalic,
  redUnderline,
  cyanUnderline,
} from './colors.js'

const width = Math.min(process.stdout.columns || 100, 110)
const indent = '  '

// with no colour (piped to a file), mark the words instead: {-missing-} {+extra+}
const mark = (open, close) => (str) => `${open}${str}${close}`
const paintFor = enabled
  ? { eq: dim, del: redItalic, ins: cyanItalic }
  : { eq: dim, del: mark('{-', '-}'), ins: mark('{+', '+}') }

// wrap painted words by their visible length
const wrap = (ops, cutStart, cutEnd) => {
  const words = ops.map((op) => ({ text: op.w, paint: paintFor[op.t] }))
  if (cutStart) {
    words.unshift({ text: '…', paint: dim })
  }
  if (cutEnd) {
    words.push({ text: '…', paint: dim })
  }
  const lines = []
  let line = []
  let len = 0
  words.forEach((w) => {
    const shown = w.paint(w.text)
    const visible = enabled ? w.text.length : shown.length
    if (len > 0 && len + 1 + visible > width - indent.length) {
      lines.push(line.join(' '))
      line = []
      len = 0
    }
    line.push(shown)
    len += visible + 1
  })
  if (line.length) {
    lines.push(line.join(' '))
  }
  return lines.map((l) => indent + l).join('\n')
}

const editUrl = (lang, slug, index) => {
  const base = `https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(slug)}&action=edit`
  return index === null ? base : `${base}&section=${index}`
}

// '-9 / +162' - words we are missing, words we added; a zero side is left out
const tally = (c, paintDel = red, paintIns = cyan, sep = ' / ') => {
  const parts = []
  if (c.del) {
    parts.push(paintDel('-' + c.del))
  }
  if (c.ins) {
    parts.push(paintIns('+' + c.ins))
  }
  return parts.join(sep)
}

// visible width of the tally, for padding columns around ansi codes
const tallyWidth = (c) => {
  const parts = [c.del ? String(c.del).length + 1 : 0, c.ins ? String(c.ins).length + 1 : 0].filter(Boolean)
  return parts.reduce((sum, n) => sum + n, 0) + (parts.length === 2 ? 3 : 0)
}

// the headline: '98.6% identical  -9 / +162', underlined; pad widens the tally column
const summary = (same, c, pad = 0) => {
  const pct = underline(same.toFixed(1).padStart(5) + '% identical')
  const spaces = ' '.repeat(Math.max(0, pad - tallyWidth(c)))
  return `${pct}  ${tally(c, redUnderline, cyanUnderline, underline(' / '))}${spaces}`
}

// one section's report: heading line, hunks, edit link
const renderSection = (section, lang, slug, limit) => {
  const title = section.title ? `== ${section.title} ==` : '(lead)'
  console.log('\n' + bold(title) + '  ' + tally(section.counts))
  if (section.only) {
    const words = section.counts.del + section.counts.ins
    const paint = section.only === 'theirs' ? red : cyan
    console.log(indent + paint(`section only in ${section.only}  (${words} words)`))
  } else {
    section.hunks.slice(0, limit).forEach((h) => {
      console.log(wrap(h.ops, h.cutStart, h.cutEnd))
      console.log('')
    })
    if (section.hunks.length > limit) {
      console.log(indent + dim(`… ${section.hunks.length - limit} more hunks (pass --all)`))
    }
  }
  console.log(indent + blue(editUrl(lang, slug, section.index)))
}

export { renderSection, summary }
