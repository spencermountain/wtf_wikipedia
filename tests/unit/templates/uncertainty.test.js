import test from 'tape'
import wtf from '../../lib/index.js'

test('uncertainties in {{val}} and {{±}}', (t) => {
  let arr = [
    ['4{{±|0.2}}', '4±0.2'],
    ['4{{±|0.2|0.3}}', '4+0.2−0.3'],
    ['{{±}}1', '±1'],
    // the same in both directions
    ['{{val|1.5|0.2}}', '1.5±0.2'],
    ['{{val|1.5|+0.2}}', '1.5±0.2'],
    ['{{val|1.5|0.2|u=kg}}', '1.5±0.2 kg'],
    // upper and lower
    ['{{val|1.5|0.2|0.1}}', '1.5+0.2−0.1'],
    ['{{val|1.5|+0.2|-0.1}}', '1.5+0.2−0.1'],
    ['{{val|1.5|+0.2|−0.1|u=kg}}', '1.5+0.2−0.1 kg'],
    // with an exponent
    ['{{val|1.5|0.2|e=3|u=kg}}', '(1.5±0.2)×10³ kg'],
    ['{{val|1.5|0.2|p=~|e=3}}', '~(1.5±0.2)×10³'],
    ['{{val|1.5|0.2|0.1|e=3}}', '1.5+0.2−0.1×10³'],
    ['{{val|1.5|(2)|e=3}}', '1.5(2)×10³'],
    ['{{val|1.5|e=3}}', '1.5×10³'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
