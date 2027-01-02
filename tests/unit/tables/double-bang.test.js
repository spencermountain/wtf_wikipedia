import test from 'tape'
import wtf from '../../lib/index.js'

test('!! is text in a data row', (t) => {
  const doc = wtf(`{| class="wikitable"
! Year !! Title !! Role
|-
| 1965 || ''[[Twang!!]]'' || Delphina
|-
| 1989
| Carry on Yakuza!!
| Mrs. Wong
|}`)
  const table = doc.tables()[0]
  t.deepEqual(table.rows(), [
    { year: '1965', title: 'Twang!!', role: 'Delphina' },
    { year: '1989', title: 'Carry on Yakuza!!', role: 'Mrs. Wong' },
  ])
  t.deepEqual(table.links().map((l) => l.page()), ['Twang!!'], 'link is not cut')
  t.end()
})

test('!! and || both split a header row', (t) => {
  const doc = wtf(`{| class="wikitable"
! Year !! Title || Role
|-
! 1965 !! Twang || Delphina
| extra
|-
| 1966 || Foo || Bar
|}`)
  t.deepEqual(doc.tables()[0].headers().map((h) => h.text()), ['Year', 'Title', 'Role'])
  t.deepEqual(doc.tables()[0].rows()[0], { year: '1965', title: 'Twang', role: 'Delphina', col4: 'extra' })
  t.end()
})
