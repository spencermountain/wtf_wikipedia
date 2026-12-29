import test from 'tape'
import wtf from '../../lib/index.js'

const check = (t, cases) => {
  cases.forEach(([input, want]) => {
    t.equal(wtf(input).text(), want, input)
  })
}

test('film date', (t) => {
  check(t, [
    ['{{Film date|2010|07|16|United States}}', 'July 16, 2010 (United States)'],
    ['{{Film date|1993}}', '1993'],
    ['{{Film date|1993|02}}', 'February 1993'],
    ['{{Film date|1993|02|24||2008|03|23}}', 'February 24, 1993 March 23, 2008'],
    [
      '{{Film date|df=yes|2010|07|16|[[Venice Film Festival]]|2010|09|03|Italy}}',
      '16 July 2010 (Venice Film Festival) 3 September 2010 (Italy)',
    ],
    [
      '{{Film date|2010|7|16|United States|ref1=<ref>x</ref>|2010|9|3|Italy}}',
      'July 16, 2010 (United States) September 3, 2010 (Italy)',
    ],
  ])
  const doc = wtf('{{Infobox film|released={{Film date|2010|07|16|United States|2010|9|3|Italy}}}}')
  t.equal(
    doc.infoboxes()[0].get('released').text(),
    'July 16, 2010 (United States)\nSeptember 3, 2010 (Italy)',
    'infobox value'
  )
  const data = doc.templates()[0].json().data
  t.equal(data.year.number, 2010, 'first release year')
  t.equal(data.releases.length, 2, 'all releases kept')
  t.equal(data.releases[1].location.text, 'Italy', 'second location')
  t.end()
})

test('start and end dates', (t) => {
  check(t, [
    ['{{Start and end dates|2010|7|16|2011|1|2}}', 'July 16, 2010 – January 2, 2011'],
    ['{{Start and end dates|2010|7|16|2010|7|18}}', 'July 16–18, 2010'],
    ['{{Start and end dates|2010|7|16|2010|9|3}}', 'July 16 – September 3, 2010'],
    ['{{Start and end dates|2010|7|16|present}}', 'July 16, 2010 – present'],
    ['{{Start and end dates|2010|7|16|2011|1|2|df=y}}', '16 July 2010 – 2 January 2011'],
    ['{{Start and end dates|2010|7|16|2010|7|18|df=y}}', '16–18 July 2010'],
    ['{{Start and end dates|2010|7|16|2010|9|3|df=y}}', '16 July – 3 September 2010'],
  ])
  t.end()
})

test('dts written dates', (t) => {
  check(t, [
    ['{{dts|2010-07-16}}', 'July 16, 2010'],
    ['{{dts|16 July 2010}}', '16 July 2010'],
    ['{{dts|July 1, 1867}}', 'July 1, 1867'],
    ['{{dts|February 1767}}', 'February 1767'],
    ['{{dts|format=dmy|2010|7|16}}', '16 July 2010'],
    ['{{Date table sorting|2010-07-16}}', 'July 16, 2010'],
    ['{{dts|-200}}', '200 BC'],
  ])
  t.end()
})

test('old style dates', (t) => {
  check(t, [
    ['{{OldStyleDate|16 July|2010|5 July}}', '16 July [O.S. 5 July] 2010'],
    ['{{OldStyleDate|16 July|2010}}', '16 July 2010'],
    ['{{OldStyleDateNY|16 July|5 July}}', '16 July [O.S. 5 July]'],
    ['{{OldStyleDateDY|16 July|2010|5 July}}', '16 July 2010 [O.S. 5 July]'],
  ])
  t.end()
})

test('decade link is written inside a wikilink', (t) => {
  check(t, [['the [[{{Decade link|1960}}]] and [[{{Decade link|1900}}]]', 'the 1960s and 1900s']])
  t.deepEqual(
    wtf('[[{{Decade link|1900}}]]')
      .links()
      .map((l) => l.page()),
    ['1900s (decade)'],
    'century-boundary decade links to its disambiguated page'
  )
  t.end()
})

test('birth year and age counts the month', (t) => {
  const now = new Date()
  const year = now.getFullYear()
  // a birthday later this year has not happened yet
  const later = now.getMonth() + 2
  if (later <= 12) {
    t.match(
      wtf(`{{birth year and age|1970|${later}}}`).text(),
      new RegExp(`\\(age ${year - 1971}\\)$`),
      'birthday still to come'
    )
  }
  t.match(wtf('{{birth year and age|1970|1}}').text(), new RegExp(`\\(age ${year - 1970}\\)$`), 'birthday has passed')
  t.end()
})

test('date templates always use the date key', (t) => {
  let doc = wtf(
    `{{Birth date and age|1947|04|01}} {{death date and age|2020|1|2|1947|4|1}} {{start date|2001|9|11}} {{as of|2020|7|16}}`
  )
  let data = doc.templates().map((tmpl) => tmpl.json().data || {})
  t.equal(data[0].date.text, '01', 'birth date and age')
  t.equal(data[1].date.text, '2', 'death date and age')
  t.equal(data[1].birth_date.text, '1', 'death date and age - birth')
  t.equal(data[2].date.text, '11', 'start date')
  t.ok(
    doc.templates().every((tmpl) => !('day' in (tmpl.json().data || {}))),
    'no day keys'
  )
  t.end()
})
