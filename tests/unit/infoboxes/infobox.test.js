import withoutWiki from '../../lib/withoutWiki.js'
import test from 'tape'
import wtf from '../../lib/index.js'

test('infobox', function (t) {
  const str = `
  {{Infobox settlement
  | name = New York City
  | official_name                   = City of New York
  | settlement_type                 = [[City]]
  | named_for                       = [[James II of England|James, Duke of York]]
  | coordinates                     = {{coord|40.7127|N|74.0059|W|region:US-NY|format=dms|display=inline,title}}
  }}

  The '''City of New York''', often called '''New York City'''
  `
  const arr = wtf(str).infoboxes()
  t.equal(arr.length, 1, 'have one infobox')
  t.end()
})

test('node.js-infobox-logo', function (t) {
  const str = `{{Infobox software
    | name = Node.js
    | logo = [[File:Node.js logo.svg|frameless]]
    | author = [[Ryan Dahl]]
    | developer = Various
    | released = {{Start date and age|2009|05|27}}<ref>{{cite web | url=https://github.com/joyent/node/tags?after=v0.0.4 | accessdate = 2 August 2014|title=node-v0.x-archive on GitHub}}</ref>
    | latest release version = 13.5.0
    | latest release date = {{Start date and age|2019|12|18}}<ref>{{cite web|url=https://github.com/nodejs/node/blob/master/doc/changelogs/CHANGELOG_V13.md|accessdate = 22 November 2019|title= Node.js 13 ChangeLog|via=[[GitHub]]}}</ref>
    | programming language = [[C (programming language)|C]], [[C++]], [[JavaScript]]
    | operating system = [[Linux]], [[macOS]], [[Microsoft Windows]], [[SmartOS]], [[FreeBSD]], [[OpenBSD]], [[IBM AIX]]<ref name="supportedOS">{{cite web|url=https://github.com/nodejs/node/blob/master/BUILDING.md|title=nodejs/node|website=GitHub}}</ref>
    | genre = [[Runtime system|Runtime environment]]
    | license = [[MIT license]]<ref>{{cite web|title=node/LICENSE at master|url=https://github.com/nodejs/node/blob/master/LICENSE|website=GitHub|publisher=Node.js Foundation|accessdate = 17 September 2018|date=17 September 2018}}</ref><ref>{{cite web|title=The MIT License|url=https://opensource.org/licenses/MIT|website=Open Source Initiative|accessdate = 17 September 2018|date=17 September 2018}}</ref>
    }}
`
  const obj = wtf(str).infoboxes()[0]
  t.equal(obj.images()[0].file(), 'File:Node.js_logo.svg', 'found logo filename')
  t.end()
})

test('french-infobox', function (t) {
  const str = `{{Infobox Société
  | couleur boîte             = 706D6E
  | titre blanc               = oui
  | nom                       = Microsoft Corporation
  | secteurs d'activités      = found1
  | siège (ville)             = city
  | société sœur              = sister
  | chiffre d'affaires        = found2
 }}
`
  const obj = wtf(str).infoboxes()[0]
  t.equal(obj.get(`secteurs d'activités`).text(), 'found1', 'found secteurs val')
  t.equal(obj.get(`chiffre d'affaires`).text(), 'found2', 'found chiffre val')
  t.equal(obj.get(`siège (ville)`).text(), 'city', 'found city val')
  t.equal(obj.get(`société sœur`).text(), 'sister', 'found sister val')
  t.end()
})

test('nested-london-infobox', function (t) {
  const str = `{{Infobox country
  | common_name = United Kingdom
  | name = {{collapsible list
   | title = hello
   | {{Infobox
    | data1={{lang|foo}}
    | data2=bar
    }}
   }}
  }}
`
  const obj = wtf(str).infobox('country')
  t.equal(obj.get(`common_name`).text(), 'United Kingdom', 'found common_name val')
  t.equal(obj.get(`name`).text(), 'hello', 'found name val')
  t.end()
})


test('ukrainian-infobox', function (t) {
  let str = `{{Картка
  |foo = bar
  |назва   = Приклад необов'язкового заголовка
  }}`
  let doc = wtf(str)
  let json = { foo: {} }
  if (doc.infoboxes()[0]) {
    json = doc.infoboxes()[0].json().data
  }
  t.equal(json.foo.text, 'bar', 'ukr infobox')


  str = `{{Картка:Лідер
| оригінал імені    = foo
| жінка             = bar
}}`
  doc = wtf(str)
  json = { foo: {} }
  if (doc.infoboxes()[0]) {
    json = doc.infoboxes()[0].json().data
  }
  t.equal(json.жінка.text, 'bar', 'ukr officeholder infobox')
  t.end()
})


test('tabs-in-infobox', function (t) {
  const str = `{{Infobox officeholder
|successor1		= [[Wistin Abela]]
|term_end2		= March 1997
|alma_mater             = [[St Peter's College, Oxford]]
}}
`
  const obj = wtf(str).infobox()
  t.equal(obj.get(`successor1`).text(), 'Wistin Abela', 'found successor1 val')
  t.equal(obj.get(`term_end2`).text(), 'March 1997', 'found term_end2 val')
  t.equal(obj.get(`alma_mater`).text(), `St Peter's College, Oxford`, 'found alma_mater val')
  t.end()
})


test('slash-in-infobox', function (t) {
  const str = ` 
{{Infobox officeholder
  | predecessor2        = [[Dick Cheney]]
  | successor2          = [[Mike Pence]]
  | jr/sr3              = United States Senator
  | term_end3           = January 15, 2009 
}}`

  const doc = wtf(str)
  const json = doc.infobox().json().data
  t.equal(json.term_end3.text, 'January 15, 2009', 'term_end3')
  t.equal(json['jr/sr3'].text, 'United States Senator', 'slash')
  t.end()
})

test('double-prop-infobox', function (t) {
  const str = ` {{Infobox officeholder
    | name                = Dr. Rajesh Sonkar
    | office              = [[President Bhartiya Janta Party(BJP) Indore, Madhya Pradesh]]
    | term_start          = 10 May 2020
    | Office              =
    }}`
  const doc = wtf(str)
  const json = doc.infobox().json().data
  t.equal(json['office'].text, 'President Bhartiya Janta Party(BJP) Indore, Madhya Pradesh', 'office')
  t.end()
})

test('infobox image', (t) => {
  const inf = wtf('{{Infobox building|name=Arts Club|image=Foo bar.jpg|caption=neat}}').infobox()
  const img = inf.images()[0]
  t.equal(img.file(), 'File:Foo_bar.jpg', 'image filename')
  t.equal(img.caption(), 'neat', 'image caption')
  t.equal(img.url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Foo_bar.jpg', 'image URL')
  t.equal(wtf('{{Infobox person|name=NoPic}}').infobox().images()[0], undefined, 'no image is undefined')
  t.end()
})

test('infobox coordinates on the equator and prime meridian', (t) => {
  for (const [lat, lon] of [[0, 12], [12, 0], [0, 0], [-12, 34]]) {
    const doc = wtf(`{{infobox settlement|latitude=${lat}|longitude=${lon}}}`)
    const expected = { template: 'infobox/lat-long', lat, lon }
    t.deepEqual(withoutWiki(doc.infobox().coordinates()), expected, 'accepts both coordinates')
    t.deepEqual(withoutWiki(doc.coordinates()), [expected], 'document exposes the same coordinates')
  }
  for (const fields of ['latitude=0', 'longitude=0', 'latitude=unknown|longitude=0']) {
    t.equal(wtf(`{{infobox settlement|${fields}}}`).infobox().coordinates(), null, 'requires two numbers')
  }
  t.end()
})
