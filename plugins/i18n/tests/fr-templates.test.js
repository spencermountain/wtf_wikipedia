import test from 'tape'
import wtf from './_lib.js'

const fr = (str) => wtf(str, { lang: 'fr' }).text()

test('fr units and numbers', (t) => {
  t.equal(fr('{{unité|105|km|2}}'), '105 km²', 'exponent')
  t.equal(fr('{{Unité|3|m|s|-1}}'), '3 m s⁻¹', 'two units')
  t.equal(fr('{{unité|10.18}}'), '10.18', 'bare number')
  t.equal(fr('{{nombre|2047602|habitants}}'), '2047602 habitants', 'nombre')
  t.equal(fr('{{tmp|15.1|°C}}'), '15.1 °C', 'tmp')
  t.equal(fr('{{tmp|−23.9|°C|°F}}'), '−23.9 °C', 'tmp drops the second unit')
  t.equal(fr('{{heure|22}}'), '22 h', 'heure')
  t.equal(fr('{{heure|22|30}}'), '22 h 30', 'heure minutes')
  t.equal(wtf('{{tmp|15.1|°C}}').text(), '', 'tmp is unknown on enwiki')
  t.end()
})

test('fr dates and centuries', (t) => {
  t.equal(fr('{{date|1|janvier|2023}}'), '1er janvier 2023', 'parts')
  t.equal(fr('{{date|1|janvier|2023|en France}}'), '1er janvier 2023', 'link qualifier dropped')
  t.equal(fr('{{date-|31 décembre 1982}}'), '31 décembre 1982', 'one string')
  t.equal(fr('{{date|25 août}}'), '25 août', 'no year')
  t.equal(fr('{{s-|XVI}}'), 'XVIe siècle', 'century')
  t.equal(fr('{{s|I}}'), 'Ier siècle', 'first century')
  t.equal(fr('{{-s|III}}'), 'IIIe siècle av. J.-C.', 'bc century')
  t.equal(fr('{{s-|III|av. J.-C.}}'), 'IIIe siècle av. J.-C.', 'era param')
  t.equal(fr('{{s2|XVI|XVII}}'), 'XVIe et XVIIe siècles', 'two centuries')
  t.equal(fr('au {{s-|XIX}}, Paris'), 'au XIXe siècle, Paris', 'in a sentence')
  t.end()
})
