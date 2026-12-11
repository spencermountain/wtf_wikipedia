import test from 'tape'
import wtf from '../../lib/index.js'

const nest = (name, depth) => `${`{{${name}|`.repeat(depth)}x${'}}'.repeat(depth)}`
const repeat = (str, count) => new Array(count).fill(str)

// the depth limit is for each template, however many come before it
test('every nested template on a page is expanded', (t) => {
  const count = 60
  ;[2, 3, 5, 40].forEach((depth) => {
    const text = wtf(repeat(nest('small', depth), count).join(' ')).text()
    t.equal(text, repeat('x', count).join(' '), `text, ${depth} deep`)
    const found = wtf(repeat(nest('a', depth), count).join(' ')).templates()
    t.equal(found.length, count * depth, `templates, ${depth} deep`)
  })
  t.end()
})

test('every template has the same depth limit', (t) => {
  const texts = wtf(repeat(nest('small', 60), 50).join('\n\n')).paragraphs().map((p) => p.text())
  t.equal(texts.length, 50, 'one paragraph each')
  t.ok(texts[0].includes('{{small|'), 'too-deep templates are left as text')
  t.equal(new Set(texts).size, 1, 'the first and last are cut off at the same depth')
  t.end()
})
