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

test('json sizes only add keys', (t) => {
  const doc = wtf(str)
  const outputs = sizes.map((f) => doc.json(f))
  for (let i = 1; i < outputs.length; i += 1) {
    const [prev, next] = [outputs[i - 1], outputs[i]]
    t.ok(isSubset(prev, next), `document ${sizes[i - 1]} ⊂ ${sizes[i]}`)
    if (prev.sections) {
      t.ok(isSubset(prev.sections[0], next.sections[0]), `section ${sizes[i - 1]} ⊂ ${sizes[i]}`)
      prev.sections[0].parts.forEach((part, n) => {
        t.ok(isSubset(part, next.sections[0].parts[n]), `${part.kind} part ${sizes[i - 1]} ⊂ ${sizes[i]}`)
      })
    }
  }
  t.end()
})

test('xs - page metadata only', (t) => {
  const json = wtf(str).json('xs')
  t.deepEqual(
    Object.keys(json).sort(),
    ['categories', 'description', 'image', 'intro', 'isDisambiguation', 'isRedirect', 'isStub', 'pageID', 'redirectTo', 'title', 'wikidata'],
    'xs keys'
  )
  t.equal(json.pageID, null, 'unknown metadata is null')
  t.equal(json.redirectTo, null, 'redirectTo is always present')
  t.equal(json.intro, 'Jane Doe is a writer from Toronto.', 'intro')
  t.equal(json.image, 'https://en.wikipedia.org/wiki/Special:Redirect/file/Jane.jpg', 'image is a full-size url')
  t.equal(json.sections, undefined, 'no sections')
  t.equal(json.infobox, undefined, 'no infobox')
  t.end()
})

test('sm - infobox strings and parts as text', (t) => {
  const json = wtf(str).json('sm')
  t.deepEqual(json.infobox, { template: 'Infobox person', data: { name: 'Jane Doe', occupation: 'Writer' } }, 'flat infobox')
  const lead = json.sections[0]
  t.deepEqual(Object.keys(lead).sort(), ['depth', 'index', 'parts', 'title'], 'section keys')
  t.equal(lead.title, '', 'title is a string')
  t.deepEqual(
    lead.parts,
    [
      { kind: 'paragraph', text: 'Jane Doe is a writer from Toronto. She wrote 1 kilometre (0.62 mi) of text.' },
      { kind: 'image', text: 'A portrait of Jane' },
      { kind: 'list', text: ' * one Item\n * two' },
      { kind: 'table', text: 'Name\tYear\nAlpha\t1999' },
    ],
    'parts are kind and text'
  )
  t.equal(json.sections[1].title, 'Career', 'second section')
  t.equal(json.links, undefined, 'no links yet')
  t.end()
})

test('md - structure, templates, references, links', (t) => {
  const json = wtf(str).json('md')
  const lead = json.sections[0]
  t.equal(lead.templates.length, 1, 'the infobox is a template; convert was rendered to text')
  t.equal(lead.templates[0].kind, 'infobox', 'infobox is a template')
  t.equal(lead.references.length, 1, 'reference')
  const [para, image, list, table] = lead.parts
  t.deepEqual(para.data, {}, 'paragraph has no structure yet')
  t.equal(image.data.file, 'File:Jane.jpg', 'image file')
  t.deepEqual(image.data.caption, { text: 'A portrait of Jane' }, 'caption is text only')
  t.deepEqual(list.data.items, [{ text: 'one Item' }, { text: 'two' }], 'list items are text only')
  t.deepEqual(table.data.rows[0].name, { text: 'Alpha' }, 'cells are text only')
  t.ok(json.links.length > 5, 'root links')
  t.ok(json.links.some((l) => l.page === 'Writer'), 'includes infobox links')
  t.ok(json.links.some((l) => l.page === 'Portrait'), 'includes caption links')
  t.ok(json.links.some((l) => l.page === 'Alpha'), 'includes table links')
  t.ok(json.links.some((l) => l.page === 'Item'), 'includes list links')
  t.end()
})

test('lg - sentences and links on every block', (t) => {
  const doc = wtf(str)
  const json = doc.json('lg')
  const [para, image, list, table] = json.sections[0].parts
  t.equal(para.data.sentences.length, 2, 'sentences')
  t.deepEqual(para.data.sentences[0].links.map((l) => l.page), ['Writer', 'Toronto'], 'sentence links')
  t.equal(para.data.sentences[0].bolds[0].text, 'Jane Doe', 'bolds')
  t.deepEqual(para.data.images, [], 'no inline images')
  t.equal(image.data.caption.links[0].page, 'Portrait', 'caption links')
  t.equal(list.data.items[0].links[0].page, 'Item', 'list links')
  t.equal(table.data.rows[0].name.links[0].page, 'Alpha', 'cell links')
  t.deepEqual(doc.json(), json, 'lg is the default')
  t.deepEqual(doc.json({ sentences: false }), json, 'an options object means the default')
  t.equal(json.wiki, undefined, 'no wikitext')
  t.end()
})

test('xl - wikitext everywhere', (t) => {
  const json = wtf(str).json('xl')
  t.ok(json.wiki.includes('Infobox person'), 'document wiki')
  t.ok(json.sections[0].wiki.includes('Jane Doe'), 'section wiki')
  t.ok(json.sections[0].parts[0].data.wiki.includes('Jane Doe'), 'paragraph wiki')
  t.ok(json.sections[0].parts[1].data.wiki.includes('File:Jane.jpg'), 'image wiki')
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
  t.equal(typeof sm.infobox.data.name, 'string', 'infobox values are strings')
  t.ok(sm.sections.every((s) => s.parts.every((p) => p.data === undefined)), 'sm parts have no data')
  t.end()
})
