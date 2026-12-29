import test from 'tape'
import wtf from '../../lib/index.js'

test('template.list() - positional params in order', (t) => {
  const tmpl = wtf('{{foo|z=last|[[Alpha]]|b=c||third|10th=x}}').templates()[0]
  t.deepEqual(tmpl.list().text(), ['Alpha', '', 'third'], 'numbered params, in order, with empty slots kept')
  t.equal(tmpl.list()[0].links()[0].page(), 'Alpha', 'items are Blocks')
  t.deepEqual(wtf('{{foo|a=b}}').templates()[0].list().text(), [], 'no positional params')
  t.deepEqual(wtf('{{foo|a|1=named}}').templates()[0].list().text(), ['named'], 'a named 1= wins the slot')
  t.end()
})
