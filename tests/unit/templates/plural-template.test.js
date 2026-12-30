import test from 'tape'
import wtf from '../../lib/index.js'

test('plural template', (t) => {
  let arr = [
    // a given plural
    ['{{plural|2|foot|feet}}', '2 feet'],
    ['{{plural|1|foot|feet}}', '1 foot'],
    ['{{plural|3|wolf|wolves}}', '3 wolves'],
    // vowel and y
    ['{{plural|2|day}}', '2 days'],
    ['{{plural|2|key}}', '2 keys'],
    ['{{plural|1.5|Monday}}', '1.5 Mondays'],
    ['{{plural|2|fly}}', '2 flies'],
    // numbers
    ['{{plural|1,000|mile}}', '1,000 miles'],
    ['{{plural|0|dog}}', '0 dogs'],
    ['{{plural|-1|dog}}', '-1 dog'],
    ['{{plural||dog}}', 'dogs'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
