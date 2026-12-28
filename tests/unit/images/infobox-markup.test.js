import test from 'tape'
import wtf from '../../lib/index.js'

test('infobox image markup is normalized to a filename', (t) => {
  const doc = wtf('{{Infobox Unternehmen|Logo=[[Datei:BBDO Logo.png]]}}')
  const image = doc.images()[0]

  t.equal(image.file(), 'File:BBDO_Logo.png', 'strips brackets and normalizes the image namespace')
  t.equal(
    image.url(),
    'https://en.wikipedia.org/wiki/Special:Redirect/file/BBDO_Logo.png',
    'image URL contains only the filename'
  )
  t.end()
})

test('infobox image options do not leak into filenames', (t) => {
  const doc = wtf('{{Infobox company|image=[[File:Company logo.png|thumb|200px|A logo]]}}')
  t.equal(doc.images()[0].file(), 'File:Company_logo.png', 'filename excludes options')
  t.equal(doc.images()[0].url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Company_logo.png', 'URL excludes options')
  t.end()
})

test('one infobox field can hold several files', (t) => {
  const doc = wtf(`{{Infobox website
| name = Facebook
| logo = [[File:Facebook f logo (2019).svg |100px]]<br/><br/>[[File:Facebook Logo (2019).svg|196px|the [[Facebook]] wordmark]]
}}`)
  const images = doc.infobox().images()
  t.deepEqual(
    images.map((image) => image.file()),
    ['File:Facebook_f_logo_(2019).svg', 'File:Facebook_Logo_(2019).svg'],
    'one image per file'
  )
  t.equal(images[0].caption(), '', 'the second file is not a caption of the first')
  t.equal(images[0].wikitext(), '[[File:Facebook f logo (2019).svg |100px]]', 'wikitext is one file')
  t.equal(images[1].caption(), 'the Facebook wordmark', 'second caption')
  t.equal(images[1].links()[0].page(), 'Facebook', 'second caption link')
  t.equal(doc.images()[0].caption(), '', 'the document image has no leftover markup')
  t.end()
})

test('text around infobox image markup is ignored', (t) => {
  const doc = wtf('{{Infobox person|image=Portrait: [[File:Jane.jpg|200px]]<br/>photo by [[John]]}}')
  const images = doc.infobox().images()
  t.equal(images.length, 1, 'one image')
  t.equal(images[0].file(), 'File:Jane.jpg', 'filename excludes the text before it')
  t.equal(images[0].caption(), '', 'the text after it is not a caption')
  t.end()
})
