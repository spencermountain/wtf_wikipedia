import test from 'tape'
import wtf from './_lib.js'

test('ru botanical name templates', (t) => {
  const ru = (str) => wtf(str, { lang: 'ru' }).text()
  t.equal(ru('{{bt-latrus|Salix acmophylla|Ива иглолистная}}'), 'Salix acmophylla — Ива иглолистная', 'latin, russian')
  t.equal(
    ru('{{bt-latrus|Salix viminalis|Ива прутовидная|Ива корзиночная}}'),
    'Salix viminalis — Ива прутовидная, или Ива корзиночная',
    'a second russian name'
  )
  t.equal(ru('{{bt-latrus|Salix alba|aut=L., 1753|Ива белая}}'), 'Salix alba L., 1753 — Ива белая', 'authority')
  t.equal(ru('{{bt-ruslat|ива ушастая|Salix aurita|L.}}'), 'ива ушастая (Salix aurita L.)', 'russian, latin, author')
  t.equal(ru('{{bt-ruslat|Ивовые|Salicaceae}}'), 'Ивовые (Salicaceae)', 'russian, latin')
  t.equal(ru("* {{bt|'''Salix'''|[[L.]]}}, 1753, [[Sp. Pl.]] : 1017"), ' * Salix L., 1753, Sp. Pl. : 1017', 'bt in a list')
  t.equal(ru('{{btname|[[Salix viminalis]]}}'), 'Salix viminalis', 'btname')
  t.equal(
    ru('* {{bt-latrus|Salix gmelinii|Ива Гмелина}}, включая {{bt-latrus|Salix burjatica|Ива бурятская}}'),
    ' * Salix gmelinii — Ива Гмелина, включая Salix burjatica — Ива бурятская',
    'no fragment left in the list item'
  )
  t.end()
})

test('ja scientific name templates', (t) => {
  const ja = (str) => wtf(str, { lang: 'ja' }).text()
  t.equal(ja('{{Snamei|Salix}}'), 'Salix', 'one param')
  t.equal(ja('{{Snamei||Salix acutifolia}} カスピエゾヤナギ'), 'Salix acutifolia カスピエゾヤナギ', 'empty link, display text')
  t.equal(ja('{{Sname|pendula}}'), 'pendula', 'sname')
  t.equal(ja('* {{Snamei||Salix rorida}}\n* {{Snamei|Salix reinii}}'), ' * Salix rorida\n * Salix reinii', 'in a list')
  t.end()
})
