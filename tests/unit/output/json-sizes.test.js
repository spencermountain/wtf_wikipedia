import test from 'tape'
import wtf from '../../lib/index.js'
import readFile from '../../lib/_cachedPage.js'

const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
const str = `
{{Infobox person
| name = Jane Doe
| occupation = [[Writer]]
}}
'''Jane Doe''' is a [[writer]] from [[Toronto]].<ref>{{cite web|url=http://x.com|title=X}}</ref> She wrote {{convert|1|km}} of text.
[[File:Jane.jpg|thumb|A [[portrait]] of Jane]]
* one [[Item]]
* two

{|
! Name !! Year
|-
| [[Alpha]] || 1999
|}

== Career ==
Second section.
`

// every key of one size is also in the next
const isSubset = (a, b) => Object.keys(a).every((k) => Object.hasOwn(b, k))
const kinds = ['paragraphs', 'lists', 'images', 'tables']

test('json sizes only add keys', (t) => {
  const doc = wtf(str)
  const outputs = sizes.map((f) => doc.json(f))
  for (let i = 1; i < outputs.length; i += 1) {
    const [prev, next] = [outputs[i - 1], outputs[i]]
    t.ok(isSubset(prev, next), `document ${sizes[i - 1]} ⊂ ${sizes[i]}`)
    if (prev.sections) {
      t.ok(isSubset(prev.sections[0], next.sections[0]), `section ${sizes[i - 1]} ⊂ ${sizes[i]}`)
      kinds.forEach((kind) => {
        prev.sections[0][kind].forEach((part, n) => {
          t.ok(isSubset(part, next.sections[0][kind][n]), `${kind} ${sizes[i - 1]} ⊂ ${sizes[i]}`)
        })
      })
    }
  }
  t.end()
})

test('xs - page metadata only', (t) => {
  const json = wtf(str).json('xs')
  t.deepEqual(
    Object.keys(json).sort(),
    ['categories', 'description', 'image', 'intro', 'isDisambiguation', 'isStub', 'pageID', 'redirect', 'title'],
    'xs keys'
  )
  t.equal(json.pageID, null, 'unknown metadata is null')
  t.equal(json.redirect, null, 'redirect is always present')
  t.equal(json.intro, 'Jane Doe is a writer from Toronto.', 'intro')
  t.equal(json.image, 'https://en.wikipedia.org/wiki/Special:Redirect/file/Jane.jpg', 'image is a full-size url')
  t.equal(json.sections, undefined, 'no sections')
  t.equal(json.infobox, undefined, 'no infobox')
  t.end()
})

test('sm - infobox fields and parts as text', (t) => {
  const json = wtf(str).json('sm')
  t.deepEqual(json.infobox, { template: 'Infobox person', kind: 'infobox', display: 'block', text: '', data: { name: { text: 'Jane Doe' }, occupation: { text: 'Writer' } } }, 'infobox fields are text')
  const lead = json.sections[0]
  t.deepEqual(Object.keys(lead).sort(), ['depth', 'images', 'index', 'lists', 'paragraphs', 'tables', 'title'], 'section keys')
  t.equal(lead.title, '', 'title is a string')
  // every part carries its place among the parts - the infobox is part 0
  t.deepEqual(lead.paragraphs, [{ text: 'Jane Doe is a writer from Toronto. She wrote 1 kilometre (0.62 mi) of text.', order: 1 }], 'paragraphs are text')
  t.deepEqual(lead.images, [{ text: 'A portrait of Jane', order: 2 }], 'an image is its caption')
  t.deepEqual(lead.lists, [{ text: ' * one Item\n * two', order: 3 }], 'lists are text')
  t.deepEqual(lead.tables, [{ text: 'Name\tYear\nAlpha\t1999', order: 4 }], 'tables are text')
  t.equal(json.sections[1].title, 'Career', 'second section')
  t.end()
})

test('md - structure, templates, references', (t) => {
  const json = wtf(str).json('md')
  const lead = json.sections[0]
  t.equal(lead.templates.length, 1, 'the infobox is a template; convert was rendered to text')
  t.equal(lead.templates[0].kind, 'infobox', 'infobox is a template')
  t.equal(lead.templates[0].order, 0, 'the infobox is the first part')
  t.equal(lead.references.length, 1, 'reference')
  const [para, image, list, table] = [lead.paragraphs[0], lead.images[0], lead.lists[0], lead.tables[0]]
  t.deepEqual(Object.keys(para), ['text', 'order'], 'paragraph has no structure yet')
  t.equal(image.file, 'File:Jane.jpg', 'image file')
  t.deepEqual(Object.keys(image), ['text', 'order', 'file', 'url'], 'the caption is the text')
  t.deepEqual(list.items, [{ text: 'one Item' }, { text: 'two' }], 'list items are text only')
  t.deepEqual(table.rows[0].name, { text: 'Alpha' }, 'cells are text only')
  t.equal(json.links, undefined, 'no root links')
  t.end()
})

test('lg - sentences and links on every block', (t) => {
  const doc = wtf(str)
  const json = doc.json('lg')
  const lead = json.sections[0]
  const [para, image, list, table] = [lead.paragraphs[0], lead.images[0], lead.lists[0], lead.tables[0]]
  t.equal(para.sentences.length, 2, 'sentences')
  t.deepEqual(para.sentences[0].links.map((l) => l.page), ['Writer', 'Toronto'], 'sentence links')
  t.equal(para.sentences[0].bolds[0].text, 'Jane Doe', 'bolds')
  t.deepEqual(para.images, [], 'no inline images')
  t.equal(image.links[0].page, 'Portrait', 'caption links')
  t.equal(list.items[0].links[0].page, 'Item', 'list links')
  t.equal(table.rows[0].name.links[0].page, 'Alpha', 'cell links')
  t.deepEqual(doc.json(), json, 'lg is the default')
  t.deepEqual(doc.json({ sentences: false }), json, 'an options object means the default')
  t.equal(json.wiki, undefined, 'no wikitext')
  t.end()
})

test('xl - wikitext everywhere', (t) => {
  const json = wtf(str).json('xl')
  t.ok(json.wiki.includes('Infobox person'), 'document wiki')
  t.ok(json.sections[0].wiki.includes('Jane Doe'), 'section wiki')
  t.ok(json.sections[0].paragraphs[0].wiki.includes('Jane Doe'), 'paragraph wiki')
  t.ok(json.sections[0].images[0].wiki.includes('File:Jane.jpg'), 'image wiki')
  t.ok(json.sections[0].templates[0].wiki.includes('Infobox person'), 'template wiki')
  t.end()
})

test('sizes on a real page', (t) => {
  const doc = readFile('Royal-Cinema')
  const lengths = sizes.map((f) => JSON.stringify(doc.json(f)).length)
  for (let i = 1; i < lengths.length; i += 1) {
    t.ok(lengths[i] > lengths[i - 1], `${sizes[i]} is bigger than ${sizes[i - 1]}`)
  }
  const sm = doc.json('sm')
  t.equal(sm.infobox.template.toLowerCase().includes('infobox'), true, 'infobox template name')
  t.equal(typeof sm.infobox.data.name.text, 'string', 'infobox values are text blocks')
  t.equal(sm.infobox.links, undefined, 'no template-level links')
  t.ok(sm.sections.every((s) => s.tables.every((p) => p.rows === undefined)), 'sm tables have no rows')
  const orders = (s) => kinds.flatMap((k) => s[k].map((p) => p.order))
  t.ok(sm.sections.every((s) => orders(s).every((n) => Number.isInteger(n)) && new Set(orders(s)).size === orders(s).length), 'every part has a distinct order')
  t.end()
})
