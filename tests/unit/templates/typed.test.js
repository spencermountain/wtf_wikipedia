import test from 'tape'
import wtf from '../../lib/index.js'

test('template typed getters', (t) => {
  const doc = wtf('{{start date|1995|11|04}} {{marriage|Michael Cooper|1994|2002}} {{convert|37|ft}}')
  const date = doc.templates().find((tm) => tm.json().template === 'start date')
  t.equal(date.getText('year'), '1995', 'string param')
  t.equal(date.getNumber('year'), 1995, 'number param')
  t.deepEqual(date.getDate('text'), { year: 1995, month: 11, date: 4 }, 'date from rendered text')
  t.equal(date.getText(['yr', 'year']), '1995', 'first key that exists')
  t.equal(date.getText('nope'), null, 'missing param is null')
  t.equal(date.getNumber('nope'), null, 'missing number is null')

  const marriage = doc.templates().find((tm) => tm.json().template === 'marriage')
  t.equal(marriage.getText('spouse'), 'Michael Cooper', 'named param')
  t.equal(marriage.getNumber('to'), 2002, 'numeric param')
  t.equal(marriage.getPage('spouse'), null, 'no link data is null')
  t.equal(marriage.getPageOrText('spouse'), 'Michael Cooper', 'falls back to text')
  t.end()
})

test('template getPage matches a param to its link', (t) => {
  const tm = wtf('{{Foo|winner=[[Jane Doe|Jane]]|runner_up=Sam Roe|year=1999}}').templates()[0]
  t.equal(tm.getText('winner'), 'Jane', 'param is the display text')
  t.equal(tm.getPage('winner'), 'Jane Doe', 'linked param gives the page')
  t.equal(tm.getPage('runner_up'), null, 'unlinked param is null')
  t.equal(tm.getPageOrText('winner'), 'Jane Doe', 'linked param prefers the page')
  t.equal(tm.getPageOrText('runner_up'), 'Sam Roe', 'unlinked param falls back to text')
  t.equal(tm.getPageOrText('nope'), null, 'missing param is null')
  t.end()
})
