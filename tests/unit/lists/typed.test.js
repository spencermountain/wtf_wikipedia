import test from 'tape'
import wtf from '../../lib/index.js'

const LIST = `
* [[Toronto]] – 2,794,356 (2021)
* Oshawa – 175,383
* [[Hamilton, Ontario|Hamilton]], founded March 1816
* nothing here
`

test('list typed getters', (t) => {
  const list = wtf(LIST).lists()[0]
  t.equal(list.getText().length, 4, 'one entry per item')
  t.equal(list.getText()[1], 'Oshawa – 175,383', 'getText')
  t.deepEqual(list.getNumber(), [2794356, 175383, 1816, null], 'getNumber')
  t.deepEqual(list.getDate(), [{ year: 2021 }, null, { year: 1816, month: 3 }, null], 'getDate')
  t.deepEqual(list.getPage(), ['Toronto', null, 'Hamilton, Ontario', null], 'getPage')
  t.deepEqual(list.getPageOrText(), ['Toronto', 'Oshawa – 175,383', 'Hamilton, Ontario', 'nothing here'], 'getPageOrText')
  t.end()
})
