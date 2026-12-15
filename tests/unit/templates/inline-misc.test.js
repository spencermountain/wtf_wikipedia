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
