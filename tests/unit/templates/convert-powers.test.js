import test from 'tape'
import wtf from '../../lib/index.js'

// the expected text is what wikipedia shows, with superscript characters
test('convert thousands, millions and billions of a unit', (t) => {
  const arr = [
    ['{{convert|3.5|e6acre|km2}}', '3.5 million acres (14,000 km²)'],
    ['{{convert|1|e6mi|km}}', '1 million miles (1,600,000 km)'],
    ['{{convert|200|e3acre|km2}}', '200 thousand acres (810 km²)'],
    ['{{convert|1.2|e9cuft|m3}}', '1.2 billion cubic feet (34,000,000 m³)'],
    ['{{convert|2.5|e3t|lb}}', '2.5 thousand tonnes (5,500,000 lb)'],
    ['{{convert|5.5|e6km|mi|sigfig=3}}', '5.5 million kilometres (3,420,000 mi)'],
    ['{{convert|3|to|5|e6acre|km2}}', '3 to 5 million acres (12,000 to 20,000 km²)'],
    // an abbreviated unit has a power of ten
    ['{{convert|14000|km2|e6acre}}', '14,000 square kilometres (3.5×10⁶ acres)'],
    ['{{convert|1.2|e6m3|e6cuft}}', '1.2 million cubic metres (42×10⁶ cu ft)'],
    ['{{convert|200|e3acre|e3ha}}', '200 thousand acres (81×10³ ha)'],
    ['{{convert|3.5|e6acre|km2|abbr=on}}', '3.5×10⁶ acres (14,000 km²)'],
    ['{{convert|5.5|e6km|e6mi|abbr=on}}', '5.5×10⁶ km (3.4×10⁶ mi)'],
    // display options
    ['{{convert|5.5|e6km|e6mi|abbr=off}}', '5.5 million kilometres (3.4 million miles)'],
    ['{{convert|3|e6acre|km2|adj=on}}', '3-million-acre (12,000 km²)'],
    ['{{convert|3|e6acre|km2|order=flip}}', '12,000 square kilometres (3×10⁶ acres)'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})
