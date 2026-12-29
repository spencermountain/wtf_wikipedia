import defaultParse from '../../../parse/templates/parse/toJSON/text.ts'
import { superscript, subscript } from './_subsup.ts'

// https://en.wikipedia.org/wiki/Template:Chem - {{chem|H|2|O}} → H₂O
const chem = (tmpl, parse = defaultParse) => {
  let arr = parse(tmpl).list || []
  let str = arr
    .map((s, i) => {
      // charges like '2+' are superscripts; otherwise odd positions are subscripts
      if (/^[0-9]*[+\-−]$/.test(s)) {
        return superscript(s)
      }
      if (i % 2 === 1) {
        return subscript(s)
      }
      return s
    })
    .join('')
  return { data: { formula: str }, replacement: str }
}

// https://en.wikipedia.org/wiki/Module:Chem2 - {{chem2|SO4(2-)}} → SO₄²⁻
// one token per alternative, in the same order as the module's tokenizer.
// a run of whitespace or digits is one token, with its arrow or charge folded in, so no run is rescanned (redos)
const token =
  /\[\[[^\][|]*\]\]|\[\[[^\][|]*\||&#\w+;|\s+(?:(?:<->|->)\s*)?|<->\s*|->\s*|[A-Z][a-z]*|\d+(?:\(\d*[+-]\)|[+-]|(?:\.[\d.]*)?)|\(\d*[+-]\)|[+-]|\.[\d.]*|\*[\d.]*(?:H2O)?|\\[hm]\{\d+\}|\\.|_\{[^}]*\}|\^\{[^}]*\}|\S/g
const bonds = { s: '−', d: '=', t: '≡', q: '≣', h: 'η' }

const formatChem2 = (str = '') =>
  str.replace(/[–−]/g, '-').replace(token, (tok, offset, input) => {
    // '2 H2O' and 'H2O + O2': a number or plus that begins a term is not a subscript or charge
    const startsTerm = offset === 0 || /\s$/.test(input.slice(0, offset))
    if (tok.trim() === '->') {
      return ' → '
    }
    if (tok.trim() === '<->') {
      return ' ⇌ '
    }
    // [[H2O]] → [[H2O|H₂O]]
    if (tok.startsWith('[[') && tok.endsWith(']]')) {
      const inner = tok.slice(2, -2)
      return `[[${inner}|${formatChem2(inner)}]]`
    }
    // water of crystallisation: CoCl2*6H2O → CoCl₂·6H₂O
    if (tok.startsWith('*')) {
      return '·' + tok.slice(1).replace('H2O', 'H₂O')
    }
    // bonds, hapticity \h{5} → η⁵- and bridging \m{2} → μ₂-
    if (tok.startsWith('\\')) {
      const n = tok.match(/\d+/)
      if (n) {
        return tok[1] === 'h' ? `η${superscript(n[0])}-` : `μ${subscript(n[0])}-`
      }
      return bonds[tok[1]] || tok[1]
    }
    if (tok.startsWith('_{')) {
      return subscript(tok.slice(2, -1))
    }
    if (tok.startsWith('^{')) {
      return superscript(tok.slice(2, -1))
    }
    // charges: 2+ → ₂⁺   (2-) → ²⁻   2(2+) → ₂²⁺
    if (/[+-]\)?$/.test(tok)) {
      const i = tok.indexOf('(')
      const count = i === -1 ? tok.slice(0, -1) : tok.slice(0, i)
      const charge = i === -1 ? tok.slice(-1) : tok.slice(i + 1, -1)
      return startsTerm && !count ? tok : subscript(count) + superscript(charge)
    }
    // a count after an element or bracket
    if (/^[\d.]+$/.test(tok)) {
      return startsTerm ? tok : subscript(tok)
    }
    return tok
  })

const chem2 = (tmpl, parse = defaultParse) => {
  const obj = parse(tmpl, ['equation'])
  const equation = formatChem2(obj.equation || '')
  const str = obj.link ? `[[${obj.link}|${equation}]]` : equation
  return { data: { equation }, replacement: str }
}

// https://en.wikipedia.org/wiki/Template:CO2 and its siblings - {{CO2}} → CO₂, {{CO2|link=yes}} → [[Carbon dioxide|CO₂]]
const pages = {
  ch4: 'Methane',
  co2: 'Carbon dioxide',
  h2o: 'Water',
  'h3o+': 'Hydronium',
  h2s: 'Hydrogen sulfide',
  n2o: 'Nitrous oxide',
  n2o4: 'Dinitrogen tetroxide',
  nh3: 'Ammonia',
  so2: 'Sulfur dioxide',
}
const compound = (tmpl, parse = defaultParse) => {
  const obj = parse(tmpl)
  const name = obj.template.replace(/-nl$/, '')
  const formula = formatChem2(name.toUpperCase())
  // water is linked unless asked not to; the others only when asked
  const linked = obj.link || (obj.template === 'h2o' && !obj.nolink)
  return { data: { formula }, replacement: linked ? `[[${pages[name]}|${formula}]]` : formula }
}

// https://en.wikipedia.org/wiki/Template:NOx - {{NOx}} → NOₓ, {{NOx|x=2}} → NO₂
const nox = (tmpl, parse = defaultParse) => {
  const obj = parse(tmpl)
  const x = obj.x || 'x'
  const formula = 'NO' + subscript(x)
  return { data: { formula }, replacement: obj.link ? `[[NO${x}|${formula}]]` : formula }
}

const templates = { chem, chem2, nox }
Object.keys(pages).forEach((k) => {
  templates[k] = compound
})
templates['h2o-nl'] = compound

export default templates
