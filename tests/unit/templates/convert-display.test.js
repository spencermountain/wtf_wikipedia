import test from 'tape'
import wtf from '../../lib/index.js'

test('convert order and display options', (t) => {
  let arr = [
    // the converted value comes first
    ['{{convert|1234|km|mi|order=flip}}', '767 miles (1,234 km)'],
    ['{{convert|1234|km|order=flip}}', '767 miles (1,234 km)'],
    ['{{convert|1234|km|mi|order=flip|abbr=on}}', '767 mi (1,234 km)'],
    ['{{convert|1234|km|mi|order=flip|abbr=off}}', '767 miles (1,234 kilometres)'],
    ['{{convert|1234|km|mi|order=flip|adj=on}}', '767-mile (1,234 km)'],
    ['{{convert|5|C|order=flip}}', '41 °F (5 °C)'],
    ['{{convert|5|to|10|km|mi|order=flip}}', '3.1 to 6.2 miles (5 to 10 km)'],
    ['{{convert|1234|km|mi|order=flip|disp=or}}', '767 miles or 1,234 kilometres'],
    ['{{convert|1234|km|mi|order=flip|disp=out}}', '767 miles'],
    // between both values
    ['{{convert|1234|km|mi|disp=or}}', '1,234 kilometres or 767 miles'],
    ['{{convert|1234|km|mi|disp=or|adj=on}}', '1,234-kilometre or 767-mile'],
    ['{{convert|5|C|disp=or}}', '5 °C or 41 °F'],
    ['{{convert|1234|km|mi|disp=comma}}', '1,234 kilometres, 767 mi'],
    ['{{convert|1234|km|mi|disp=semicolon}}', '1,234 kilometres; 767 mi'],
    ['{{convert|1234|km|mi|disp=sqbr}}', '1,234 kilometres [767 mi]'],
    // only the converted value
    ['{{convert|1234|km|mi|disp=out}}', '767 mi'],
    ['{{convert|1|mi|km|disp=out|abbr=off}}', '1.6 kilometres'],
    ['{{convert|5|to|10|km|mi|disp=out}}', '3.1 to 6.2 mi'],
    ['{{convert|1234|km|mi|disp=number}}', '767'],
    ['{{convert|1234|km|mi|disp=output number only}}', '767'],
    // no conversion
    ['{{convert|12|furlong|order=flip}}', '12 furlong'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
