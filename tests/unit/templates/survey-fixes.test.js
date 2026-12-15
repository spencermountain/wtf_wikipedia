import test from 'tape'
import wtf from '../../lib/index.js'

// inline templates that a survey of plaintext output found dropped or mangled
test('temperature unit spellings', (t) => {
  t.equal(wtf('{{val|32|u=degF}}').text(), '32 °F', 'val degF')
  t.equal(wtf('{{convert|212|degF|degC}}').text(), '212 °F (100 °C)', 'convert degF')
  t.equal(wtf('{{convert|32|°F|°C}}').text(), '32 °F (0 °C)', 'convert °F')
  t.end()
})

test('convert ranges with an output unit', (t) => {
  t.equal(wtf('{{cvt|68|and|70|cm|in}}').text(), '68 and 70 cm (27 and 28 in)', 'and')
  t.equal(wtf('{{convert|100|to|110|m|yd}}').text(), '100 to 110 metres (110 to 120 yd)', 'to')
  t.equal(wtf('{{convert|410|-|450|g|oz|abbr=on}}').text(), '410 - 450 g (14 - 16 oz)', 'dash')
  t.equal(wtf('{{cvt|7|to|8|km}}').text(), '7 to 8 km', 'no output unit')
  t.end()
})

test('annotated link keeps the link', (t) => {
  const doc = wtf('* {{annotated link|Baseball}}\n* {{anl|Glossary of baseball|Glossary}}')
  t.equal(doc.text(), ' * Baseball\n * Glossary', 'text')
  t.deepEqual(
    doc.links().map((l) => l.page()),
    ['Baseball', 'Glossary of baseball'],
    'links'
  )
  t.end()
})

test('zhi is zh without labels', (t) => {
  const str = 'Former Han ({{zhi|t=前漢|s=前汉|p=Qiánhàn|first=t}})'
  t.equal(wtf(str).text(), 'Former Han (前漢; 前汉; Qiánhàn)')
  t.end()
})

test('gloss quotes its text', (t) => {
  t.equal(wtf("meaning {{gloss|something learned}} and {{gcl|term|Link}}").text(), "meaning 'something learned' and 'term'")
  t.end()
})

test('short math renders only without latex commands', (t) => {
  t.equal(wtf('<math>y^3</math>').text(), 'y^3', 'plain')
  t.equal(wtf('<math>x\\,=\\,2</math>').text(), 'x=2', 'spacing commands are dropped')
  t.equal(wtf('<math>\\Z</math>').text(), '', 'a latex command is hidden')
  t.equal(wtf('<math>\\mathbb{Z}</math>').text(), '', 'a short latex command is hidden')
  t.end()
})
