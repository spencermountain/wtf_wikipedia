import test from 'tape'
import wtf from '../../lib/index.js'

test('death date and age with a date that is not complete', (t) => {
  let arr = [
    ['{{death date and age|2000|3|4|1950}}', 'March 4, 2000 (aged 49–50)'],
    ['{{death date and age|2000|3|4|1950|3}}', 'March 4, 2000 (aged 49–50)'],
    ['{{death date and age|2000|3||1950|3|10}}', 'March 2000 (aged 49–50)'],
    ['{{death date and age|2000|||1950|4|2}}', '2000 (aged 49–50)'],
    ['{{death date and age|2001|3|4|2000|df=y}}', '4 March 2001 (aged 0–1)'],
    // the months are enough to know
    ['{{death date and age|2000|3|4|1950|2}}', 'March 4, 2000 (aged 50)'],
    ['{{death date and age|2000|3|4|1950|4}}', 'March 4, 2000 (aged 49)'],
    ['{{death date and age|2000|3||1950|2}}', 'March 2000 (aged 50)'],
    ['{{death date and age|2000|3|4|2000}}', 'March 4, 2000 (aged 0)'],
    // complete dates
    ['{{death date and age|2000|3|4|1950|3|4}}', 'March 4, 2000 (aged 50)'],
    ['{{death date and age|2000|3|4|1950|3|5}}', 'March 4, 2000 (aged 49)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
