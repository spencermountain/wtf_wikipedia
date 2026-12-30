import test from 'tape'
import wtf from '../../lib/index.js'

test('ushr states and display types', (t) => {
  let arr = [
    ['{{ushr|CA|5}}', "California's 5th congressional district"],
    ['{{ushr|NY|AL}}', "New York's at-large congressional district"],
    ['{{ushr|Alaska|at-large}}', "Alaska's at-large congressional district"],
    ['{{ushr|DC|AL}}', "District of Columbia's at-large congressional district"],
    // display types
    ['{{ushr|CA|5|E}}', '5'],
    ['{{ushr|CA|5|T}}', 'California 5th'],
    ['{{ushr|CA|5|X}}', 'California 5'],
    ['{{ushr|California|5|B}}', 'CA 5'],
    ['{{ushr|CA|5|U}}', 'California'],
    ['{{ushr|AK|AL|T}}', 'Alaska at-large'],
    ['{{ushr|AK|AL|X}}', 'Alaska At-large'],
    ['{{ushr|CA|5|the 5th}}', 'the 5th'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('ushr links to the district', (t) => {
  const links = wtf('{{ushr|CA|5|X}} and {{ushr|Texas|21}}').links()
  t.deepEqual(
    links.map((l) => l.page()),
    ["California's 5th congressional district", "Texas's 21st congressional district"],
    'pages'
  )
  t.end()
})
