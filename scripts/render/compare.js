/* eslint-disable no-console */
// compare wtf's .text() against two wikipedia plaintext baselines:
//   text-api  - TextExtracts (action=query&prop=extracts&explaintext)
//   html-api  - action=parse html, stripped to text by ./_htmlToText.js
// usage: node scripts/render/compare.js "Toronto Raptors" [lang] [--all] [--headings=bare] [--lists=bare]
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import fetchHtml from './fetch-html.js'
import fetchText from './fetch-text.js'
import toText from './_htmlToText.js'
import { onlyIn, wordCount } from './_lib/paragraphs.js'
import { bold, dim, green, yellow, cyan, magenta } from './_lib/colors.js'
import wtf from '../../src/index.ts'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '_output')
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const showAll = process.argv.includes('--all')
// --headings=bare --lists=none become doc.text() options
const textOpts = Object.fromEntries(
  process.argv
    .filter((a) => /^--(headings|lists)=/.test(a))
    .map((a) => a.slice(2).split('='))
)
const title = args[0] || 'Delta Toronto Hotel'
const lang = args[1] || 'en'
const slug = title.replace(/\s+/g, '_')
const limit = showAll ? Infinity : 12

// one colour per form, used everywhere that form is named
const tint = { 'text-api': cyan, 'html-api': magenta, wtf: green }

const write = (kind, text) => {
  const file = path.join(dir, `${slug}.${kind}.txt`)
  fs.writeFileSync(file, text)
  return file
}

// paragraphs found in form a but not in form b
const report = (a, b, forms, ignore) => {
  const lines = onlyIn(forms[a], forms[b], ignore)
  const count = lines.length === 0 ? green('0') : yellow(String(lines.length))
  console.log(`\n${bold('only in')} ${tint[a](a)} ${dim('vs ' + b)}  ${count} ${dim('paragraphs')}`)
  lines.slice(0, limit).forEach((l) => console.log('  ' + tint[a]('│ ') + l.slice(0, 200)))
  if (lines.length > limit) {
    console.log(dim(`  … ${lines.length - limit} more (pass --all)`))
  }
}

const [html, textApi, doc] = await Promise.all([fetchHtml(title, lang), fetchText(title, lang), wtf.fetch(title, lang)])
const forms = {
  'text-api': textApi,
  'html-api': toText(html),
  wtf: doc.text(textOpts),
}

fs.mkdirSync(dir, { recursive: true })
write('wiki', doc.wikitext())
write('html', html)

console.log(bold(title) + dim(`  (${lang})`))
Object.entries(forms).forEach(([kind, text]) => {
  const file = path.relative(process.cwd(), write(kind, text))
  const words = String(wordCount(text)).padStart(6)
  console.log(`  ${tint[kind](kind.padEnd(9))} ${words} words  ${dim(file)}`)
})

// bare headings read as 'Title:' lines - not paragraphs
const headings = new Set(doc.sections().map((s) => s.title() + ':'))
report('wtf', 'text-api', forms, headings)
report('text-api', 'wtf', forms, headings)
report('wtf', 'html-api', forms, headings)
report('html-api', 'wtf', forms, headings)
