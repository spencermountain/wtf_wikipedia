import test from 'tape'
import wtf from '../_lib.js'

// swap globalThis.fetch for one stubbed json response, capturing request urls
const mockHttp = async (response, run) => {
  const original = globalThis.fetch
  const urls = []
  globalThis.fetch = async (url) => {
    urls.push(String(url))
    return { ok: true, json: async () => response }
  }
  try {
    await run(urls)
  } finally {
    globalThis.fetch = original
  }
}

const page = `'''Foo''' is a league.
==Teams==
{{Fake teams table}}
some text
==Stats==
{{notelist}}
{{clear}}
{{Fake stats table}}
{{Fake stats table}}
==References==
{{Reflist}}
{{Some navbox}}
==External links==
{{Another navbox}}
`

const table = `{| class="wikitable"
! Pos !! Team
|-
| 1 || [[Bayern Munich]]
|-
| 2 || [[Borussia Dortmund]]
|}`
const navbox = `<div class="navbox" style="x"><table><tr><td>[[A]] · [[B]]</td></tr></table></div>`
const stats = `<templatestyles src="Module:Sports table/styles.css"></templatestyles>
{| class="wikitable"
! Team<div class="navbar plainlinks hlist navbar-mini" style="float:right"><ul><li>[[Template:Fake stats table|v]]</li></ul></div> !! Pld
|-
| Bayern || 34
|}`

test('transclusions methods exist', function (t) {
  const doc = wtf('')
  t.equal(typeof doc.transclusions, 'function', 'doc has transclusions')
  t.equal(typeof doc.hasTransclusions, 'function', 'doc has hasTransclusions')
  t.equal(typeof doc.expandTransclusions, 'function', 'doc has expandTransclusions')
  t.end()
})

test('transclusions finds bare unknown templates in body sections', function (t) {
  const doc = wtf(page)
  const names = doc.transclusions().map((tmpl) => tmpl.json().template)
  t.deepEqual(names, ['Fake teams table', 'notelist', 'Fake stats table', 'Fake stats table'], 'body templates only')
  t.equal(doc.hasTransclusions(), true, 'has transclusions')
  t.equal(wtf('hello {{convert|3|km}} world').hasTransclusions(), false, 'known templates are not candidates')
  t.equal(wtf('==Hi==\n{{Foo|bar=1}}').hasTransclusions(), false, 'templates with params are not candidates')
  t.equal(wtf('==Hi==\n{{Foo-stub}}\n{{DEFAULTSORT:Foo}}').hasTransclusions(), false, 'stubs and magic words are not candidates')
  t.end()
})

test('expandTransclusions splices kept expansions and re-parses', async function (t) {
  const doc = wtf(page, { title: 'Foo league', lang: 'de' })
  const wikitext = [table, '<div></div>', stats, stats].join('\nWTFWIKIPEDIASPLIT\n')
  await mockHttp({ expandtemplates: { wikitext } }, async (urls) => {
    const full = await doc.expandTransclusions()
    t.ok(urls[0].startsWith('https://de.wikipedia.org/w/api.php?'), 'uses the doc language')
    t.ok(/action=expandtemplates/.test(urls[0]), 'uses expandtemplates')
    t.ok(/title=Foo%20league/.test(urls[0]), 'passes the page title as context')
    t.ok(urls[0].includes('text=') && urls[0].includes('Fake%20teams%20table'), 'sends the template wikitext')
    t.notEqual(full, doc, 'returns a new document')
    t.equal(doc.section('Teams').tables().length, 0, 'original is unchanged')
    t.equal(full.title, 'Foo league', 'keeps the doc options')
    t.equal(full.section('Teams').tables().length, 1, 'teams table spliced-in')
    t.equal(full.section('Teams').tables()[0].json().data.rows.length, 2, 'parsed the table rows')
    t.equal(full.section('Teams').text(), 'some text', 'rest of section kept')
    t.equal(full.section('Stats').tables().length, 2, 'both repeated templates expanded')
    const header = Object.keys(full.section('Stats').tables()[0].json().data.rows[0])
    t.deepEqual(header, ['team', 'pld'], 'templatestyles and navbar stripped from headers')
    const left = full.section('Stats').templates().map((tmpl) => tmpl.json().template)
    t.deepEqual(left, ['notelist'], 'formatting helpers left as templates')
    t.equal(full.section('References').templates().length, 2, 'end-matter untouched')
  })
  t.end()
})

test('expandTransclusions returns the same doc when there is nothing to do', async function (t) {
  const plain = wtf('hello world')
  const same = await plain.expandTransclusions()
  t.equal(same, plain, 'no candidates - no request, same doc')

  const doc = wtf(page)
  await mockHttp({ expandtemplates: { wikitext: [navbox, '', navbox, navbox].join('\nWTFWIKIPEDIASPLIT\n') } }, async () => {
    const res = await doc.expandTransclusions()
    t.equal(res, doc, 'all expansions rejected - same doc')
  })
  await mockHttp({}, async () => {
    const res = await doc.expandTransclusions({ silent: true })
    t.equal(res, doc, 'failed request - same doc')
  })
  await mockHttp({ expandtemplates: { wikitext: 'only one part' } }, async () => {
    const res = await doc.expandTransclusions()
    t.equal(res, doc, 'mismatched parts - same doc')
  })
  t.end()
})
