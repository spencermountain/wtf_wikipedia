import test from 'tape'
import wtf from '../../lib/index.js'

// the output unit can be any unit of the same kind, not only the default one
test('convert between any two units of a kind', (t) => {
  let arr = [
    // speed
    ['{{convert|100|kn|mph}}', '100 knots (120 mph)'],
    ['{{convert|100|km/h|m/s}}', '100 kilometres per hour (28 m/s)'],
    ['{{convert|10|m/s|mph}}', '10 metres per second (22 mph)'],
    // length
    ['{{convert|5|ft|cm}}', '5 feet (150 cm)'],
    ['{{convert|6|in|m}}', '6 inches (0.15 m)'],
    ['{{convert|3|mi|ft}}', '3 miles (16,000 ft)'],
    ['{{convert|500|m|km}}', '500 metres (0.50 km)'],
    ['{{convert|0.5|nmi|yd}}', '0.5 nautical miles (1,000 yd)'],
    // area
    ['{{convert|200|acre|sqmi}}', '200 acres (0.31 sq mi)'],
    ['{{convert|5|km2|ha}}', '5 square kilometres (500 ha)'],
    ['{{convert|5|km2|acre}}', '5 square kilometres (1,200 acres)'],
    // mass
    ['{{convert|1.5|t|lb}}', '1.5 tonnes (3,300 lb)'],
    ['{{convert|1500|kg|LT}}', '1,500 kilograms (1.5 long tons)'],
    // volume
    ['{{convert|500|mL|L}}', '500 millilitres (0.50 L)'],
    ['{{convert|5|L|impoz}}', '5 litres (180 imp fl oz)'],
    ['{{cvt|100|kn|mph|1}}', '100 kn (115.1 mph)'],
    // not the same kind, or not a unit
    ['{{convert|5|km|kg}}', '5 kilometres'],
    ['{{convert|5|km|foo}}', '5 kilometres'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
