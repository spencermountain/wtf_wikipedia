import test from 'tape'
import wtf from './_lib.js'
import plugin from '../src/plugin.js'

// an alias onto a core template takes that template's display; a pack def may declare its own
test('i18n display modes', (t) => {
  t.equal(wtf(`{{article détaillé|Paris}}`).templates()[0].display, 'block', 'fr alias of a hatnote is block')
  t.equal(wtf(`{{article détaillé|Paris}}`).templates()[0].kind, 'hatnote', 'alias reports the kind core does')
  t.equal(wtf(`{{article détaillé|Paris}}`).templates()[0].json().data.type.text, 'main', 'and the flavour in data.type')
  const money = wtf(`{{monnaie|107.70|€}}`, { lang: 'fr' }).templates()[0]
  t.equal(money.display, 'inline', 'gated def onto an inline template is inline')

  const boxy = (tmpl, parse) => ({ data: parse(tmpl), replacement: '' })
  boxy.display = 'block'
  wtf.extend(
    plugin({
      lang: 'xx',
      gated: {
        boxy,
        tabular: { template: 'currency', display: 'block' },
      },
    })
  )
  t.equal(wtf(`{{boxy|a}}`, { lang: 'xx' }).templates()[0].display, 'block', 'gated fn declares block')
  t.equal(wtf(`{{tabular|5|€}}`, { lang: 'xx' }).templates()[0].display, 'block', 'param-map def declares block')
  t.equal(wtf(`{{tabular|5|€}}`, { lang: 'xx' }).templates()[0].kind, 'currency', 'and keeps its kind')
  t.end()
})

// block templates from other wikipedias resolve to the core hatnote, quote and banner families
test('i18n block aliases from other wikis', (t) => {
  const first = (str) => wtf(str).templates()[0]
  const flavour = (str) => first(str).json().data.type.text
  t.equal(flavour(`{{Siehe auch|Berlin}}`), 'see also', 'de siehe auch')
  t.equal(first(`{{Siehe auch|Berlin}}`).display, 'block', 'de siehe auch is block')
  t.equal(flavour(`{{voir aussi|Paris}}`), 'see also', 'fr voir aussi')
  t.equal(flavour(`{{zobacz też|Kraków}}`), 'see also', 'pl zobacz też')
  t.equal(flavour(`{{関連記事|東京}}`), 'see also', 'ja 関連記事')
  t.equal(flavour(`{{nota disambigua|Roma}}`), 'other uses', 'it nota disambigua')
  t.equal(flavour(`{{ne pas confondre|Paris}}`), 'distinguish', 'fr ne pas confondre')
  t.equal(first(`{{sans source|date=mai 2020}}`).kind, 'unreferenced', 'fr sans source')
  t.equal(first(`{{sans source|date=mai 2020}}`).display, 'block', 'fr sans source is block')
  t.equal(first(`{{interprogetto|commons=Roma}}`).kind, 'sister project links', 'it interprogetto')
  t.equal(first(`{{Siehe auch|Berlin|Potsdam}}`).json().data.pages.length, 2, 'hatnote pages parsed')
  t.end()
})
