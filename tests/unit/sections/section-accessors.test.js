import test from 'tape'
import wtf from '../../lib/index.js'

// one small page exercises every Section accessor - real values, no cached pages
const PAGE = `'''Testville''' is a small test page. It has two sentences.
{{Infobox person
| name = Jane Doe
| age = 44
}}
{{coord|43.65|-79.38|display=title}}

==History==
The [[Rome|city]] was founded in 1904. It grew [[quickly]].

A second paragraph, with a [[Fun|link]] here.

===Early days===
* one fish
* two fish
[[File:Crest.jpg|thumb|the crest]]
Nested text here.<ref>{{cite web|url=http://example.com|title=Some Ref}}</ref>

{| class="wikitable"
! name !! age
|-
| jane || 40
|}

==Career==
Career text goes here.

==See also==
* [[Other page]]
`
const doc = wtf(PAGE)

test('section - title / depth / index', (t) => {
  const shape = doc.sections().map((s) => [s.title(), s.depth(), s.index()])
  t.deepEqual(
    shape,
    [
      ['', 0, 0],
      ['History', 0, 1],
      ['Early days', 1, 2],
      ['Career', 0, 3],
      ['See also', 0, 4],
    ],
    'section heading properties'
  )
  t.end()
})

test('section - sentences', (t) => {
  const sec = doc.section('history')
  t.deepEqual(
    sec.sentences().map((s) => s.text()),
    ['The city was founded in 1904.', 'It grew quickly.', 'A second paragraph, with a link here.'],
    'sentence texts'
  )
  t.equal(sec.sentences()[1].text(), 'It grew quickly.', 'sentence by index')
  t.equal(sec.sentences()[0].text(), 'The city was founded in 1904.', 'first sentence')
  t.equal(sec.sentences()[9], undefined, 'missing index is undefined')
  t.end()
})

test('section - paragraphs', (t) => {
  const sec = doc.section('history')
  t.deepEqual(
    sec.paragraphs().map((p) => p.sentences().length),
    [2, 1],
    'two paragraphs'
  )
  t.equal(sec.paragraphs()[1].text(), 'A second paragraph, with a link here.', 'paragraph by index')
  t.equal(sec.paragraphs()[0].sentences().length, 2, 'first paragraph')
  t.end()
})

test('section - links', (t) => {
  const sec = doc.section('history')
  // a page name gets its first letter capitalized, as mediawiki does
  t.deepEqual(
    sec.links().map((l) => l.page()),
    ['Rome', 'Quickly', 'Fun'],
    'link targets'
  )
  t.equal(sec.links()[1].page(), 'Quickly', 'link by index')
  t.equal(doc.section('career').links()[0], undefined, 'no links is undefined')
  t.end()
})

test('section - tables', (t) => {
  const sec = doc.section('early days')
  t.deepEqual(
    sec.tables().map((tb) => tb.rows()),
    [[{ name: 'jane', age: '40' }]],
    'table values'
  )
  t.deepEqual(sec.tables()[0].rows(), [{ name: 'jane', age: '40' }], 'table by index')
  t.equal(doc.section('career').tables()[0], undefined, 'no tables is undefined')
  t.end()
})

test('section - templates', (t) => {
  const sec = doc.sections()[0]
  // the infobox is a template too, listed with kind 'infobox'
  t.deepEqual(
    sec.templates().map((tm) => tm.json()),
    [
      {
        template: 'Infobox person',
        kind: 'infobox',
        display: 'block',
        text: '',
        data: { name: { text: 'Jane Doe' }, age: { text: '44' } },
      },
      {
        template: 'coord',
        kind: 'coord',
        display: 'inline',
        text: '',
        data: {
          display: { text: 'title' },
          lat: { text: '43.65', number: 43.65 },
          lon: { text: '-79.38', number: -79.38 },
        },
      },
    ],
    'template JSON'
  )
  t.equal(sec.templates('coord').length, 1, 'templates by name')
  t.equal(sec.templates('coord')[0].json().data.lat.number, 43.65, 'template by name')
  t.equal(sec.templates('infobox').length, 1, 'templates by kind')
  t.ok(doc.section('history').templates().length === 0, 'no templates')
  t.end()
})

test('section - coordinates', (t) => {
  const sec = doc.sections()[0]
  t.deepEqual(
    sec.coordinates(),
    [{ display: 'title', lat: 43.65, lon: -79.38, wiki: '{{coord|43.65|-79.38|display=title}}' }],
    'coordinates'
  )
  t.equal(sec.coordinates()[0].lat, 43.65, 'first coordinate')
  t.equal(doc.section('career').coordinates()[0], undefined, 'no coordinates is undefined')
  t.end()
})

test('section - lists', (t) => {
  const sec = doc.section('early days')
  t.deepEqual(
    sec.lists().map((l) => l.lines().map((s) => s.text())),
    [['one fish', 'two fish']],
    'list lines'
  )
  t.equal(sec.lists()[0].lines().length, 2, 'list by index')
  t.equal(doc.section('career').lists()[0], undefined, 'no lists is undefined')
  t.end()
})

test('section - images', (t) => {
  const sec = doc.section('early days')
  t.deepEqual(
    sec.images().map((i) => [i.file(), i.caption()]),
    [['File:Crest.jpg', 'the crest']],
    'image filenames and captions'
  )
  t.equal(sec.images()[0].url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Crest.jpg', 'image URL')
  t.equal(doc.section('career').images()[0], undefined, 'no images is undefined')
  t.ok(doc.sections()[0].images().length === 0, 'infobox-only section has no images')
  t.end()
})

test('section - references', (t) => {
  const sec = doc.section('early days')
  t.deepEqual(
    sec.references().map((r) => r.title()),
    ['Some Ref'],
    'reference titles'
  )
  t.equal(sec.citations()[0].title(), 'Some Ref', 'citation alias')
  t.equal(doc.section('career').references()[0], undefined, 'no references is undefined')
  t.end()
})

test('section - interwiki', (t) => {
  t.ok(doc.section('history').links().interwiki().length === 0, 'internal links are not interwiki')
  const d2 = wtf('==Also==\nsee [[Rome]] and [[fr:Paris]] here.')
  t.deepEqual(
    d2
      .section('also')
      .links()
      .interwiki()
      .map((l) => l.json()),
    [{ type: 'interwiki', page: 'Paris', text: '', lang: 'fr', inline: false }],
    'interwiki links only'
  )
  t.deepEqual(
    d2
      .links()
      .interwiki()
      .map((l) => l.page()),
    ['Paris'],
    'doc-level too'
  )
  t.end()
})

test('section - text / json / wikitext', (t) => {
  const sec = doc.section('career')
  t.equal(sec.text(), 'Career text goes here.', 'section text')
  t.equal(sec.wikitext(), '\nCareer text goes here.\n', 'section wikitext')
  t.deepEqual(
    sec.json(),
    {
      title: 'Career',
      depth: 0,
      index: 3,
      paragraphs: [{ text: 'Career text goes here.', order: 0, sentences: [{ text: 'Career text goes here.' }], images: [] }],
      lists: [],
      images: [],
      tables: [],
      templates: [],
      references: [],
    },
    'section JSON'
  )
  t.end()
})
