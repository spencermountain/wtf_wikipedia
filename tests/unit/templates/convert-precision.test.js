import test from 'tape'
import wtf from '../../lib/index.js'

// default rounding follows Module:Convert - the input's precision, shifted by the conversion ratio
test('convert default precision', (t) => {
  let arr = [
    ['{{convert|2413|ft}}', '2,413 feet (735 m)'],
    ['{{cvt|2413|ft}}', '2,413 ft (735 m)'],
    ['{{convert|1000|m|ft}}', '1,000 metres (3,300 ft)'],
    ['{{convert|100|m}}', '100 metres (330 ft)'],
    ['{{convert|12345|m}}', '12,345 metres (40,502 ft)'],
    ['{{convert|75|kg|lb}}', '75 kilograms (165 lb)'],
    ['{{convert|1|kg|lb}}', '1 kilogram (2.2 lb)'],
    ['{{convert|1.5|km|mi}}', '1.5 kilometres (0.93 mi)'],
    ['{{convert|0.80|km|mi}}', '0.80 kilometres (0.50 mi)'],
    ['{{convert|26.2|mi|km}}', '26.2 miles (42.2 km)'],
    ['{{convert|52419|sqmi|km2}}', '52,419 square miles (135,760 km²)'],
    ['{{convert|100|C|F}}', '100 °C (212 °F)'],
    ['{{convert|0|C|F}}', '0 °C (32 °F)'],
    ['{{convert|630|km2|sqmi|0}}', '630 square kilometres (243 sq mi)'],
    ['{{convert|630|km2|sqmi|sigfig=4}}', '630 square kilometres (243.2 sq mi)'],
    ['{{convert|1234|m|ft|-2}}', '1,234 metres (4,000 ft)'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
