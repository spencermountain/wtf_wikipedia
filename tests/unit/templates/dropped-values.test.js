import test from 'tape'
import wtf from '../../lib/index.js'

test('number to words', (t) => {
  const arr = [
    ['{{number to words|15}}', 'fifteen'],
    ['{{spellnum|15}}', 'fifteen'],
    ['{{spellnum per MOS|9}}', 'nine'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('floruit', (t) => {
  const arr = [
    ['{{fl.|1100|1150}}', 'fl. 1100 – c. 1150'],
    ['{{floruit|1100|1150}}', 'fl. 1100 – c. 1150'],
    ['{{fl.|1100}}', 'fl. 1100'],
    ['{{fl.|1100|}}', 'fl. 1100'],
    ['a poet, {{fl.}} in Rome', 'a poet, fl. in Rome'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('height with long unit names', (t) => {
  const arr = [
    ['{{height|metre=1.78}}', '1.78 m (5 ft 10 in)'],
    ['{{height|meters=1.8}}', '1.8 m (5 ft 11 in)'],
    ['{{height|centimetres=180}}', '180 cm (5 ft 11 in)'],
    ['{{height|feet=5|inches=11}}', '5 ft 11 in (1.80 m)'],
    ['{{height|foot=5|inch=11}}', '5 ft 11 in (1.80 m)'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})
