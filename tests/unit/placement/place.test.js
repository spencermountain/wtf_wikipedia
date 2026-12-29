import test from 'tape'
import wtf from '../../lib/index.js'

const page = `==Early life==
Smith was born in [[Paris]].<ref>{{cite web|url=http://a.com|title=Birth}}</ref> He moved to Rome in 1990.{{sfn|Jones|2001|p=3}} Then he grew {{convert|37|ft}} on {{start date|2001|3|4}}.
{{Infobox person
|name = Smith<ref name=n>{{cite book|title=Smith the Book}}</ref>
|coach = Darko {{nowrap|Rajaković}}
}}
* first item<ref>plain note</ref>
* second {{lang|fr|bonjour}}
{|
! a !! b
|-
| cell one<ref>{{cite news|title=News}}</ref> || cell two
|}
[[File:Pic.jpg|thumb|A caption.<ref>{{cite web|title=Cap}}</ref>]]
`

test('references sit in their sentence', (t) => {
  const sentences = wtf(page).sections()[0].paragraphs()[0].sentences()
  t.deepEqual(sentences[0].references().title(), ['Birth'], 'a ref after the period belongs to the sentence before it')
  t.deepEqual(sentences[1].references().title(), ['Jones 2001'], 'a pointer sits in its sentence')
  t.deepEqual(sentences[2].references().length, 0, 'none in the third')
  t.deepEqual(sentences[2].templates().map((tmpl) => tmpl.type), ['date'], 'a data template sits in its sentence; convert keeps no record')
  const ref = wtf(page).references()[0]
  t.equal(ref.sentence().text(), 'Smith was born in Paris.', 'a reference knows its sentence')
  t.equal(ref.field(), null, 'and sits in no field')
  t.end()
})

test('references sit in list items, table cells and captions', (t) => {
  const section = wtf(page).sections()[0]
  const items = section.lists()[0].items()
  t.deepEqual(items[0].references().title(), ['plain note'], 'a text ref in a list item')
  t.equal(items[1].references().length, 0, 'none in the second item')
  const row = section.tables()[0].json().rows[0]
  const cell = section.references().filter((r) => r.title() === 'News')[0]
  t.equal(cell.sentence().text(), 'cell one', 'a ref in a table cell')
  t.equal(row.a.text, 'cell one', 'the cell is in the table')
  const cap = section.references().filter((r) => r.title() === 'Cap')[0]
  t.equal(cap.sentence().text(), 'A caption.', 'a ref in a standalone image sits in its caption')
  t.end()
})

test('nested templates sit in a field of their parent', (t) => {
  const doc = wtf(page)
  const name = doc.infobox().get('name')
  t.deepEqual(name.references().title(), ['Smith the Book'], 'an infobox field lists its references')
  t.equal(name.references()[0].field(), 'name', 'the reference names the field')
  t.equal(name.references()[0].sentence().text(), 'Smith', 'and the field is its block')
  t.equal(doc.infobox().get('coach').templates().length, 0, 'nowrap keeps no record')
  const nested = wtf('{{refn|name=x|{{cite magazine|title=Mag}}}}').references()
  t.equal(nested.length, 2, 'the footnote and its citation')
  const cite = nested.filter((r) => r.kind === 'cite magazine')[0]
  t.equal(cite.field(), '1', 'a child in an empty trailing slot is positional, not the parameter before it')
  const inside = wtf('{{Infobox a|born={{start date|2001|3|4}} in Rome}}').templates()[0]
  t.equal(inside.field(), 'born', 'a data template in a field')
  t.equal(inside.sentence().text(), 'March 4, 2001 in Rome', 'and its block is the field value')
  t.end()
})

test('placement edge cases', (t) => {
  const doc = wtf('Foo.<ref>a</ref> <ref>b</ref>Bar.\n\n{{short description|x}}\nBaz.')
  const refs = doc.references()
  t.equal(refs[0].sentence().text(), 'Foo.', 'a ref right after the period')
  t.equal(refs[1].sentence().text(), 'Bar.', 'a ref right before the next sentence')
  const alone = doc.templates()[0]
  t.equal(alone.sentence(), null, 'a template alone on its line sits in nothing')
  t.equal(doc.sentences()[2].references().length, 0, 'the last sentence keeps nothing')
  const heading = wtf('==Title<ref>{{cite web|title=Head}}</ref>==\nText.').sections()[0]
  t.equal(heading.references()[0].sentence().text(), 'Title', 'a heading reference sits in the title')
  const image = wtf('Some text [[File:a.jpg|thumb|A pic.<ref>{{cite web|title=Inline}}</ref>]] goes on.').references()[0]
  t.equal(image.sentence().text(), 'A pic.', 'a ref in an inline image sits in its caption')
  const block = wtf('Text.\n{{Infobox a|b=c<ref>x</ref>}}\nMore.').sections()[0]
  t.equal(block.references()[0].field(), 'b', 'a block template is not placed, but its children are')
  t.end()
})

test('placement leaves json alone', (t) => {
  const doc = wtf(page)
  const sentence = doc.sections()[0].paragraphs()[0].sentences()[0]
  t.deepEqual(Object.keys(sentence.json('xl')), ['text', 'wiki', 'links'], 'no templates key on a block, at xl')
  const field = doc.infobox().get('name').json('xl')
  t.notOk('templates' in field, 'nor on a field value')
  t.notOk('block' in doc.references()[0].json('xl'), 'no block on a reference')
  t.notOk('field' in doc.references()[2].json('xl'), 'no field on a reference')
  t.doesNotThrow(() => JSON.stringify(doc.json('xl')), 'json has no cycles')
  t.end()
})
