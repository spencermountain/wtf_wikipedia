/* eslint-disable no-console */
// Compare Wikipedia's verdict with what wtf_wikipedia assigns today, and list the disagreements.
//
//   node scripts/inline-block/04-compare.js
//
// reads _output/classified.json, writes _output/results.tsv and _output/suggested.json
import wtf from '../../src/index.ts'
import { isMain, readJson, writeJson, writeText } from './_lib/io.js'
import { verdict } from './03-classify.js'

// what wtf says for one invocation. text templates like {{convert}} never reach .templates(),
// so a rendered sentence counts as inline, and a lone citation is flagged as 'ref'
const ours = (name, invocation) => {
  const doc = wtf(invocation)
  const lower = name.toLowerCase()
  const list = doc.templates()
  const tmpl = list.find((t) => (t.json().template || '').toLowerCase() === lower) || list[0]
  if (tmpl) {
    return tmpl.display
  }
  if (doc.references().length > 0) {
    return 'ref'
  }
  return doc.text().trim() === '' ? 'none' : 'inline'
}

const agrees = (wp, us) => wp === us || (wp === 'inline' && us === 'ref')

const cell = (str) => String(str).replace(/[\t\n\r]+/g, ' ').slice(0, 120)

const main = () => {
  const rows = readJson('classified.json').map((tmpl) => {
    const mine = tmpl.samples.map((s) => ({ display: ours(tmpl.name, s.invocation) }))
    const us = verdict(mine)
    const first = tmpl.samples[0] || {}
    return { ...tmpl, us, agree: agrees(tmpl.display, us), reason: first.reason || '', title: first.title || '', invocation: first.invocation || '' }
  })
  // disagreements first, most-used first within each
  rows.sort((a, b) => Number(a.agree) - Number(b.agree) || b.count - a.count || b.fixture - a.fixture)

  const header = ['name', 'count', 'fixture', 'wikipedia', 'wtf', 'agree', 'reason', 'title', 'invocation']
  const lines = rows.map((r) => [r.name, r.count, r.fixture, r.display, r.us, r.agree, r.reason, r.title, r.invocation].map(cell).join('\t'))
  writeText('results.tsv', [header.join('\t'), ...lines].join('\n') + '\n')

  // confident disagreements, shaped for src/world/templates/display.ts
  const suggested = {}
  for (const r of rows) {
    if (!r.agree && ['block', 'inline', 'none'].includes(r.display) && r.us !== 'ref') {
      suggested[r.name.toLowerCase()] = r.display
    }
  }
  writeJson('suggested.json', suggested)

  const bad = rows.filter((r) => !r.agree)
  console.log(`${rows.length} templates, ${rows.length - bad.length} agree, ${bad.length} differ\n`)
  console.log('name'.padEnd(32), 'wikipedia'.padEnd(10), 'wtf'.padEnd(8), 'reason')
  for (const r of bad.slice(0, 60)) {
    console.log(r.name.slice(0, 31).padEnd(32), r.display.padEnd(10), r.us.padEnd(8), r.reason)
  }
  if (bad.length > 60) {
    console.log(`... ${bad.length - 60} more in _output/results.tsv`)
  }
}

if (isMain(import.meta.url)) {
  main()
}
export default main
