import test from 'tape'
import wtf from './_lib.js'

test('classify from the description', (t) => {
  t.equal(wtf('{{short description|Canadian politician}}').classify().type, 'Person/Politician', 'from the template')
  const doc = wtf('Foo is a thing.')
  t.equal(doc.classify().type, null, 'nothing to go on')
  doc.description = 'English rock band'
  t.equal(doc.classify().type, 'Organization/MusicalGroup', 'from a fetched description')
  t.end()
})
