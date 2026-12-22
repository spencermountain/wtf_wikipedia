import test from 'tape'
import wtf from '../../lib/index.js'

test('External-Link-Labels', (t) => {
  let str = `The [http://w110.bcn.cat/portal/site/Eixample] is the quarter designed`
  let obj = wtf(str)
  let link = obj.sentences()[0].links()[0]
  t.equal(link.text(), '', 'link-text')
  t.equal(link.href(), 'http://w110.bcn.cat/portal/site/Eixample', 'link-site')
  t.equal(link.type(), 'external', 'link-type')

  str = `The [http://w110.bcn.cat/portal/site/Eixample Fun Times] is the quarter designed`
  obj = wtf(str)
  link = obj.sentences()[0].links()[0]
  t.equal(link.text(), 'Fun Times', 'link-text')
  t.equal(link.href(), 'http://w110.bcn.cat/portal/site/Eixample', 'link-site')
  t.equal(link.type(), 'external', 'link-type')
  t.end()
})

test('External links without ://', (t) => {
  const cases = [
    ['[mailto:ann@example.com write to Ann]', 'mailto:ann@example.com', 'write to Ann'],
    ['[news:comp.lang.javascript the group]', 'news:comp.lang.javascript', 'the group'],
    ['[//example.com/page the example site]', '//example.com/page', 'the example site'],
  ]
  cases.forEach(([wiki, href, text]) => {
    const doc = wtf(`Please ${wiki} today.`)
    const link = doc.links()[0]
    t.equal(doc.text(), `Please ${text} today.`, `${href} text`)
    t.equal(link?.href(), href, `${href} href`)
    t.equal(link?.type(), 'external', `${href} type`)
  })
  t.end()
})

test('The short forms leave other brackets alone', (t) => {
  const internal = wtf('see [[news:Foo|bar]] and [[//x.com|y]]').links()
  t.equal(internal.filter((l) => l.type() === 'external').length, 0, 'no external link inside [[..]]')
  const doc = wtf('[https://example.com see [news:foo] now]')
  t.equal(doc.links()[0]?.href(), 'https://example.com', 'outer link')
  // like MediaWiki, the first ] closes the link
  t.equal(doc.text(), 'see [news:foo now]', 'label')
  t.end()
})
