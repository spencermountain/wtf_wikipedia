import test from 'tape'
import wtf from '../../lib/index.js'

test('convert ranges and dimensions', (t) => {
  let arr = [
    ['{{convert|5|x|6|m|ft}}', '5 x 6 metres (16 x 20 ft)'],
    ['{{convert|5|x|6|x|7|m|ft}}', '5 x 6 x 7 metres (16 x 20 x 23 ft)'],
    ['{{convert|5|by|6|by|7.5|cm|in|abbr=on}}', '5 by 6 by 7.5 cm (2.0 by 2.4 by 3.0 in)'],
    ['{{convert|5|×|6|×|7|×|8|m}}', '5 × 6 × 7 × 8 metres'],
    ['{{convert|5|xx|6|m|ft}}', '5 × 6 metres (16 × 20 ft)'],
    ['{{convert|5|or|9|km|mi}}', '5 or 9 kilometres (3.1 or 5.6 mi)'],
    ['{{convert|1200|–|1500|m|ft}}', '1,200 – 1,500 metres (3,900 – 4,900 ft)'],
    // the output unit has a space
    ['{{convert|5|to|10|km2|sqmi}}', '5 to 10 square kilometres (1.9 to 3.9 sq mi)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
