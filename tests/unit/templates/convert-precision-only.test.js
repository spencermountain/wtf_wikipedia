import test from 'tape'
import wtf from '../../lib/index.js'

// a number in place of the output unit is the precision, and the output unit is the default one
test('convert precision without an output unit', (t) => {
  let arr = [
    ['{{convert|5120|km|0}}', '5,120 kilometres (3,181 mi)'],
    ['{{Convert|2565|m|0}}', '2,565 metres (8,415 ft)'],
    ['{{Convert|1680|mi|0|abbr=off}}', '1,680 miles (2,704 kilometres)'],
    ['{{convert|183|m|0|abbr=on}}', '183 m (600 ft)'],
    ['{{cvt|5|mi|0}}', '5 mi (8 km)'],
    ['{{convert|5|mi|1}}', '5 miles (8.0 km)'],
    ['{{convert|5|ft|2}}', '5 feet (1.52 m)'],
    ['{{convert|1000|ft|-2}}', '1,000 feet (300 m)'],
    ['{{convert|100|C|0}}', '100 °C (212 °F)'],
    ['The {{convert|14069.2|ft|0|adj=on}} [[fourteener]] is', 'The 14,069.2-foot (4,288 m) fourteener is'],
    // an output unit before the precision is unchanged
    ['{{convert|5|mi|km|0}}', '5 miles (8 km)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
