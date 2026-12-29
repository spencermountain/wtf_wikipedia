import test from 'tape'
import wtf from '../../lib/index.js'

const check = (t, cases) => {
  cases.forEach(([input, want]) => {
    t.equal(wtf(input).text(), want, input)
  })
}

test('chem2 formulas and equations', (t) => {
  check(t, [
    ['{{chem2|H2O}}', 'H₂O'],
    ['{{chem2|CH3(CH2)5CH3}}', 'CH₃(CH₂)₅CH₃'],
    ['{{chem2|SO4(2-)}}', 'SO₄²⁻'],
    ['{{chem2|HCO3-}}', 'HCO₃⁻'],
    ['{{chem2|Na+}} {{chem2|O2-}} {{chem2|He2(2+)}}', 'Na⁺ O₂⁻ He₂²⁺'],
    ['{{chem2|2 H2 + O2 -> 2 H2O}}', '2 H₂ + O₂ → 2 H₂O'],
    ['{{chem2|2H2 + O2 -> 2H2O}}', '2H₂ + O₂ → 2H₂O'],
    ['{{chem2|NH2RCHCO2H <-> NH3+RCHCO2−}}', 'NH₂RCHCO₂H ⇌ NH₃⁺RCHCO₂⁻'],
    ['{{chem2|H2O(l) -> H2O(g)}}', 'H₂O(l) → H₂O(g)'],
    ['{{chem2|CoCl2*6H2O}}', 'CoCl₂·6H₂O'],
    ['{{chem2|^{13}CO2}}', '¹³CO₂'],
    ["{{chem2|C_{''n''}H_{2''n''+2}|}}", 'CₙH₂ₙ₊₂'],
    ['{{chem2|CH3\\sCH3}} {{chem2|CH2\\dCH2}} {{chem2|HC\\tCH}}', 'CH₃−CH₃ CH₂=CH₂ HC≡CH'],
    ['{{chem2|(\\h{5}Cp)Fe(\\m{2}CO)}}', '(η⁵-Cp)Fe(μ₂-CO)'],
    ['{{chem2|[[water|H2O]]}} {{chem2|[[CH3]]COOH}}', 'H₂O CH₃COOH'],
    ['{{chem2|FeCl3|link=Iron(III) chloride}}', 'FeCl₃'],
  ])
  const doc = wtf('{{chem2|FeCl3|link=Iron(III) chloride}}')
  t.deepEqual(
    doc.links().map((l) => l.page()),
    ['Iron(III) chloride'],
    'link= wraps the formula'
  )
  t.equal(doc.templates()[0].json().data.equation.text, 'FeCl₃', 'equation data is the rendered formula')
  t.end()
})

test('chemical compound templates', (t) => {
  check(t, [
    ['Plants absorb {{CO2}} and water.', 'Plants absorb CO₂ and water.'],
    ['{{co2|link=yes}}', 'CO₂'],
    ['{{H2O}} {{H2O-nl}} {{H2O|nolink=true}}', 'H₂O H₂O H₂O'],
    ['{{CH4}} {{H2S}} {{H3O+}} {{N2O}} {{N2O4}} {{NH3}} {{SO2}}', 'CH₄ H₂S H₃O⁺ N₂O N₂O₄ NH₃ SO₂'],
    ['{{NOx}} and {{NOx|x=2}}', 'NOₓ and NO₂'],
  ])
  const links = (str) =>
    wtf(str)
      .links()
      .map((l) => l.page())
  t.deepEqual(links('{{CO2}}'), [], 'unlinked by default')
  t.deepEqual(links('{{CO2|link=yes}}'), ['Carbon dioxide'], 'link=yes links the compound')
  t.deepEqual(links('{{H2O}}'), ['Water'], 'water is linked by default')
  t.deepEqual(links('{{H2O-nl}}'), [], 'h2o-nl is not')
  t.equal(wtf('{{SO2}}').templates()[0].json().data.formula.text, 'SO₂', 'formula data')
  t.end()
})
