import test from 'tape'
import wtf from '../../lib/index.js'
import readFile from '../../lib/_cachedPage.js'

test('gallery-tag', (t) => {
  const str = `
hey cool!
==Paintings==
While his early works were often brilliant, luminous [[watercolor]]s, by 1887 he had switched firmly to oils. Zorn was a prolific artist. He became an international success as one of the most acclaimed portrait painters of his era. His sitters included three American Presidents, nobility, the Swedish king and queen and numerous members of high society. Zorn also painted portraits of family members, friends, and self-portraits. Zorn is also famous for his nude paintings.<ref name="safran-arts.com"/> His fondness of painting full-figured women gave rise to the terms Zorn's ''kulla'' or ''dalakulla'', an unmarried woman or girl from [[Dalecarlia]], as the women were called in the local [[dialect]] of the region Zorn lived.

<gallery widths="200px" heights="200px" caption="Nudes">
File:Freya (1901) by Anders Zorn.jpg|''[[Freyja|Freya]]'', 1901
File:ZORN på sandhamn.jpg|Woman bathing at Sandhamn, 1906
File:Anders Zorn I werners eka-1917.jpg|Woman in a boat, 1917
File:Anders Zorn - I Sängkammaren.jpg|''In the bedroom'', 1918
File:Anders Zorn - Ateljéidyll.jpg|G''Studio Idyll'', 1918
</gallery>

The paintings have the freedom and energy of  sketches, using warm and cool light and shade areas<ref name="safran-arts.com"/> with contrasting areas of warm and cool tones, and an understanding of colour contrasts and reflected lights. Zorn's accomplished use of the brush allows the forms and the texture of the painted subject to reflect and transmit light. In addition to portraits and nudes, Zorn excelled in realistic depictions of water, as well as scenes depicting rustic life and customs.
  `
  const doc = wtf(str)
  t.deepEqual(doc.section('paintings').templates('gallery').length, 1, 'section-has-gallery')
  const templ = doc.templates()[0].json()
  t.deepEqual(templ.kind, 'gallery', 'document-has-template')
  t.deepEqual(templ.data.images.length, 5, '5 images')
  t.deepEqual(templ.data.images[0].caption.links[0].page, 'Freyja', 'image has caption')
  t.deepEqual(doc.images().length, 5, 'images() finds gallery')
  t.end()
})

test('gallery-tag-2', (t) => {
  const doc = wtf(`hello

  <gallery>
   Culex-female.jpg|Stechmücke
   Black Fly.png|Kriebelmücke
   Culicoides-imicola-bloodfeeding.jpg|Gnitzen
   Tipula oleracea female (Linnaeus 1758).jpg|Schnake
   Chironomus plumosus01.jpg|Zuckmücke
   Psychodidae.jpg|Schmetterlingsmücke
   Fly February 2009-2.jpg|Haarmücke
   Sciara_analis_de.jpg|Trauermücke
  </gallery>

  foo`)
  const templ = doc.templates()[0].json()
  t.deepEqual(templ.kind, 'gallery', 'document-has-template')
  t.deepEqual(templ.data.images.length, 8, '8 images')
  t.deepEqual(templ.data.images[0].file, 'File:Culex-female.jpg', 'got filename')
  t.end()
})

test('gallery-template', (t) => {
  const str = `{{Gallery|width=200 |lines=4
|File:India1909PrevailingRaces.JPG|The map of the prevailing "races" of India (now discredited) based on the 1901 Census of British India. The Kurmi are shown both in the [[United Provinces of Agra and Oudh|United Provinces]] (UP) and the [[Central Provinces]].
|File:Kurmi sowing.jpg|An "ethnographic" photograph from 1916 showing Kurmi farmers, both men and women, sowing a field.
|File:Kurmi threshing.jpg|Another ethnographic print from 1916 showing a Kurmi family employing its beasts of burden to thresh wheat.
|File:Kurmi winnowing.jpg|A third print from the same collection showing the Kurmi family winnowing.
}} `
  const templ = wtf(str).templates()[0].json()
  t.deepEqual(templ.kind, 'gallery', 'document-has-template')
  t.deepEqual(templ.data.images.length, 4, 'has 4 images')
  t.ok(templ.data.images[0].caption.text.startsWith('The map of'), 'preserves caption text')
  t.equal(templ.data.images[0].caption.links[0].page, 'United Provinces of Agra and Oudh', 'preserves caption links')
  t.end()
})

test('from-infobox', (t) => {
  const doc = readFile('Jodie-Emery')
  t.equal(
    doc.infoboxes()[0].images()[0].thumbnail(),
    'https://en.wikipedia.org/wiki/Special:Redirect/file/Marc_Emery_and_Jodie_Emery.JPG?width=300',
    'has correct thumbnail'
  )
  t.end()
})

test('img-alt', (t) => {
  const str = `[[File:Wikipedesketch1.png|thumb|alt=A cartoon centipede detailed description.|The Wikipede edits ''[[Myriapoda]]''.]]`
  const image = wtf(str).images()[0]
  const img = image.json().data
  t.equal(img.file, 'File:Wikipedesketch1.png', 'file')
  t.equal(image.thumbnail(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Wikipedesketch1.png?width=300', 'thumb')
  t.equal(image.url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Wikipedesketch1.png', 'image')
  t.equal(img.caption.text, 'The Wikipede edits Myriapoda.', 'caption')
  t.equal(img.alt, 'A cartoon centipede detailed description.', 'alt')
  t.end()
})

test('parsed-captions', (t) => {
  const str = `[[File:Volkswagen W12.jpg|thumb|upright|[[Volkswagen Group]] W12 engine from the [[Volkswagen Phaeton|Volkswagen Phaeton W12]]]]`
  const image = wtf(str).images()[0]
  const img = image.json().data
  t.equal(img.caption.text, 'Volkswagen Group W12 engine from the Volkswagen Phaeton W12', 'caption')
  t.end()
})
