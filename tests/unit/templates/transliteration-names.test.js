import test from 'tape'
import wtf from '../../lib/index.js'

test('other names of the transliteration and ×10ⁿ templates keep their text', (t) => {
  let arr = [
    ['Tokyo ({{tlit|ja|Tōkyō}}) is', 'Tokyo (Tōkyō) is'],
    ['the {{translit|grc|agora}} of Athens', 'the agora of Athens'],
    ['the {{xlit|ar|ALA|madīnah}} quarter', 'the madīnah quarter'],
    ['about 1.5{{x10^|5}} years', 'about 1.5×10⁵ years'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
