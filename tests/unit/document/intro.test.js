import test from 'tape'
import wtf from '../../lib/index.js'
import readFile from '../../lib/_cachedPage.js'

test('intro - first sentence of the lead', (t) => {
  t.equal(readFile('Royal-Cinema').intro(), 'The Royal Cinema is an Art Moderne event venue and cinema in Toronto, Canada.', 'cached page')
  t.equal(readFile('Radiohead').intro(), 'Radiohead are an English rock band formed in Abingdon, Oxfordshire, in 1985.', 'skips hatnote templates')
  t.equal(readFile('Bodmin').intro(), 'Bodmin (Cornish: Bosvena ) is a civil parish and historic town in Cornwall, England, United Kingdom.', 'skips infobox and coord')
  const doc = wtf(`{{Infobox person|name=Foo}}\n[[File:Foo.jpg|thumb|a caption.]]\n'''Foo''' is a bar. Foo was born in 1900.\n\n==History==\nIt began.`)
  t.equal(doc.intro(), 'Foo is a bar.', 'ignores infobox and image caption, stops at one sentence')
  t.end()
})

test('intro - null when there is nothing sensible', (t) => {
  t.equal(readFile('Redirect').intro(), null, 'redirect')
  t.equal(readFile('Barry').intro(), null, 'disambiguation page')
  t.equal(wtf('{{Infobox person|name=Foo}}').intro(), null, 'infobox-only lead')
  t.equal(wtf('').intro(), null, 'empty document')
  t.equal(wtf('==History==\nIt began in 1900.').intro(), null, 'no lead prose, only a later section')
  t.equal(wtf('Foo is a bar.', { namespace: 14 }).intro(), null, 'category namespace')
  t.equal(wtf('Foo is a bar.', { ns: 'Talk' }).intro(), null, 'named namespace')
  t.equal(wtf('Foo is a bar.', { namespace: 0 }).intro(), 'Foo is a bar.', 'article namespace')
  t.equal(wtf('Foo is a bar.', { ns: '0' }).intro(), 'Foo is a bar.', 'article namespace as string')
  t.end()
})

test('intro - other languages', (t) => {
  t.equal(wtf(`'''Paris''' est la capitale de la [[France]]. Elle se situe au cœur d'un bassin.`).intro(), 'Paris est la capitale de la France.', 'french')
  t.equal(wtf(`'''Berlin''' ist die Hauptstadt Deutschlands. Die Stadt hat 3,7 Mio. Einwohner.`).intro(), 'Berlin ist die Hauptstadt Deutschlands.', 'german')
  t.equal(wtf(`'''東京都'''（とうきょうと）は、[[日本]]の首都である。関東地方に位置する。`).intro(), '東京都（とうきょうと）は、日本の首都である。', 'japanese')
  t.equal(wtf(`'''Москва́''' — столица [[Россия|России]]. Город федерального значения.`).intro(), 'Москва́ — столица России.', 'russian')
  t.equal(wtf(`'''القاهرة''' هي عاصمة [[مصر]]. تقع على ضفاف النيل.`).intro(), 'القاهرة هي عاصمة مصر.', 'arabic')
  t.end()
})

test('intro - in json output', (t) => {
  const doc = readFile('Royal-Cinema')
  t.equal(doc.json().intro, doc.intro(), 'default format')
  t.equal(doc.json('sm').intro, doc.intro(), 'sm format')
  t.equal(doc.json('xl').intro, doc.intro(), 'xl format')
  t.equal(readFile('Redirect').json().intro, null, 'redirect json is null')
  t.equal(readFile('Barry').json().intro, null, 'disambiguation json is null')
  t.end()
})
