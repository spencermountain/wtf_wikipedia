import test from 'tape'
import wtf from '../../lib/index.js'
import { readPage } from '../../_examples/index.js'

// one infobox with the usual kinds of messy values
const box = (fields) => {
  const lines = Object.entries(fields).map(([key, value]) => `| ${key} = ${value}`)
  return wtf(`{{Infobox test\n${lines.join('\n')}\n}}`).infobox()
}

test('infobox getText', (t) => {
  const inf = box({
    name: "'''Radiohead'''",
    city: '[[Greater Boston|Boston]]',
    wrapped: '{{nowrap|[[Toronto]], [[Ontario]]}}',
    cited: 'Alan Young<ref>{{cite web|url=http://x.com}}</ref>',
    flag: '{{flag|Canada}}',
  })
  t.equal(inf.getText('name'), 'Radiohead', 'bold stripped')
  t.equal(inf.getText('city'), 'Boston', 'link text, not page')
  t.equal(inf.getText('wrapped'), 'Toronto, Ontario', 'nowrap unwrapped')
  t.equal(inf.getText('cited'), 'Alan Young', 'reference removed')
  t.equal(inf.getText('Name'), 'Radiohead', 'keys are case-insensitive')
  t.equal(inf.getText('nope'), null, 'missing key is null')
  t.end()
})

test('infobox getNumber', (t) => {
  const inf = box({
    population: '33,000,000',
    population_total: '8,804,190<ref>census</ref> (2020)',
    elevation: '{{convert|37|ft}}',
    area: '{{convert|468.484|sqmi|km2|abbr=on}}',
    height: '{{height|ft=6|in=2}}',
    percent: '45%',
    temp: '−5.5',
    revenue: '{{US$|1.2 billion}}',
    founded: '{{start date|1995}}',
    status: 'unknown',
  })
  t.equal(inf.getNumber('population'), 33000000, 'thousands commas')
  t.equal(inf.getNumber('population_total'), 8804190, 'trailing year ignored')
  t.equal(inf.getNumber('elevation'), 37, 'convert template')
  t.equal(inf.getNumber('area'), 468.484, 'decimal from convert')
  t.equal(inf.getNumber('height'), 6, 'first number of a compound unit')
  t.equal(inf.getNumber('percent'), 45, 'percent sign dropped')
  t.equal(inf.getNumber('temp'), -5.5, 'unicode minus')
  t.equal(inf.getNumber('revenue'), 1.2, 'currency prefix dropped')
  t.equal(inf.getNumber('founded'), 1995, 'year template')
  t.equal(inf.getNumber('status'), null, 'no digits is null')
  t.equal(inf.getNumber('nope'), null, 'missing key is null')
  t.end()
})

test('infobox getLink', (t) => {
  const inf = box({
    city: '[[Greater Boston|Boston]]',
    coach: '[[Darko Rajaković]]',
    owners: '[[Bill Gates]] and [[Paul Allen]]',
    country: '{{flagicon|CAN}} [[Canada]]',
    website: '{{URL|example.com}}',
    homepage: '[https://example.com example]',
    plain: 'no links here',
  })
  t.equal(inf.getLink('city'), 'Greater Boston', 'page, not display text')
  t.equal(inf.getLink('coach'), 'Darko Rajaković', 'simple link')
  t.equal(inf.getLink('owners'), 'Bill Gates', 'first of several')
  t.equal(inf.getLink('country'), 'Canada', 'flag template resolves to page')
  t.equal(inf.getLink('website'), 'https://example.com', 'url template gives href')
  t.equal(inf.getLink('homepage'), 'https://example.com', 'external link gives href')
  t.equal(inf.getLink('plain'), null, 'no link is null')
  t.equal(inf.getLink('nope'), null, 'missing key is null')
  t.end()
})

test('infobox getDate', (t) => {
  const inf = box({
    founded: '{{start date and age|1995|11|04}}',
    birth_date: '{{birth date and age|1980|5|15}}',
    death_date: '{{death date and age|2020|1|1|1950|2|2}}',
    released: '{{start date and age|df=yes|2001|9|11}}',
    established: '1883',
    opened: 'March 1995',
    iso: '1995-11-04',
    abbrev: 'Dec 25, 2000',
    approx: '{{circa|1990}}',
    words: 'sometime in the past',
  })
  t.deepEqual(inf.getDate('founded'), { year: 1995, month: 11, date: 4 }, 'start date and age')
  t.deepEqual(inf.getDate('birth_date'), { year: 1980, month: 5, date: 15 }, 'age suffix ignored')
  t.deepEqual(inf.getDate('death_date'), { year: 2020, month: 1, date: 1 }, 'death date, not birth')
  t.deepEqual(inf.getDate('released'), { year: 2001, month: 9, date: 11 }, 'day-first format')
  t.deepEqual(inf.getDate('established'), { year: 1883 }, 'bare year')
  t.deepEqual(inf.getDate('opened'), { year: 1995, month: 3 }, 'month and year')
  t.deepEqual(inf.getDate('iso'), { year: 1995, month: 11, date: 4 }, 'iso date')
  t.deepEqual(inf.getDate('abbrev'), { year: 2000, month: 12, date: 25 }, 'abbreviated month')
  t.deepEqual(inf.getDate('approx'), { year: 1990 }, 'circa')
  t.equal(inf.getDate('words'), null, 'no date is null')
  t.equal(inf.getDate('nope'), null, 'missing key is null')
  t.end()
})

test('infobox getList', (t) => {
  const inf = box({
    plain: '{{plainlist|\n* [[Alpha]]\n* [[Beta]]\n* Gamma\n}}',
    bulleted: '{{ubl|[[Alpha]]|[[Beta]]|Gamma}}',
    horizontal: '{{hlist|[[Alpha]]|[[Beta]]|Gamma}}',
    breaks: '[[Alpha]]<br />[[Beta]]<br />Gamma',
    single: 'Alpha',
  })
  const expected = ['Alpha', 'Beta', 'Gamma']
  t.deepEqual(inf.getList('plain'), expected, 'plainlist')
  t.deepEqual(inf.getList('bulleted'), expected, 'ubl')
  t.deepEqual(inf.getList('horizontal'), expected, 'hlist')
  t.deepEqual(inf.getList('breaks'), expected, 'br tags')
  t.deepEqual(inf.getList('single'), ['Alpha'], 'single item')
  t.deepEqual(inf.getList('nope'), [], 'missing key is empty')
  t.end()
})

test('infobox getters accept several keys', (t) => {
  const inf = box({ birth_date: '{{birth date and age|1980|5|15}}', hometown: '[[Kamloops]]', pop: '1,000' })
  t.equal(inf.get(['dob', 'birth_date']).text(), 'May 15, 1980 (age 46)', 'get takes an array')
  t.deepEqual(inf.getDate(['dob', 'birth_date']), { year: 1980, month: 5, date: 15 }, 'first key that exists')
  t.equal(inf.getLink(['birth_place', 'hometown']), 'Kamloops', 'link from fallback key')
  t.equal(inf.getNumber(['population', 'pop']), 1000, 'number from fallback key')
  t.equal(inf.getText(['a', 'b']), null, 'none exist is null')
  t.deepEqual(inf.getList(['a', 'b']), [], 'none exist is empty list')
  t.end()
})

test('infobox getters on real pages', (t) => {
  const bodmin = wtf(readPage('Bodmin')).infobox()
  t.equal(bodmin.getNumber('population'), 14736, 'Bodmin population')
  t.equal(bodmin.getLink('constituency_westminster'), 'North Cornwall (UK Parliament constituency)', 'Bodmin link')

  const gilbert = wtf(readPage('Elizabeth-Gilbert')).infobox()
  t.deepEqual(gilbert.getDate('birth_date'), { year: 1969, month: 7, date: 18 }, 'Gilbert birth date')
  t.equal(gilbert.getLink('birth_place'), 'Waterbury, Connecticut', 'Gilbert birth place')
  t.equal(gilbert.getText('nationality'), 'American', 'Gilbert nationality')

  const radiohead = wtf(readPage('Radiohead')).infobox()
  t.deepEqual(
    radiohead.getList('current_members'),
    ["Ed O'Brien", 'Thom Yorke', 'Colin Greenwood', 'Philip Selway', 'Jonny Greenwood'],
    'Radiohead members'
  )
  t.equal(radiohead.getList('genre')[0], 'Art rock', 'Radiohead first genre')
  t.equal(radiohead.getLink('website'), 'https://radiohead.com', 'Radiohead website')
  t.end()
})
