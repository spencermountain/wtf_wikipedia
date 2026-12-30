import test from 'tape'
import wtf from '../../lib/index.js'

test('sum, min and max', (t) => {
  let arr = [
    ['{{sum|3|2|7}}', '12'],
    ['{{sum|3}}', '3'],
    ['{{sum|0.1|0.2}}', '0.3'],
    ['{{sum|-1|-2|-3.5}}', '-6.5'],
    ['{{sum|3||4}}', '7'],
    ['{{sum|a|3}}', '3'],
    ['{{min|5|3|7}}', '3'],
    ['{{min|a|3}}', '3'],
    ['{{min||4|6}}', '4'],
    ['{{max|a|-3}}', '-3'],
    ['{{max||-4|-6}}', '-4'],
    ['{{max|0|2}}', '2'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  t.end()
})
