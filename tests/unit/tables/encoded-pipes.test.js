import test from 'tape'
import wtf from '../../lib/index.js'

const table = (cell) => ['{| class="wikitable"', '! Name !! Value', '|-', '| x || ' + cell, '|}'].join('\n')

test('table cells keep text around encoded pipes', (t) => {
  const cases = [
    ['A &#124; B', 'A | B'],
    ['A &#x7C; B', 'A | B'],
    ['A {{pipe}} B', 'A | B'],
    ['<nowiki>x|y</nowiki>', 'x|y'],
    ['{{mabs|-3}}', '|-3|'],
    ['[[A|B &#124; C]]', 'B | C'],
    ['left [[A|B]] &#124; C', 'left B | C'],
    ['style="color:red" | A &#124; B', 'A | B'],
    ['align=center|plain', 'plain'],
  ]
  cases.forEach(([cell, want]) => {
    const doc = wtf(table(cell))
    t.equal(doc.tables()[0].rows()[0].value, want, cell)
  })
  t.end()
})
