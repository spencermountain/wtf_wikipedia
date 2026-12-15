/* eslint-disable no-console */
import test from 'tape'
import wtf from '../../lib/index.js'

const wiki = `Intro para.

==History==
Some history.
* a
* b
# one
# two

===Early===

==References==
{{reflist}}
`
const body = 'Some history.\n * a\n * b\n 1) one\n 2) two'

test('text options - headings', (t) => {
  const doc = wtf(wiki)
  t.equal(doc.text(), `Intro para.\n\n${body}`, 'default drops headings and empty sections')
  t.equal(doc.text({ headings: 'bare' }), `Intro para.\n\nHistory:\n${body}\n\nEarly:\n\nReferences:`, 'bare is the title with a colon')
  t.equal(doc.text({ headings: 'markdown' }), `Intro para.\n\n## History\n${body}\n\n### Early\n\n## References`, 'markdown nests by depth')
  t.equal(doc.text({ headings: 'wikitext' }), `Intro para.\n\n== History ==\n${body}\n\n=== Early ===\n\n== References ==`, 'wikitext nests by depth')
  t.equal(doc.text({ headings: 'full' }), doc.text({ headings: 'markdown' }), 'full aliases markdown')
  t.equal(doc.text({ headings: true }), doc.text({ headings: 'markdown' }), 'true aliases markdown')
  t.equal(doc.text({ headings: false }), doc.text(), 'false aliases none')
  t.equal(doc.text({ headings: 'none' }), doc.text(), 'none is the default')
  t.equal(doc.section('Early').text({ headings: 'bare' }), 'Early:', 'an empty section still has its heading')
  t.equal(doc.section(0).text({ headings: 'bare' }), 'Intro para.', 'the lead has no heading')
  t.end()
})

test('text options - lists', (t) => {
  const doc = wtf(wiki)
  t.equal(doc.text({ lists: 'none' }), 'Intro para.\n\nSome history.', 'none drops lists')
  t.equal(doc.text({ lists: 'bare' }), 'Intro para.\n\nSome history.\na\nb\none\ntwo', 'bare is one item per line')
  t.equal(doc.text({ lists: 'full' }), doc.text(), 'full is the default')
  t.equal(doc.text({ lists: true }), doc.text(), 'true aliases full')
  t.equal(doc.text({ lists: false }), doc.text({ lists: 'none' }), 'false aliases none')
  t.equal(doc.lists()[0].text({ lists: 'bare' }), 'a\nb\none\ntwo', 'list.text() takes the option')
  t.equal(doc.lists()[0].text(), ' * a\n * b\n 1) one\n 2) two', 'numbered items have no bullet')
  t.equal(doc.section('History').text({ headings: 'bare', lists: 'bare' }), 'History:\nSome history.\na\nb\none\ntwo', 'options combine on a section')
  t.end()
})

test('text options - unknown values fall back', (t) => {
  const doc = wtf(wiki)
  const warn = console.warn
  const warnings = []
  console.warn = (msg) => warnings.push(msg)
  t.equal(doc.text({ headings: 'huge', lists: 'tiny' }), doc.text(), 'unknown values use the defaults')
  console.warn = warn
  t.equal(warnings.length, 2, 'one warning per bad option')
  t.ok(/headings: 'huge'/.test(warnings[0]), 'the warning names the option and value')
  t.end()
})
