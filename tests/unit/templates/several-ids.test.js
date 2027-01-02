import test from 'tape'
import wtf from '../../lib/index.js'

test('identifiers with several ids', (t) => {
  const arr = [
    ['{{OCLC|1|2|3}}', 'OCLC 1, 2, 3'],
    ['{{PMID|1|2}}', 'PMID 1, 2'],
    ['{{PMC|1|2}}', 'PMC 1, 2'],
    ['{{ISSN|0028-0836|1476-4687}}', 'ISSN 0028-0836, 1476-4687'],
    ['{{doi|10.1000/a|10.1000/b}}', 'doi:10.1000/a, 10.1000/b'],
    ['{{hdl|1/2|3/4}}', 'hdl:1/2, 3/4'],
    ['{{ISBN|978-0-306-40615-7|0-306-40615-2}}', 'ISBN 978-0-306-40615-7, 0-306-40615-2'],
    // only one id
    ['{{OCLC|1}}', 'OCLC 1'],
    ['{{OCLC|1|}}', 'OCLC 1'],
    ['{{OCLC|1||3}}', 'OCLC 1'],
    ['{{ISBN|978-0-306-40615-7|}}', 'ISBN 978-0-306-40615-7'],
    // these ones take a single id
    ['{{JSTOR|1|2}}', 'JSTOR 1'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('each id is a link', (t) => {
  const links = wtf('see {{PMID|12345|678}}.').links()
  t.deepEqual(
    links.map((l) => l.href()),
    ['https://pubmed.ncbi.nlm.nih.gov/12345', 'https://pubmed.ncbi.nlm.nih.gov/678'],
    'urls'
  )
  t.deepEqual(
    links.map((l) => l.text()),
    ['PMID 12345', '678'],
    'labels'
  )
  t.end()
})
