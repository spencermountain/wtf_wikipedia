import test from 'tape'
import wtf from '../../lib/index.js'

test('video game release - more than four regions', (t) => {
  const pairs = [
    ['NA', 'January 1, 2016'],
    ['EU', 'January 2, 2016'],
    ['AU', 'January 4, 2016'],
    ['SEA', 'January 13, 2016'],
    ['AS', 'January 14, 2016'],
    ['SA', 'January 15, 2016'],
    ['OC', 'January 16, 2016'],
    ['WW', 'January 17, 2016'],
  ]
  const toText = (arr) => arr.map(([region, date]) => `${region}: ${date}`).join('\n\n')
  for (const n of [1, 4, 5, 8]) {
    const some = pairs.slice(0, n)
    const doc = wtf(`{{Video game release|${some.flat().join('|')}}}`)
    t.equal(doc.text(), toText(some), `${n} regions in the text`)
    t.deepEqual(
      doc.template().json().data.releases,
      some.map(([region, date]) => ({ region: { text: region }, date: { text: date } })),
      `${n} regions in the data`
    )
  }
  const named = wtf(`{{vgrelease|class=nowrap|${pairs.slice(0, 5).flat().join('|')}}}`)
  t.equal(named.text(), toText(pairs.slice(0, 5)), 'a named parameter is not a region')
  t.end()
})
