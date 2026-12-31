import test from 'tape'
import wtf from '../../lib/index.js'

const base = 'https://minorplanetcenter.net/db_search/show_object?object_id='

test('mpc links to its own object', (t) => {
  let arr = [
    ['{{MPC|75482|(75482) 1999 XC173}}', '75482', '(75482) 1999 XC173'],
    ['{{MPC|75482}}', '75482', '75482'],
    ['{{MPC|2010+JL88|2010 JL88}}', '2010+JL88', '2010 JL88'],
    ['{{MPC|2010 JL88}}', '2010+JL88', '2010 JL88'],
    ['{{MPC|2010&nbsp;JL88|2010 JL88}}', '2010+JL88', '2010 JL88'],
    ['{{MPC|2010%20JL88|2010 JL88}}', '2010+JL88', '2010 JL88'],
    ['{{MPC|46P|46P/Wirtanen}}', '46P', '46P/Wirtanen'],
    ['{{MPC|P/2011 NO1}}', 'P/2011+NO1', 'P/2011 NO1'],
  ]
  arr.forEach(([str, id, text]) => {
    let doc = wtf(`See ${str} here.`)
    t.equal(doc.link().href(), base + id, str + ' url')
    t.equal(doc.text(), `See ${text} here.`, str + ' text')
  })
  t.equal(wtf('See {{MPC|[[2010 JL88]]|2010 JL88}} here.').text(), 'See 2010 JL88 here.', 'wiki link in the number')
  t.end()
})
