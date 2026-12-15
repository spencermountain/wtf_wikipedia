import test from 'tape'
import wtf from './_lib.js'

test('summary uses the core description', (t) => {
  const doc = wtf(`'''Foo''' is a very long and winding sentence that goes on and on without a clear pivot or anything.`)
  t.equal(doc.summary(), '', 'nothing to go on')
  doc.description = 'Fictional example'
  t.equal(doc.summary(), 'Fictional example', 'a fetched description is used first')
  t.equal(doc.summary({ template: false }), '', 'unless the template step is off')
  t.end()
})
