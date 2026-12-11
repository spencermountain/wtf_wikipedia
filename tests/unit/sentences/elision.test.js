import test from 'tape'
import wtf from '../../lib/index.js'

const texts = (str) => wtf(str).sentences().map((s) => s.text())

// MediaWiki reads l'''Odyssée'' as l' and then italics, so the ''' isn't an unclosed bold
test("an apostrophe before italics doesn't hold a sentence open", (t) => {
  const arr = [
    ["Il lit l'''Odyssée'' ici. Puis il part.", ["Il lit l'Odyssée ici.", 'Puis il part.']],
    ["Dopo l'''Against Tour'' rimasero a casa. Poi tornarono.", ["Dopo l'Against Tour rimasero a casa.", 'Poi tornarono.']],
    ["C'est l'''Étranger'' de Camus. Il est court.", ["C'est l'Étranger de Camus.", 'Il est court.']],
    ["She read ''[[Time (magazine)|Time]]'''s list. It was long.", ["She read Time's list.", 'It was long.']],
    ["A ''Beatles''' song. Then more.", ["A Beatles' song.", 'Then more.']],
  ]
  arr.forEach(([str, want]) => {
    t.deepEqual(texts(str), want, str)
  })
  t.end()
})

test('a real unclosed bold still holds a sentence open', (t) => {
  t.equal(texts("'''Foo. Bar''' is a thing.").length, 1, 'bold with a period inside')
  t.equal(texts("'''Foo. ''bar'' baz''' is a thing.").length, 1, 'bold with an italic inside')
  t.equal(texts("'''Foo ''bar. baz''''' is a thing.").length, 1, 'bold and italic, both open')
  t.equal(texts("'''Bold sentence.''' Next sentence.").length, 2, 'a closed bold still splits')
  t.end()
})
