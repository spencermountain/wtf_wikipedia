import test from 'tape'
import wtf from '../../lib/index.js'

test('age templates - each way to write the two dates', (t) => {
  const arr = [
    // a whole date is one argument
    ['{{age|June 6, 1980|July 8, 2000}}', '20'],
    ['{{age|6 June 1980|8 July 2000}}', '20'],
    ['{{age|1980-06-06|2000-07-08}}', '20'],
    ['{{age nts|6 June 1980|8 July 2000}}', '20'],
    ['{{age in years|6 June 1980|8 July 2000}}', '20 years'],
    ['{{age in years and months|6 June 1980|8 July 2000}}', '20 years, 1 month'],
    ['{{age in years, months and days|6 June 1980|8 July 2000}}', '20 years, 1 month, 2 days'],
    ['{{age in years and days|19 February 1986|23 March 2001}}', '15 years, 32 days'],
    ['{{age in days|Feb 22, 1889|March 4, 1889}}', '10 days'],
    // both forms together
    ['{{age|1980|6|6|8 July 2000}}', '20'],
    // named parameters, in any order
    ['{{age in days|month1=6|day1=6|year1=1980|month2=7|day2=8|year2=2000}}', '7337 days'],
    ['{{age|year=1980|month=6|day=6|year2=2000|month2=7|day2=8}}', '20'],
    // an option is not a date, wherever it is
    ['{{age in days|format=commas|1980|6|6|2000|7|8}}', '7337 days'],
    ['{{age|1980|6|6|2000|7|8|sc=y}}', '20'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})

test('age templates - until today', (t) => {
  const today = wtf('{{age in days|1980|6|6}}').text()
  t.equal(wtf('{{age in days|6 June 1980}}').text(), today, 'one whole date')
  t.equal(wtf('{{age in days|year1=1980|month1=6|day1=6}}').text(), today, 'one named date')
  t.equal(wtf('{{age in days|1980|6|6|}}').text(), today, 'blank second date')
  t.end()
})

test('ages in the first century', (t) => {
  const arr = [
    ['{{death date and age|117|8|8|53|9|18}}', 'August 8, 117 (aged 63)'],
    ['{{death date and age|14|8|19|-62|9|23|df=y}}', '19 August 14 (aged 75)'],
    ['{{age|53|9|18|117|8|8}}', '63'],
    ['{{age in years and days|53|9|18|98|1|27}}', '44 years, 131 days'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
