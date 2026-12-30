import test from 'tape'
import wtf from '../../lib/index.js'

const check = (t, cases) => {
  cases.forEach(([input, want]) => {
    t.equal(wtf(input).text(), want, input)
  })
}

test('text-colour wrappers keep their text', (t) => {
  check(t, [
    ['{{red|stop}} and {{green|go}}', 'stop and go'],
    ["{{white|'''Brown'''}}", 'Brown'],
    ['{{navy (color)|1}} {{dark red|2}} {{gray|3}}', '1 2 3'],
  ])
  t.end()
})

test('small reference and talk-page wrappers', (t) => {
  check(t, [
    ['{{usurped|1=[https://example.com "Agassi"]}}', '"Agassi"'],
    ['see {{oldid2|1284006861|this April 2025 edit}}', 'see this April 2025 edit'],
    ['{{updated|3 September 2026}}', 'As of 3 September 2026'],
  ])
  t.end()
})

test('century name from decade or year', (t) => {
  check(t, [
    ['{{century name from decade or year|1800s}}', '19th century'],
    ['{{Century name from decade or year|2003}}', '21st century'],
    ['{{century name from decade or year|1850|dash=yes}}', '19th-century'],
    ['{{century name from decade or year|1900}}', '19th century'],
    ['{{century name from decade or year|1900s}}', '20th century'],
    ['{{century name from decade or year|2000}}', '20th century'],
    ['{{century name from decade or year|100}}', '1st century'],
  ])
  t.end()
})

test('century', (t) => {
  check(t, [
    ['{{century|1}}', '1'],
    ['{{century|100}}', '1'],
    ['{{century|101}}', '2'],
    ['{{century|1999}}', '20'],
    ['{{century|2000}}', '20'],
    ['{{century|2001}}', '21'],
    ['{{century|-50}}', '-1'],
  ])
  t.end()
})

test('deg2hms', (t) => {
  check(t, [
    ['{{Deg2HMS|83.82}}', '05h 35m 16.8s'],
    ['{{Deg2HMS|-15}}', '23h 00m 00.0s'],
    // rounded seconds carry into the minutes, hours and day
    ['{{Deg2HMS|83.5}}', '05h 34m 00.0s'],
    ['{{Deg2HMS|15.25}}', '01h 01m 00.0s'],
    ['{{Deg2HMS|359.9999}}', '00h 00m 00.0s'],
  ])
  t.end()
})

test('years ago', (t) => {
  const year = new Date().getFullYear()
  check(t, [
    ['{{years ago|1990}}', String(year - 1990)],
    ['{{years or months ago|1990}}', `${year - 1990} years ago`],
    ['{{Years or months ago|{{#expr:1873-1}}}}', `${year - 1872} years ago`],
  ])
  t.end()
})

test('section link with a hash', (t) => {
  check(t, [
    ['{{slink|List of seas#Atlantic Ocean}}', 'List of seas § Atlantic Ocean'],
    ['{{section link|Foo#Bar|nopage=y}}', '§ Bar'],
  ])
  const link = wtf('{{slink|List of seas#Atlantic Ocean}}').links()[0].json()
  t.equal(link.page, 'List of seas', 'links the page')
  t.equal(link.anchor, 'Atlantic Ocean', 'with the section anchor')
  t.end()
})

test('height shows both systems', (t) => {
  check(t, [
    ['{{height|ft=5|in=11}}', '5 ft 11 in (1.80 m)'],
    ['{{height|m=1.80}}', '1.80 m (5 ft 11 in)'],
    ['{{height|cm=180}}', '180 cm (5 ft 11 in)'],
    ['{{height|ft=6}}', '6 ft (1.83 m)'],
  ])
  t.end()
})

test('marriage dates show as years', (t) => {
  check(t, [
    ['{{marriage|[[Mary Todd Lincoln|Mary Todd]]|November 4, 1842}}', 'Mary Todd (m. 1842)'],
    ['{{marriage|John Smith|1 January 1895|December 31, 1905}}', 'John Smith (m. 1895–1905)'],
    ['{{marriage|John Doe|1885|July 27, 1888|end=d.}}', 'John Doe (m. 1885; died 1888)'],
  ])
  t.equal(
    wtf('{{marriage|Jo|November 4, 1842}}').templates()[0].json().data.from.text,
    'November 4, 1842',
    'data keeps the full date'
  )
  t.end()
})

test('birth year and age is a range without a month', (t) => {
  const year = new Date().getFullYear()
  t.equal(wtf('{{birth year and age|1967}}').text(), `1967 (age ${year - 1968}–${year - 1967})`, 'year only')
  t.match(wtf('{{birth year and age|1967|6}}').text(), /^June 1967 \(age \d+\)$/, 'with a month')
  t.end()
})

test('photosynthesis pathways', (t) => {
  check(t, [['In contrast to {{c4}} metabolism, {{c3}} plants.', 'In contrast to C₄ metabolism, C₃ plants.']])
  t.end()
})

test('blockquote with a positional author and empty source', (t) => {
  const str = `he wrote:\n{{blockquote| It is constitutional to take from oligarchy. |Aristotle. ''Politics'', Book 4|source=}}`
  // a blockquote on its own line is a part of its own, so it sits below the line that introduces it
  t.equal(wtf(str).text(), 'he wrote:\n\n"It is constitutional to take from oligarchy."', 'quote text kept')
  t.end()
})

test('a list template inside an image caption', (t) => {
  const str = 'Before. [[File:Chloroplast.svg|thumb|Parts: {{ordered list|outer|inner}} end]] After.\n\nNext.'
  const doc = wtf(str)
  t.equal(doc.text(), 'Before. After.\n\nNext.', 'file link does not leak')
  t.equal(doc.images().length, 1, 'image found')
  t.equal(doc.paragraphs().length, 2, 'paragraphs intact')
  t.end()
})
