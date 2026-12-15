import test from 'tape'
import wtf from '../../lib/index.js'

test('Chembox is a named infobox', (t) => {
  const doc = wtf('{{Chembox\n| Name = Water\n}}')
  t.equal(doc.infoboxes().length, 1, 'recognizes the template')
  t.equal(doc.infobox()?.get('name')?.text(), 'Water', 'preserves the field')
  t.end()
})
