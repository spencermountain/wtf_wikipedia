import test from 'tape'
import wtf from '../../lib/index.js'

test('wiki lists inside list templates', (t) => {
  let str = `{{unbulleted list|{{Tree list}}\n* 90.8% [[Christianity]]\n** 85.5% [[Catholicism]]\n{{tree list/end}}|6.9% none}}`
  t.equal(wtf(str).text(), '90.8% Christianity\n\n85.5% Catholicism\n\n6.9% none', 'tree list inside ubl')
  t.equal(
    wtf(`{{Columns-list|colwidth=22em|\n* [[Actroid]]\n* [[Android science]]\n}}`).text(),
    '• Actroid\n\n• Android science',
    'columns-list'
  )
  t.equal(wtf(`{{bulleted list|a\n* b|c}}`).text(), '• a\n\n• b\n\n• c', 'bulleted list with a wiki line')
  t.end()
})

test('talk-page leftovers', (t) => {
  t.equal(wtf('{{Done|Won}}').text(), '✅ Won', 'done with text')
  t.equal(wtf('{{done}}').text(), '✅', 'done alone')
  t.equal(
    wtf('{{link note|note=Also available [https://archive.org/x here]}}').text(),
    '(Also available here)',
    'link note'
  )
  t.end()
})

test('ipa argument order', (t) => {
  let data = wtf('{{IPA|fr|paʁi|lang|audio=Fr-Paris.ogg}}').templates()[0].json().data
  t.equal(data.lang, 'fr', 'language first')
  t.equal(data.transcription, 'paʁi', 'transcription second')
  t.equal(data.audio, 'Fr-Paris.ogg', 'audio')
  data = wtf('{{IPA|/ˌlɔːrəm/}}').templates()[0].json().data
  t.equal(data.transcription, '/ˌlɔːrəm/', 'transcription alone')
  data = wtf('{{IPA-de|ˈbɛʁliːn}}').templates()[0].json().data
  t.equal(data.lang, 'de', 'language from the template name')
  t.equal(data.transcription, 'ˈbɛʁliːn', 'transcription from ipa-de')
  t.end()
})

test('spacing and punctuation fixes', (t) => {
  t.equal(
    wtf('23 July 1892{{spnd}}27 August 1975').text(),
    '23 July 1892 – 27 August 1975',
    'spnd has a trailing space'
  )
  t.equal(wtf('Pho (Vietnamese: phở&thinsp;) is a soup').text(), 'Pho (Vietnamese: phở ) is a soup', 'thinsp decoded')
  t.equal(
    wtf('Tokyo{{nihongo foot|東京|Tōkyō|post=,}} officially').text(),
    'Tokyo東京, officially',
    'nihongo foot keeps post'
  )
  t.end()
})

test('sentence splits around abbreviations', (t) => {
  let arr = [
    ['(Bob Smith Jr.) is a person. Next one.', 2],
    [`'''Napoleon I.''' war Kaiser. Next.`, 2],
    ['Aristóteles (384 a.C.) foi um filósofo. Outra frase.', 2],
    ['Platón (427 a. C.) fue un filósofo. Otra frase.', 2],
    ['He lives in the U.S. now. Next.', 2],
  ]
  arr.forEach(([str, n]) => {
    t.equal(wtf(str).sentences().length, n, str)
  })
  t.end()
})

test('flag codes used as language templates', (t) => {
  t.equal(wtf('{{ruS|Москва}}').text(), 'Москва', 'de ruS keeps its text')
  t.equal(wtf('{{jpn|東京}}').text(), '東京', 'zh jpn keeps its text')
  t.equal(wtf('{{USA|1912}}').text(), '🇺🇸 United States', 'a year variant is still a flag')
  t.end()
})

test('author external links', (t) => {
  let arr = [
    ['{{Nobelprize|123|name=Marie Curie}}', 'Marie Curie on NobelPrize.org'],
    ['{{NPG name|12345|John Smith}}', 'Portraits of John Smith at the National Portrait Gallery, London'],
    ['{{Art UK bio|john-smith-123|John Smith}}', 'Artworks by or after John Smith at the Art UK site'],
    ['{{FadedPage|Shortt, Adam|Adam Shortt|author=yes}}', 'Works by Adam Shortt at Faded Page (Canada)'],
    ['{{FadedPage|20160704|A Book}}', 'A Book at Faded Page (Canada)'],
    ['{{Proteopedia|1abc}}', 'Proteopedia 1abc'],
    ['{{PDB|1abc|2def}}', 'PDB: 1abc, 2def'],
    ['{{Britannica|9000|Topic}}', 'Topic at the Encyclopædia Britannica'],
  ]
  arr.forEach(([str, want]) => {
    t.equal(wtf(str).text(), want, str)
  })
  let links = wtf('{{PDB|1abc|2def}}')
    .links()
    .map((l) => l.json().site)
  t.deepEqual(links, ['https://www.rcsb.org/structure/1abc', 'https://www.rcsb.org/structure/2def'], 'pdb links')
  t.end()
})
