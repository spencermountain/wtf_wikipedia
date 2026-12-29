import test from 'tape'
import wtf from '../../lib/index.js'

// {{birth date and age}} appends today's age, which these cases don't pin
const noAge = (str) => str.replace(/ \(aged? \d+\)$/, '')

// the parsed json data of date templates (their .text() output is covered in dates.test.js)
test('date template json', (t) => {
  const arr = [
    [
      '{{birth date|1941|4|12}}',
      {
        template: 'birth date',
        kind: 'date',
        display: 'inline',
        text: 'April 12, 1941',
        data: { year: { text: '1941' }, month: { text: '4' }, date: { text: '12' }, text: { text: 'April 12, 1941' } },
      },
    ],
    [
      '{{birth date and age|1941|4|12}}',
      {
        template: 'birth date and age',
        kind: 'birth date and age',
        display: 'inline',
        text: 'April 12, 1941',
        data: { year: { text: '1941' }, month: { text: '4' }, date: { text: '12' } },
      },
    ],
    [
      '{{death date and age|1993|2|24|1941|4|12}}',
      {
        template: 'death date and age',
        kind: 'birth date and age',
        display: 'inline',
        text: 'February 24, 1993',
        data: {
          year: { text: '1993' },
          month: { text: '2' },
          date: { text: '24' },
          birth_year: { text: '1941' },
          birth_month: { text: '4' },
          birth_date: { text: '12' },
        },
      },
    ],
  ]
  arr.forEach(([tmpl, expected]) => {
    const json = wtf(tmpl).templates()[0].json()
    json.text = noAge(json.text)
    t.deepEqual(json, expected, tmpl)
  })
  t.end()
})

test('start date json keeps parsed data', (t) => {
  const json = wtf('{{start date|1976|4|1}}').templates()[0].json()
  t.equal(json.template, 'start date', 'template name')
  t.equal(json.kind, 'date', 'recognized date parser')
  t.deepEqual(json.data, {
    year: { text: '1976' },
    month: { text: '4' },
    date: { text: '1' },
    text: { text: 'April 1, 1976' },
  },
    'parsed date fields')
  t.end()
})
