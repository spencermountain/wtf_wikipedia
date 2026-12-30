import test from 'tape'
import wtf from '../../lib/index.js'

const pages = (links) => links.map((l) => l.page())

test('collections: consistent link selection and output', (t) => {
  const doc = wtf('[[Toronto]] and [[Ottawa]].\n\n== Places ==\n[[Toronto]] again.')
  const links = doc.links()
  t.ok(Array.isArray(links), 'collections remain arrays')
  t.deepEqual(pages(links), ['Toronto', 'Ottawa', 'Toronto'], 'preserve order and duplicates')
  t.deepEqual(pages(doc.links('Toronto')), ['Toronto', 'Toronto'], 'string selection retains all matches')
  t.deepEqual(pages(doc.links(1)), ['Ottawa'], 'numeric selector addresses the whole document')
  t.equal(doc.links()[1].page(), 'Ottawa', 'index into the collection')
  t.equal(doc.link(1).page(), 'Ottawa', 'singular selector takes a number')
  t.equal(doc.link(9), null, 'singular miss is null')
  t.equal(
    doc.links().find((link) => link.page() === 'missing'),
    undefined,
    'missing link is undefined'
  )
  t.deepEqual(doc.links('missing').json(), [], 'plural miss supports JSON')
  t.deepEqual(doc.links('missing').text(), [], 'empty text')
  ;[-1, 100, 0.5].forEach((index) => {
    t.deepEqual(doc.links(index).json(), [], `missing index ${index}`)
  })
  t.equal(links.json().length, 3, 'JSON has one entry per model')
  t.deepEqual(links.text(), ['Toronto', 'Ottawa', 'Toronto'], 'collection text maps item output')
  links.pop()
  t.equal(doc.links().length, 3, 'changing returned membership does not change document')
  t.end()
})

test('collections: tree accessors share selection behavior', (t) => {
  const doc = wtf('[[Toronto]] and [[Ottawa]].\n\n== Places ==\n[[Montreal]].\n\n=== More ===\n[[Quebec]].')
  const section = doc.sections()[0]
  const paragraph = section.paragraphs()[0]
  ;[doc, section, paragraph].forEach((model) => {
    t.deepEqual(pages(model.links(1)), ['Ottawa'], 'numeric selection at each level')
    t.equal(model.links()[1].page(), 'Ottawa', 'index at each level')
  })
  t.equal(doc.sections(1)[0].title(), 'Places', 'numeric section selection')
  t.deepEqual(doc.sections(9), [], 'missing section index')
  t.equal(doc.section('places').title(), 'Places', 'section title selection')
  t.equal(doc.paragraphs(0).length, 1, 'paragraph output')
  t.equal(doc.sentences(0).json().length, 1, 'sentence output')
  t.equal(doc.section(1).sentences(0).json().length, 1, 'sentence output in a section')
  t.deepEqual(doc.sentences(9).json(), [], 'missing sentence index')
  t.deepEqual(wtf('').references().json(), [], 'empty references')
  t.deepEqual(wtf('').images().json(), [], 'empty images')
  t.deepEqual(wtf('').templates().json(), [], 'empty templates')
  t.deepEqual(wtf('').infoboxes().json(), [], 'empty infoboxes')
  t.end()
})

test('collections: templates by number or name', (t) => {
  const doc = wtf('hello {{foo|[[nice]]}}\n{{foobar|welp|33}} world\n\n== More ==\n{{foo|again}}')
  const names = (list) => list.map((tmpl) => tmpl.json().template)
  t.deepEqual(names(doc.templates()), ['foo', 'foobar', 'foo'], 'all templates')
  t.deepEqual(names(doc.templates(0)), ['foo'], 'first template as a one-element array')
  t.deepEqual(names(doc.templates(1)), ['foobar'], 'second template')
  t.deepEqual(names(doc.templates(2)), ['foo'], 'numbering runs across sections')
  t.deepEqual(doc.templates(33).json(), [], 'missing index is empty, not an error')
  t.deepEqual(names(doc.templates('foo')), ['foo', 'foo'], 'string clue keeps every match')
  t.equal(doc.template(1).json().template, 'foobar', 'singular takes a number')
  t.equal(doc.template(33), null, 'singular miss is null')
  t.deepEqual(names(doc.section(0).templates(1)), ['foobar'], 'numbers in a section')
  t.deepEqual(doc.section(0).templates(5).json(), [], 'missing index in a section')
  t.end()
})
