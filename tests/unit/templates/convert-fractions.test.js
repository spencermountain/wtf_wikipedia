import test from 'tape'
import wtf from '../../lib/index.js'

test('convert fractions', (t) => {
  let arr = [
    ['{{convert|1/2|mi|km}}', '1/2 mile (0.80 km)'],
    ['{{convert|2+1/2|in|mm}}', '2+1/2 inches (64 mm)'],
    ['{{convert|1+3/4|in|cm|abbr=on}}', '1+3/4 in (4.4 cm)'],
    ['{{convert|10+7/8|mi|km}}', '10+7/8 miles (17.5 km)'],
    ['{{convert|1,000+1/2|lb|kg}}', '1,000+1/2 pounds (453.8 kg)'],
    ['{{convert|3/8|in|mm|adj=on}}', '3/8-inch (9.5 mm)'],
    ['{{cvt|1/2|in}}', '1/2 in (13 mm)'],
    ['{{convert|1//2|lb|kg}}', '1/2 pound (0.23 kg)'],
    ['{{convert|-1/2|in|mm}}', '-1/2 inch (-13 mm)'],
    ['{{convert|2+1/2|ft|m|1}}', '2+1/2 feet (0.8 m)'],
    ['{{convert|2+1/2|x|3|in|mm}}', '2+1/2 x 3 inches (64 x 76 mm)'],
    // not a fraction
    ['{{convert|0.5|mi}}', '0.5 miles (0.80 km)'],
    ['{{convert|1/0|mi|km}}', '1/0 miles'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
