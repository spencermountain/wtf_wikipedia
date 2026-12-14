import test from 'tape'
import wtf from '../../lib/index.js'

const TABLE = `{| class="wikitable"
! Club !! Founded !! Members !! Website
|-
| [[Alpha F.C.|Alpha]] || {{start date|1995|11|04}} || 1,200 || [https://alpha.example alpha]
|-
| Beta || 1883 || 850 (2020) ||
|-
| [[Gamma]] || unknown || n/a || {{URL|gamma.example}}
|}`

test('table.get gives one block per row', (t) => {
  const tb = wtf(TABLE).tables()[0]
  t.deepEqual(tb.get('club').text(), ['Alpha', 'Beta', 'Gamma'], 'column as blocks')
  t.deepEqual(tb.get('CLUB').text(), ['Alpha', 'Beta', 'Gamma'], 'case-insensitive')
  t.deepEqual(tb.get(['est', 'founded']).text(), ['November 4, 1995', '1883', 'unknown'], 'first column that exists')
  t.equal(tb.get('nope').length, 0, 'missing column is empty')
  t.equal(tb.get('website').length, 3, 'blank cells keep row alignment')
  t.end()
})

test('table typed getters', (t) => {
  const tb = wtf(TABLE).tables()[0]
  t.deepEqual(tb.getText('club'), ['Alpha', 'Beta', 'Gamma'], 'getText')
  t.deepEqual(tb.getNumber('members'), [1200, 850, null], 'getNumber')
  t.deepEqual(tb.getDate('founded'), [{ year: 1995, month: 11, date: 4 }, { year: 1883 }, null], 'getDate')
  t.deepEqual(tb.getPage('club'), ['Alpha F.C.', null, 'Gamma'], 'getPage')
  t.deepEqual(tb.getPage('website'), [null, null, null], 'external links are not pages')
  t.deepEqual(tb.getPageOrText('club'), ['Alpha F.C.', 'Beta', 'Gamma'], 'getPageOrText')
  t.deepEqual(tb.getNumber('nope'), [], 'missing column is empty')
  t.end()
})
