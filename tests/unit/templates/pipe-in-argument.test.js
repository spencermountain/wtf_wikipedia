import test from 'tape'
import wtf from '../../lib/index.js'

test('{{!}} in a template argument is text, not a separator', (t) => {
  const arr = [
    ['{{nowrap|A {{!}} B}}', 'A | B'],
    ['{{lang|fr|A {{!}} B}}', 'A | B'],
    ['{{nowrap|A {{pipe}} B}}', 'A | B'],
    ['{{nowrap|{{small|A {{!}} B}}}}', 'A | B'],
    ['{{#if: x | A {{!}} B | no }}', 'A | B'],
    // at the top level it was already fine
    ['A {{!}} B', 'A | B'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('{{!}} in a citation title', (t) => {
  const str =
    'Hello.<ref>{{cite web |url=https://example.com/a |title=Radiohead {{!}} Biography |website=AllMusic}}</ref>'
  const ref = wtf(str).references()[0].json()
  t.equal(ref.data.title.text, 'Radiohead | Biography', 'whole title')
  t.equal(ref.data.website.text, 'AllMusic', 'next parameter')
  t.equal(ref.data['1'], undefined, 'no stray positional parameter')
  t.end()
})

test('{{!}} in an infobox value', (t) => {
  const box = wtf('{{Infobox person\n| name = A {{!}} B\n| other = c\n}}').infobox()
  t.equal(box.get('name').text(), 'A | B', 'whole value')
  t.equal(box.get('other').text(), 'c', 'next parameter')
  t.equal(box.json().data['1'], undefined, 'no stray positional parameter')
  t.end()
})

test('{{!}} still works as the pipe of a link', (t) => {
  const links = (str) =>
    wtf(str)
      .links()
      .map((l) => [l.page(), l.text()])
  t.deepEqual(links('{{nowrap|[[Foo{{!}}bar]]}}'), [['Foo', 'bar']], 'in a link')
  const built = links('{{nowrap|{{!((}}Pound sign{{!}}£{{))!}}}}')
  t.deepEqual(built, [['Pound sign', '£']], 'in a link built from templates')
  t.equal(wtf('{{nowrap|[[Foo{{!}}bar]] {{!}} baz}}').text(), 'bar | baz', 'one of each')
  t.end()
})
