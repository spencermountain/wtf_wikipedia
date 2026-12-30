import test from 'tape'
import wtf from '../../lib/index.js'

test('convert volume, power, pressure and force', (t) => {
  let arr = [
    // volume
    ['{{convert|500|L|USgal}}', '500 litres (130 US gal)'],
    ['{{convert|150|USgal}}', '150 US gallons (570 L)'],
    ['{{convert|150|USgal|L|sp=us|abbr=off}}', '150 U.S. gallons (570 liters)'],
    ['{{convert|5|m3}}', '5 cubic metres (180 cu ft)'],
    ['{{cvt|9|cuft}}', '9 cu ft (0.25 m³)'],
    ['{{convert|1500|m3|USgal}}', '1,500 cubic metres (400,000 US gal)'],
    ['{{convert|1500|cuin|cc}}', '1,500 cubic inches (25,000 cc)'],
    ['{{convert|150|acre.ft}}', '150 acre-feet (190,000 m³)'],
    // power
    ['{{convert|1000|hp|kW}}', '1,000 horsepower (750 kW)'],
    ['{{convert|2|MW}}', '2 megawatts (2,700 hp)'],
    ['{{convert|1500|kW|PS}}', '1,500 kilowatts (2,000 PS)'],
    // pressure
    ['{{convert|100|psi|kPa}}', '100 pounds per square inch (690 kPa)'],
    ['{{convert|1500|bar|psi}}', '1,500 bar (22,000 psi)'],
    // force and torque - kN is not kn, a knot
    ['{{convert|150|kN}}', '150 kilonewtons (34,000 lbf)'],
    ['{{convert|1500|lbf|kN}}', '1,500 pounds-force (6.7 kN)'],
    ['{{cvt|150|lbft|Nm}}', '150 lb⋅ft (200 N⋅m)'],
    ['{{convert|20|kn}}', '20 knots (37 km/h)'],
    // tons and speed
    ['{{convert|1500|ST|t}}', '1,500 short tons (1,400 t)'],
    ['{{convert|1500|t|ST}}', '1,500 tonnes (1,700 short tons)'],
    ['{{convert|150|ft/s}}', '150 feet per second (46 m/s)'],
    // not the same kind
    ['{{convert|5|kW|L}}', '5 kilowatts'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
