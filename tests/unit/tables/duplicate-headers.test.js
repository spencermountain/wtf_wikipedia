import test from 'tape'
import wtf from '../../lib/index.js'

const table = (lines) => wtf(['{| class="wikitable"', ...lines, '|}'].join('\n')).tables()[0]

test('table keeps cells under duplicate headers', (t) => {
  const doc = table(['! Team !! Points !! Points', '|-', '| Finland || 10 || 20', '|-', '| Sweden || 30 || 40'])
  t.deepEqual(doc.rows(), [
    { team: 'Finland', points: '10', points_2: '20' },
    { team: 'Sweden', points: '30', points_2: '40' },
  ])
  t.deepEqual(doc.getText('points_2'), ['20', '40'])
  t.end()
})

test('table keeps columns whose headers differ only in parentheses', (t) => {
  const doc = table(['! Team !! Goals (home) !! Goals (away)', '|-', '| Finland || 10 || 8'])
  t.deepEqual(doc.rows(), [{ team: 'Finland', goals_: '10', goals_2: '8' }])
  t.equal(doc.text(), 'Team\tGoals (home)\tGoals (away)\nFinland\t10\t8')
  t.end()
})

test('duplicate header keys do not overwrite another header', (t) => {
  const doc = table(['! Name !! Name !! Name 2 !! Name', '|-', '| a || b || c || d'])
  t.deepEqual(doc.rows(), [{ name: 'a', name_3: 'b', name_2: 'c', name_4: 'd' }])
  t.end()
})
