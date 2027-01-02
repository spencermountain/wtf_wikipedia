import test from 'tape'
import wtf from '../../lib/index.js'

test('link to a section of the same page', (t) => {
  let doc = wtf('see [[#Early life]] below')
  t.equal(doc.text(), 'see #Early life below', 'shows the anchor')
  let link = doc.links()[0]
  t.equal(link.text(), '#Early life', 'link text')
  t.equal(link.anchor(), 'Early life', 'anchor')
  t.equal(link.page(), '', 'no page')

  doc = wtf('see [[#Early life|above]] and [[Toronto#History]]')
  t.equal(doc.text(), 'see above and Toronto', 'the other links do not change')
  t.end()
})

test('link to a media file', (t) => {
  let doc = wtf('hear [[Media:Anthem.ogg|the anthem]] now')
  t.equal(doc.text(), 'hear the anthem now', 'shows the text')
  let link = doc.links()[0]
  t.equal(link.page(), 'Media:Anthem.ogg', 'page')
  t.equal(link.text(), 'the anthem', 'link text')
  t.equal(doc.images().length, 0, 'not an image')

  t.equal(wtf('hear [[Media:Anthem.ogg]] now').text(), 'hear Media:Anthem.ogg now', 'no text')
  t.equal(wtf('hear [[:Media:Anthem.ogg|it]] now').text(), 'hear it now', 'leading colon')
  t.end()
})
