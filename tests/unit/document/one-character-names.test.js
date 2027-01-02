import test from 'tape'
import wtf from '../../lib/index.js'

test('one-character category', (t) => {
  let doc = wtf(`Cats are small. [[Category:猫]]`)
  t.deepEqual(doc.categories(), ['猫'], 'found category')
  t.equal(doc.text(), 'Cats are small.', 'removed from text')

  doc = wtf(`The letter. [[Category:C|*]]`)
  t.deepEqual(doc.categories(), ['C'], 'with a sort key')
  t.end()
})

test('one-character category does not swallow the next one', (t) => {
  const doc = wtf(`[[Category:C]] some text [[Category:Programming languages]]`)
  t.deepEqual(doc.categories(), ['C', 'Programming languages'], 'found both')
  t.equal(doc.text(), 'some text', 'kept the text between')
  t.end()
})

test('one-character redirect', (t) => {
  let doc = wtf(`#REDIRECT [[本]]`)
  t.equal(doc.isRedirect(), true, 'is-redirect')
  t.equal(doc.redirectsTo().page, '本', 'redirectsto')

  doc = wtf(`#REDIRECT [[C]]`)
  t.equal(doc.isRedirect(), true, 'latin is-redirect')
  t.equal(doc.redirectsTo().page, 'C', 'latin redirectsto')
  t.end()
})

test('empty names are still ignored', (t) => {
  t.equal(wtf(`#REDIRECT [[]]`).isRedirect(), false, 'empty redirect')
  const doc = wtf(`before [[Category:]] after`)
  t.deepEqual(doc.categories(), [], 'empty category')
  t.equal(doc.text(), 'before [[Category:]] after', 'empty category stays in text')
  t.end()
})
