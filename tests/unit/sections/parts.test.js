import test from 'tape'
import wtf from '../../lib/index.js'
import splitParts from '../../../src/parse/02-section/06-parts/split.ts'

const kinds = (str) => splitParts(str).map((p) => p.kind)

test('splitParts - order of parts', (t) => {
  t.deepEqual(kinds('a\n\n{|\n|b\n|}\n\nc'), ['paragraph', 'table', 'paragraph'], 'table between paragraphs')
  t.deepEqual(kinds('{|\n|b\n|}\nc'), ['table', 'paragraph'], 'table first')
  t.deepEqual(kinds('a\n\n{|\n|b\n|}'), ['paragraph', 'table'], 'table last')
  t.deepEqual(kinds('{|\n|a\n|}\n\n{|\n|b\n|}'), ['table', 'table'], 'two tables')
  t.deepEqual(kinds('a\n* x\n* y\nb'), ['paragraph', 'list', 'paragraph'], 'a list ends the paragraph before it')
  t.deepEqual(kinds('* x\n* y\n\n* z'), ['list', 'list'], 'a blank line separates lists')
  t.deepEqual(kinds('a\n[[File:x.jpg|thumb|cap]]\nb'), ['paragraph', 'image', 'paragraph'], 'a standalone image ends the paragraph')
  t.deepEqual(kinds('[[File:x.jpg|thumb|cap]]\n* a\n{|\n|b\n|}\ntext'), ['image', 'list', 'table', 'paragraph'], 'all four kinds')
  t.deepEqual(splitParts('a\n\n{|\n|b\n|}\n\nc').map((p) => p.wiki), ['a', '{|\n|b\n|}', 'c'], 'wikitext of each part')
  t.end()
})

test('splitParts - paragraphs', (t) => {
  t.deepEqual(kinds('a\n\nb\n\n\n\nc'), ['paragraph', 'paragraph', 'paragraph'], 'blank lines separate paragraphs')
  t.deepEqual(kinds('a\n \t\nb'), ['paragraph', 'paragraph'], 'a whitespace-only line is blank')
  t.deepEqual(kinds('a\nb\nc'), ['paragraph'], 'single newlines stay in one paragraph')
  t.deepEqual(kinds('a [[File:x.jpg|20px]] b'), ['paragraph'], 'an inline image stays in its paragraph')
  t.deepEqual(kinds('\n\n  \n'), [], 'nothing but whitespace')
  t.deepEqual(kinds(''), [], 'empty string')
  t.end()
})

test('splitParts - images', (t) => {
  t.deepEqual(kinds('[[File:x.jpg|thumb|a [[link]] in the caption]]'), ['image'], 'nested link in caption')
  t.deepEqual(kinds('[[File:x.jpg|thumb|caption\nover two lines]]'), ['image'], 'caption spanning lines')
  t.deepEqual(kinds('[[File:x.jpg|thumb|a]] [[File:y.jpg|thumb|b]]'), ['paragraph'], 'two images on one line are not a block image')
  t.deepEqual(kinds('* [[File:x.jpg|thumb|a]]'), ['list'], 'an image in a list item is a list')
  t.deepEqual(kinds('[[Not a file]]'), ['paragraph'], 'a plain link is prose')
  t.end()
})

test('splitParts - nested and broken tables', (t) => {
  const nested = splitParts('a\n{|\n|b\n{|\n|c\n|}\n|d\n|}\ne')
  t.deepEqual(nested.map((p) => p.kind), ['paragraph', 'table', 'table', 'paragraph'], 'inner and outer tables')
  t.equal(nested[1].wiki, '{|\n|c\n|}', 'inner table comes first')
  t.equal(nested[2].wiki, '{|\n|b\n|d\n|}', 'outer table excludes the inner one')
  // an unclosed '{|' is prose, and its '|b' row is a list line
  t.deepEqual(kinds('a\n{|\n|b\nc'), ['paragraph', 'list', 'paragraph'], 'an unclosed table is not a table')
  t.deepEqual(kinds('a\n|}\nb'), ['paragraph', 'list', 'paragraph'], 'a stray close is not a table')
  t.deepEqual(kinds('a\n{|\n|b\n{|\n|c\n|}\ne'), ['paragraph', 'list', 'table', 'paragraph'], 'only the closed inner table counts')
  t.end()
})

test('parts - through the api', (t) => {
  const doc = wtf(`
intro text.
[[File:Lead.jpg|thumb|the lead image]]
* one
* two

{|
| first
|}

middle text, with an inline [[File:Icon.png|20px]] image.

== Later ==
after text.
{|
| third
|}
`)
  const lead = doc.sections()[0]
  t.deepEqual(lead.parts().map((p) => p.kind), ['paragraph', 'image', 'list', 'table', 'paragraph'], 'lead parts in page order')
  t.equal(lead.tables()[0].json().data.rows[0].col1.text, 'first', 'first table')
  t.deepEqual(lead.paragraphs().map((p) => p.text()), ['intro text.', 'middle text, with an inline image.'], 'paragraphs are prose only')
  t.deepEqual(lead.images().map((i) => i.file()), ['File:Lead.jpg', 'File:Icon.png'], 'block and inline images, in order')
  t.equal(lead.paragraphs()[1].images().length, 1, 'inline image stays with its paragraph')
  t.equal(lead.lists().length, 1, 'list')
  t.equal(doc.section('Later').parts().length, 2, 'later section parts')
  t.equal(doc.tables().length, 2, 'all tables')
  t.equal(doc.text(), 'intro text.\n * one\n * two\n\nmiddle text, with an inline image.\n\nafter text.', 'text follows the parts')
  t.end()
})

test('parts - text joins', (t) => {
  t.equal(wtf('a\n* x\n* y').text(), 'a\n * x\n * y', 'list right after its paragraph sits one line below')
  t.equal(wtf('a\n\n* x\n* y').text(), 'a\n * x\n * y', 'a blank line before a list is the same')
  t.equal(wtf('* x\n* y\n\na').text(), ' * x\n * y\n\na', 'a lone list has no leading newline')
  t.equal(wtf('* x\n\n* y').text(), ' * x\n\n * y', 'two lists are separated')
  t.end()
})
