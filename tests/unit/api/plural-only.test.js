import test from 'tape'
import wtf from '../../lib/index.js'

test('models expose plural accessors with section, infobox and image selectors', (t) => {
  const doc = wtf('Hello [[Alice]].\n== History ==\nPast events.')
  t.equal(doc.links()[0].page(), 'Alice', 'first link remains accessible')
  t.equal(
    doc.section(' hIsToRy ').text(),
    'Past events.',
    'section title lookup ignores case and surrounding whitespace'
  )
  t.equal(doc.section(1).title(), 'History', 'section selects by index')
  t.equal(doc.section().text(), 'Hello Alice.', 'section defaults to the introduction')
  t.equal(doc.section('Missing').text(), '', 'missing title returns an empty Section')
  t.equal(doc.section(99).text(), '', 'missing index returns an empty Section')
  t.equal(doc.templates('missing')[0], undefined, 'missing template is undefined')
  t.equal(doc.infoboxes()[0], undefined, 'missing infobox is undefined')
  t.equal(doc.infobox(), null, 'singular infobox preserves its missing result')
  const boxes = wtf('{{Infobox person|name=First}}\n{{Infobox person|name=Second|occupation=Writer}}')
  t.equal(boxes.infobox().get('name').text(), 'First', 'singular infobox is the first on the page')
  t.equal(boxes.infoboxes().length, 2, 'plural infoboxes keeps them all')
  const box = wtf('{{Infobox person|image=First.jpg|image2=Second.jpg}}').infobox()
  t.equal(box.image().file(), 'File:First.jpg', 'singular image preserves preferred image ordering')
  t.equal(box.images().length, 2, 'plural images preserves all images')
  t.equal(boxes.infobox().image(), undefined, 'missing preferred image stays undefined')
  t.end()
})
