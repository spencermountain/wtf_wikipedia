import test from 'tape'
import wtf from '../../lib/index.js'

test('block templates are parts of their section', (t) => {
  const doc = wtf(`{{short description|a thing}}
{{main|Foo}}
{{Infobox person|name=Foo}}
hello {{start date|1894}} there.
{{quote|text=hi|author=me}}
world
----
end`)
  const sec = doc.sections()[0]
  t.deepEqual(
    sec.order(),
    ['template', 'template', 'paragraph', 'template', 'paragraph', 'template', 'paragraph'],
    'block templates and the rule are in order'
  )
  t.deepEqual(
    sec.parts().map((p) => p.kind),
    ['hatnote', 'infobox', 'paragraph', 'quote', 'paragraph', 'literal', 'paragraph'],
    'a template part is the template itself'
  )
  t.equal(sec.parts()[1].get('name').text(), 'Foo', 'an infobox part is an Infobox')
  t.equal(sec.parts()[0].wikitext(), '{{main|Foo}}', 'a template part has its wikitext')
  // the nth 'template' in order is the nth block template
  const blocks = sec.templates().block()
  t.equal(blocks.length, 4, 'four block templates')
  t.equal(blocks[3].wikitext(), '----', 'the rule is a block template')
  t.equal(sec.templates().length, 6, 'all templates still listed on the section')
  t.equal(doc.text(), 'hello 1894 there.\n\n"hi"\n\n- me\n\nworld\n\nend', 'a quote is its own block in the text')
  t.deepEqual(sec.paragraphs().map((p) => p.text()), ['hello 1894 there.', 'world', 'end'], 'paragraphs split around block templates')
  t.end()
})

test('block templates that are not on their own line stay put', (t) => {
  let doc = wtf(`some text {{quote|text=hi}} more text`)
  t.deepEqual(doc.sections()[0].order(), ['paragraph'], 'a mid-line block template is not a part')
  t.equal(doc.text(), 'some text "hi" more text', 'its text stays in the sentence')
  doc = wtf(`{|
| a
{{main|Bar}}
| b
|}`)
  t.deepEqual(doc.sections()[0].order(), ['table'], 'a block template inside a table is not a part')
  t.equal(doc.templates('main').length, 1, 'it is still a template')
  doc = wtf(`* item one
* {{main|Bar}}
* item three`)
  t.deepEqual(doc.sections()[0].order(), ['list'], 'a block template in a list item is not a part')
  doc = wtf(`{{Infobox person
| name = Foo
| quote = {{quote|text=nested}}
}}
text`)
  t.deepEqual(doc.sections()[0].order(), ['template', 'paragraph'], 'a nested block template is part of its parent')
  t.end()
})

test('inline and none templates are not parts', (t) => {
  const doc = wtf(`{{short description|a thing}}
{{use dmy dates|date=May 2020}}
hello {{convert|3|km}} there.
{{citation needed|date=May 2020}}
world`)
  // a none template on its own line leaves its blank line behind, as before
  t.deepEqual(doc.sections()[0].order(), ['paragraph', 'paragraph'], 'nothing but prose')
  t.equal(doc.text(), 'hello 3 kilometres (1.9 mi) there.\n\nworld', 'text is unchanged')
  t.end()
})

test('a horizontal rule mid-line is just dashes', (t) => {
  const doc = wtf(`a ---- b`)
  t.deepEqual(doc.sections()[0].order(), ['paragraph'], 'no rule')
  t.equal(doc.templates().length, 0, 'no literal')
  t.equal(wtf('a\n-----\nb').templates()[0].wikitext(), '-----', 'five dashes on a line is a rule')
  t.end()
})

test('json carries template parts in order', (t) => {
  const doc = wtf(`{{main|Foo}}\nhello\n{{quote|text=hi}}`)
  const sm = doc.json('sm').sections[0]
  t.equal(sm.order, undefined, 'no order array')
  t.deepEqual(sm.paragraphs, [{ text: 'hello', order: 1 }], 'the paragraph is the second part')
  const md = doc.json('md').sections[0]
  t.deepEqual(md.templates.map((tm) => tm.order), [0, 2], 'block templates carry their place among the parts')
  t.equal(wtf('x {{citation needed}}').json('md').sections[0].templates[0].order, undefined, 'an inline template has none')
  t.end()
})
