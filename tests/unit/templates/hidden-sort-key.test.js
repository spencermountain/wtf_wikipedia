import test from 'tape'
import wtf from '../../lib/index.js'

test('{{hs}} is a hidden sort key, and {{HS}} is a ship', (t) => {
  const arr = [
    ['{{hs|1}}first', 'first', []],
    ['{{Hs|Smith}}[[John Smith]]', 'John Smith', ['John Smith']],
    ['{{ hs |2}}second', 'second', []],
    // the name is case-sensitive after the first letter
    ['the {{HS|Averof}}', 'the HS Averof', ['HS Averof']],
    ['the {{HS|Psara|F454}}', 'the HS Psara (F454)', ['HS Psara (F454)']],
  ]
  arr.forEach(([str, text, links]) => {
    const doc = wtf(str)
    t.equal(doc.text(), text, str)
    t.deepEqual(
      doc.links().map((l) => l.page()),
      links,
      `links of ${str}`
    )
  })
  t.end()
})

test('{{hs}} adds nothing to a table cell', (t) => {
  const doc = wtf(`{| class="wikitable sortable"
! State !! Votes
|-
| {{hs|Texas}}[[Texas]] || {{hs|1}} 5,259,126
|}`)
  const [row] = doc.tables()[0].json().rows
  t.equal(row.state.text, 'Texas', 'cell with a link')
  t.equal(row.votes.text, '5,259,126', 'cell with a number')
  t.deepEqual(
    doc.links().map((l) => l.page()),
    ['Texas'],
    'no link to a ship'
  )
  t.end()
})
