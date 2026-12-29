import test from 'tape'
import wtf from '../../lib/index.js'

test('pointers find their citation', (t) => {
  const doc = wtf(`Smith said so.{{sfn|Smith|2001|p=4}} Both did.{{sfn|Jones|Brown|1999}} Doe too.{{harvnb|Doe|2010|loc=ch. 2}} Nobody.{{sfn|Nobody|1900}}

== References ==
* {{cite book|last=Smith|first=J|year=2001|title=The Smith Book}}
* {{cite book|last1=Jones|first1=A|last2=Brown|date=1999-03-01|title=The Jones Book}}
* {{cite web|author=Doe, J|year=2010|title=The Doe Page|url=http://doe.com}}`)
  const refs = doc.references()
  const pointers = refs.filter((r) => r.format === 'pointer')
  t.equal(pointers.length, 4, 'four pointers')
  t.equal(pointers[0].source().title(), 'The Smith Book', 'surname and year')
  t.equal(pointers[1].source().title(), 'The Jones Book', 'two surnames, year from the date')
  t.equal(pointers[2].source().title(), 'The Doe Page', 'surname from an author field')
  t.equal(pointers[3].source(), null, 'no citation for an unknown pointer')
  t.equal(pointers[0].title(), 'Smith 2001', 'a pointer is titled by its author and year')
  t.equal(pointers[0].json().data.title, undefined, 'a pointer holds only its own fields')
  refs.resolve()
  t.equal(pointers[0].json().data.title.text, 'The Smith Book', 'resolve copies the source fields in')
  t.equal(pointers[0].json().data.p.text, '4', 'and keeps the pointer\'s own')
  t.equal(pointers[0].title(), 'The Smith Book', 'a resolved pointer is titled by its source')
  t.end()
})

test('ref= anchors', (t) => {
  const doc = wtf(`A.{{sfn|Xavier|1990}} B.{{sfn|York|1990}}
* {{cite book|last=X|year=1990|ref={{sfnref|Xavier|1990}}|title=W}}
* {{cite book|last=Y|year=1990|ref=CITEREFYork1990|title=Z}}`)
  const pointers = doc.references().filter((r) => r.format === 'pointer')
  t.equal(pointers[0].source().title(), 'W', 'sfnref builds the anchor')
  t.equal(pointers[1].source().title(), 'Z', 'a literal CITEREF anchor')
  t.equal(doc.references().filter((r) => r.format === 'template').length, 2, 'sfnref is not a reference itself')
  t.end()
})

test('sfn surnames and sfnm', (t) => {
  const sfn = wtf('A.{{sfn|Smith|Jones|Brown|2001|pp=4-5}}').references()[0].json()
  t.equal(sfn.data.author.text, 'Smith', 'first surname')
  t.equal(sfn.data.author3.text, 'Brown', 'third surname')
  t.equal(sfn.data.year.text, '2001', 'year')
  t.equal(sfn.data.pp.text, '4-5', 'pages')
  const doc = wtf(`A.{{sfnm|1a1=Smith|1y=2001|2a1=Jones|2y=1999}}
* {{cite book|last=Jones|year=1999|title=J}}`)
  const sfnm = doc.references().find((r) => r.format === 'pointer')
  t.equal(sfnm.source().title(), 'J', 'sfnm resolves any of its sources')
  t.end()
})

test('footnote templates are text references', (t) => {
  const doc = wtf('hello {{refn|group=groupname|name=name|Contents of the footnote}} world {{efn|A short note}} end')
  const refs = doc.references().map((r) => r.json())
  t.equal(refs.length, 2, 'two footnotes')
  t.equal(refs[0].format, 'text', 'refn is text')
  t.equal(refs[0].data.inline.text, 'Contents of the footnote', 'footnote text is inline')
  t.equal(refs[0].name, 'name', 'name hoisted from the template')
  t.equal(refs[0].group, 'groupname', 'group hoisted from the template')
  t.equal(refs[0].data.name, undefined, 'and gone from the data')
  t.equal(refs[1].kind, 'refn', 'efn is a refn')
  t.equal(refs[1].data.inline.text, 'A short note', 'efn text')
  t.equal(doc.text(), 'hello world end', 'footnotes leave the text')
  t.end()
})
