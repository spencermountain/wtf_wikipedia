/* eslint-disable no-console */
// compare our .text() output against two wikipedia plaintext baselines:
//   text-api  - TextExtracts (action=query&prop=extracts&explaintext)
//   html-api  - action=parse html, stripped to text by ./_htmlToText.js
// red is a paragraph the baseline has and we are missing; green is one we have that it does not
// usage: node scripts/render/compare.js "Toronto Raptors" [lang] [--all] [--headings=bare] [--lists=bare]
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import fetchHtml from './fetch-html.js'
import fetchText from './fetch-text.js'
import toText from './_htmlToText.js'
import { onlyIn, wordCount } from './_lib/paragraphs.js'
import { bold, dim, red, green, cyan, magenta } from './_lib/colors.js'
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

const tint = { 'text-api': cyan, 'html-api': magenta, ours: bold }

const write = (kind, text) => {
  const file = path.join(dir, `${slug}.${kind}.txt`)
  fs.writeFileSync(file, text)
  return file
}

const listLines = (lines, paint) => {
  lines.slice(0, limit).forEach((l) => console.log('  ' + paint('│ ' + l.slice(0, 200))))
  if (lines.length > limit) {
    console.log(dim(`  … ${lines.length - limit} more (pass --all)`))
  }
}

// what a baseline has that we lack (red), and what we have that it lacks (green)
const report = (api, forms, ignore) => {
  const missing = onlyIn(forms[api], forms.ours, ignore)
  const extra = onlyIn(forms.ours, forms[api], ignore)
  console.log(`\n${bold('vs ' + api)}  ${red(missing.length + ' missing')}  ${green(extra.length + ' extra')}`)
  listLines(missing, red)
  listLines(extra, green)
}

const [html, textApi, doc] = await Promise.all([fetchHtml(title, lang), fetchText(title, lang), wtf.fetch(title, lang)])
const forms = {
  'text-api': textApi,
  'html-api': toText(html),
  ours: doc.text(textOpts),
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
report('text-api', forms, headings)
report('html-api', forms, headings)
