import test from 'tape'
import wtf from '../../lib/index.js'

const pages = (block) => block.links().map((l) => l.page())

test('links inside template arguments survive in infobox fields', (t) => {
  const inf = wtf(`{{Infobox person
| spouse = {{marriage|[[Michael Cooper (editor)|Michael Cooper]]|1994|2002|end=div}}<br>{{marriage|José Nunes|2007|2016}}
| label  = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
| genre  = {{hlist|[[Art rock]]|[[Electronica]]}}
| native = {{lang-fr|[[Paris]]}}
| wrap   = {{nowrap|[[Toronto]]}}
}}`).infobox()
  t.equal(inf.get('spouse').text(), 'Michael Cooper (m. 1994; div. 2002) José Nunes (m. 2007–2016)', 'spouse text')
  t.deepEqual(pages(inf.get('spouse')), ['Michael Cooper (editor)'], 'marriage keeps the link')
  t.deepEqual(pages(inf.get('label')), ['Parlophone', 'XL Recordings'], 'ubl keeps both links')
  t.equal(inf.get('label').text(), 'Parlophone\n\nXL', 'ubl text unchanged')
  t.deepEqual(pages(inf.get('genre')), ['Art rock', 'Electronica'], 'hlist keeps links')
  t.deepEqual(pages(inf.get('native')), ['Paris'], 'lang template keeps the link')
  t.deepEqual(pages(inf.get('wrap')), ['Toronto'], 'wrappers that kept links are not doubled')
  t.deepEqual(inf.links().map((l) => l.page()), ['Michael Cooper (editor)', 'Parlophone', 'XL Recordings', 'Art rock', 'Electronica', 'Paris', 'Toronto'], 'infobox links')
  t.end()
})

test('template data text stays plain', (t) => {
  const doc = wtf('{{marriage|[[Michael Cooper (editor)|Michael Cooper]]|1994|2002}} {{cite book|title=[[Dune (novel)|Dune]]|author=\'\'\'Frank Herbert\'\'\'}}')
  t.equal(doc.templates()[0].json().data.spouse.text, 'Michael Cooper', 'marriage data is a block')
  t.equal(doc.citations()[0].json().data.title.text, 'Dune', 'citation title is a block')
  t.equal(doc.citations()[0].json().data.author.text, 'Frank Herbert', 'citation author is a block')
  t.end()
})

test('links inside template arguments survive in prose', (t) => {
  const doc = wtf('She married {{marriage|[[Michael Cooper (editor)|Michael Cooper]]|1994|2002}} in {{nowrap|[[Toronto]]}}.')
  const s = doc.sentences()[0]
  t.equal(s.text(), 'She married Michael Cooper (m. 1994–2002) in Toronto.', 'sentence text')
  t.deepEqual(pages(s), ['Michael Cooper (editor)', 'Toronto'], 'sentence has both links')
  t.end()
})

test('templates that strip markup on purpose still do', (t) => {
  t.equal(wtf('{{delink|[[Target|Label]]}}').links().length, 0, 'delink')
  t.equal(wtf('{{nowiki|[[Target|Label]]}}').links().length, 0, 'nowiki')
  t.equal(wtf('{{plain text|[[Target|Label]]}}').links().length, 0, 'plain text')
  t.end()
})

test('argument links in awkward spots', (t) => {
  let doc = wtf('{{hlist|[[a]]|banana}}')
  t.equal(doc.text(), 'a · banana', 'text')
  // hlist is a block template, so its text is a part of its own rather than a sentence
  t.deepEqual(doc.links().map((l) => l.json()), [{ type: 'internal', page: 'A', text: 'a' }], 'one-letter link beside a word containing it')

  doc = wtf('{{nowrap|[[File:Foo.jpg|thumb|Foo]]}}')
  t.equal(doc.links().length, 0, 'image links are not inline links')

  doc = wtf('{{ubl|[[Alpha]]|[[Alpha]]}}')
  t.deepEqual(doc.links().map((l) => l.page()), ['Alpha', 'Alpha'], 'repeated links each land once')

  doc = wtf('{{flagathlete|[[Michael Phelps]]|USA}} and {{player|27|DOM|[[Vladimir Guerrero]]|DL}}')
  t.deepEqual(doc.sentences()[0].links().map((l) => l.page()), ['Michael Phelps', 'Vladimir Guerrero'], 'already-linked names are not wrapped twice')

  doc = wtf('{{reign|[[1066]]|[[1087]]}}')
  t.equal(doc.text(), 'r. 1066–1087', 'reign text')
  t.deepEqual(doc.sentences()[0].links().map((l) => l.page()), ['1066', '1087'], 'links between other characters')
  t.end()
})
