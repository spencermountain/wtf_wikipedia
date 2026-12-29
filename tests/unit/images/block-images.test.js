import test from 'tape'
import wtf from '../../lib/index.js'

const cellRow = (cell) => `{|
! Award
! Year
|-
| ${cell}
| 1920
|}`

test('table cell: piped file link leaves no filename in text', (t) => {
  const doc = wtf(cellRow('[[File:POL Virtuti Militari Srebrny BAR.svg|80px]] Silver Cross of [[Virtuti Militari]]'))
  const table = doc.tables()[0]
  t.equal(table.json().rows[0].award.text, 'Silver Cross of Virtuti Militari', 'cell text')
  t.equal(table.json().rows[0].award.links[0].page, 'Virtuti Militari', 'cell link survives')
  t.equal(table.text().includes('.svg'), false, 'filename not in table text')
  t.end()
})

test('table cell: unpiped file link is removed', (t) => {
  const doc = wtf(cellRow('[[File:US Legion of Merit Chief C]] Legion of Merit'))
  const cell = doc.tables()[0].json().rows[0].award
  t.equal(cell.text, 'Legion of Merit', 'cell text')
  t.equal(cell.images.length, 1, 'one image')
  t.equal(cell.images[0].file, 'File:US_Legion_of_Merit_Chief_C', 'file without extension')
  t.end()
})

test('table cell: images reach Table.images and Section.images', (t) => {
  const doc = wtf(cellRow('[[File:A.jpg|80px]] and [[File:B.png|thumb|a caption]]'))
  const table = doc.tables()[0]
  t.deepEqual(table.images().map((i) => i.file()), ['File:A.jpg', 'File:B.png'], 'Table.images()')
  t.deepEqual(doc.sections()[0].images().map((i) => i.file()), ['File:A.jpg', 'File:B.png'], 'Section.images()')
  t.equal(doc.images().length, 2, 'Document.images()')
  t.equal(table.images()[1].caption(), 'a caption', 'caption kept')
  t.equal(table.cells().images().length, 2, 'Blocks.images()')
  t.end()
})

test('table cell: image in a header cell', (t) => {
  const doc = wtf(`{|
! [[File:Flag.svg|20px]] Country
! Medals
|-
| Poland
| 3
|}`)
  const table = doc.tables()[0]
  t.equal(table.headers()[0].text(), 'Country', 'header text')
  t.equal(table.headers()[0].images()[0].file(), 'File:Flag.svg', 'header image')
  t.equal(table.json().rows[0].country.text, 'Poland', 'column key from clean header')
  t.end()
})

test('table cell: image-only cell is empty text', (t) => {
  const doc = wtf(cellRow('[[File:Medal.svg|40px]]'))
  const cell = doc.tables()[0].json().rows[0].award
  t.equal(cell.text, '', 'empty cell text')
  t.equal(cell.images.length, 1, 'image kept')
  t.equal(doc.tables()[0].rows()[0].award, '', 'rows() gives empty string')
  t.end()
})

test('table cell: json only carries images where there is one', (t) => {
  const doc = wtf(cellRow('[[File:Medal.svg|40px]] Medal'))
  const row = doc.tables()[0].json().rows[0]
  t.ok(Array.isArray(row.award.images), 'cell with image has images')
  t.equal(row.year.images, undefined, 'plain cell has no images key')
  t.equal(doc.tables()[0].json('md').rows[0].award.images, undefined, 'images arrive at lg')
  t.equal(doc.tables()[0].json('xl').rows[0].award.images[0].wiki, '[[File:Medal.svg|40px]]', 'wiki at xl')
  t.end()
})

test('table cell: [[:File:..]] link to a file page stays a link', (t) => {
  const doc = wtf(cellRow('see [[:File:Medal.svg|the medal]]'))
  const cell = doc.tables()[0].json().rows[0].award
  t.equal(cell.text, 'see the medal', 'link text')
  t.equal(cell.images, undefined, 'not an image')
  t.end()
})

test('table cell: language-specific url', (t) => {
  const doc = wtf(cellRow('[[Datei:Foo.jpg|mini]] hallo'), { lang: 'de' })
  t.equal(doc.sections()[0].images()[0].url(), 'https://de.wikipedia.org/wiki/Special:Redirect/file/Foo.jpg', 'de url')
  t.end()
})

test('list item: file links are images, not text', (t) => {
  const str = `
* [[File:POL Virtuti Militari Srebrny BAR.svg|80px]] Silver Cross of [[Virtuti Militari]] of Poland (1920)
* [[File:US Legion of Merit Chief C]]
* plain`
  const doc = wtf(str)
  t.equal(doc.text(), ' * Silver Cross of Virtuti Militari of Poland (1920)\n * plain', 'list text')
  const list = doc.lists()[0]
  t.deepEqual(
    list.images().map((i) => i.file()),
    ['File:POL_Virtuti_Militari_Srebrny_BAR.svg', 'File:US_Legion_of_Merit_Chief_C'],
    'List.images()'
  )
  t.equal(list.items().length, 3, 'image-only item is kept')
  t.equal(list.json().items[2].images, undefined, 'plain item has no images key')
  t.equal(doc.sections()[0].images().length, 2, 'Section.images()')
  t.end()
})

test('section images keep page order across part kinds', (t) => {
  const doc = wtf(`Prose with [[File:Inline.jpg|thumb|cap]] here.
* [[File:ListImg.jpg|80px]] list item
[[File:Standalone.jpg|thumb|alone]]
${cellRow('[[File:TableImg.jpg|80px]] cell')}`)
  const sec = doc.sections()[0]
  t.deepEqual(
    sec.images().map((i) => i.file()),
    ['File:Inline.jpg', 'File:ListImg.jpg', 'File:Standalone.jpg', 'File:TableImg.jpg'],
    'all four, in order'
  )
  t.equal(sec.json().images.length, 1, 'json images are the standalone parts')
  t.end()
})
