import test from 'tape'
import wtf from '../../lib/index.js'

test('convert ranges apply precision, sigfig, and sp options', (t) => {
  let arr = [
    ['{{convert|10|to|20|km|mi|0}}', '10 to 20 kilometres (6 to 12 mi)'],
    ['{{convert|5|x|6|m|ft|1}}', '5 x 6 metres (16.4 x 19.7 ft)'],
    ['{{convert|5|to|10|km|0}}', '5 to 10 kilometres (3 to 6 mi)'],
    ['{{convert|5|to|10|km|mi|sigfig=3}}', '5 to 10 kilometres (3.11 to 6.21 mi)'],
    ['{{convert|5|to|10|ft|m|abbr=off|sp=us}}', '5 to 10 feet (1.5 to 3.0 meters)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
