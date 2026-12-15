import test from 'tape'
import wtf from '../../lib/index.js'

// 'Works by X at Site' external-link templates, as used on Aristotle
test('author external links', (t) => {
  const cases = [
    [
      '{{Gutenberg author | id=2747}}',
      'Works by Aristotle at Project Gutenberg',
      'https://www.gutenberg.org/ebooks/author/2747',
    ],
    [
      '{{Gutenberg author|id=Aristotle|name=Aristotle}}',
      'Works by Aristotle at Project Gutenberg',
      'https://www.gutenberg.org/author/Aristotle',
    ],
    ['{{Librivox author | id=602}}', 'Works by Aristotle at LibriVox', 'https://librivox.org/author/602'],
    ['{{OL author | OL22105A}}', 'Works by Aristotle at Open Library', 'https://openlibrary.org/authors/OL22105A'],
    [
      '{{BHL author|1234}}',
      'Works by Aristotle at the Biodiversity Heritage Library',
      'https://www.biodiversitylibrary.org/creator/1234',
    ],
    [
      '{{Internet Archive author}}',
      'Works by or about Aristotle at the Internet Archive',
      'https://archive.org/search.php?query=creator%3A%22Aristotle%22',
    ],
    ['{{PhilPapers|category|aristotle}}', 'Aristotle at PhilPapers', 'https://philpapers.org/browse/aristotle'],
    [
      '{{InPho | thinker | 2553}}',
      'Aristotle at the Indiana Philosophy Ontology Project',
      'https://www.inphoproject.org/thinker/2553',
    ],
    [
      '{{StandardEbooks|Standard Ebooks URL=https://standardebooks.org/ebooks/aristotle}}',
      'Works by Aristotle in eBook form at Standard Ebooks',
      'https://standardebooks.org/ebooks/aristotle',
    ],
    [
      '{{StandardEbooks|url=https://standardebooks.org/ebooks/aristotle/poetics|name=Poetics}}',
      'Poetics at Standard Ebooks',
      'https://standardebooks.org/ebooks/aristotle/poetics',
    ],
  ]
  cases.forEach(([input, text, url]) => {
    const doc = wtf(input, { title: 'Aristotle' })
    t.equal(doc.text(), text, input)
    t.equal(doc.links()[0]?.json().site, url, 'url: ' + input)
  })
  t.equal(
    wtf('{{BHL author}}', { title: 'Aristotle' }).text(),
    'Works by Aristotle at the Biodiversity Heritage Library',
    'no id: text without a link'
  )
  t.equal(wtf('{{BHL author}}', { title: 'Aristotle' }).links().length, 0, 'no id: no link')
  t.end()
})

test('sister-project inline links keep their lead-in', (t) => {
  const cases = [
    ['{{Commons category-inline|Alchemy}}', 'Media related to Alchemy at Wikimedia Commons'],
    ['{{wikiquote-inline|Aristotle}}', 'Quotations related to Aristotle at Wikiquote'],
    ['{{wikisource-inline|Aristotle}}', 'Works related to Aristotle at Wikisource'],
    [
      '{{IMDb title|0031981|The Story of Alexander Graham Bell|(1939)}}',
      'The Story of Alexander Graham Bell (1939) at IMDb',
    ],
  ]
  cases.forEach(([input, text]) => {
    t.equal(wtf(input).text(), text, input)
  })
  t.end()
})
