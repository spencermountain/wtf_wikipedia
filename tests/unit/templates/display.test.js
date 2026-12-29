import test from 'tape'
import wtf from '../../lib/index.js'

const first = (str) => wtf(str).templates()[0]

test('template display modes', (t) => {
  // inline: a text-rendering built-in
  t.equal(first(`{{start date|1894}}`).display, 'inline', 'start date is inline')
  t.equal(first(`{{start date|1894}}`).json().display, 'inline', 'json carries display')
  // the display-none folder
  t.equal(first(`{{short description|a thing}}`).display, 'none', 'short description is none')
  // the world's display map, by kind
  t.equal(first(`{{main|Foo}}`).display, 'block', 'hatnote is block')
  t.equal(first(`{{Infobox person|name=Foo}}`).display, 'block', 'infobox is block')
  t.equal(wtf(`{{Infobox person|name=Foo}}`).infobox().display, 'block', 'infobox class has display')
  t.equal(wtf(`{{Infobox person|name=Foo}}`).infobox().json().display, 'block', 'infobox json has display')
  // the display-block folder
  t.equal(first(`{{wide image|Foo.jpg|600px|a caption}}`).display, 'block', 'wide image is block')
  t.equal(first(`{{quote|text=hello|author=me}}`).display, 'block', 'quote is block')
  t.equal(first(`{{reflist}}`).display, 'block', 'reflist is block')
  t.equal(first(`{{weather box/concise c|1|2|3}}`).display, 'block', 'weather box is block')
  t.equal(first(`{{portuguese name|Silva|Santos}}`).display, 'block', 'portuguese name is block')
  t.equal(first(`{{blockquote|some words}}`).display, 'block', 'blockquote is block')
  // unknown templates render nothing, so they are none
  t.equal(first(`{{nonsense template|a}}`).display, 'none', 'unknown is none')
  t.equal(first(`{{nonsense template|a}}`).kind, null, 'unknown has null kind')
  // aliases inherit the display of their target
  t.equal(first(`{{seealso|Foo}}`).display, 'block', 'hatnote alias is block')
  // literals
  t.equal(first(`__NOTOC__`).display, 'none', 'notoc is none')
  t.equal(first(`hello\n----\nworld`).display, 'block', 'horizontal rule is block')
  // spans
  t.equal(first(`<gallery>\nFoo.jpg|one\n</gallery>`).display, 'block', 'gallery is block')
  t.end()
})

test('template display is configurable on the world', (t) => {
  // a plugin edits the default world's display map
  wtf.extend((models, templates, infoboxes, i18n, defaultWorld) => {
    defaultWorld.display['citation needed'] = 'block'
  })
  t.equal(first(`x {{citation needed|date=May 2020}}`).display, 'block', 'display map override by name')
  wtf.extend((models, templates, infoboxes, i18n, defaultWorld) => {
    delete defaultWorld.display['citation needed']
  })
  t.equal(first(`x {{citation needed|date=May 2020}}`).display, 'none', 'override removed')
  t.end()
})

test('templates() narrows by display', (t) => {
  const doc = wtf(`{{short description|a thing}}
{{main|Foo}}
{{Infobox person|name=Foo}}
hello {{start date|1894}} and {{nonsense template|a}}
{{reflist}}`)
  const all = doc.templates()
  t.equal(all.length, 6, 'six templates')
  t.deepEqual(
    all.block().map((tmpl) => tmpl.type),
    ['hatnote', 'infobox', 'reflist'],
    'block templates'
  )
  t.deepEqual(
    all.inline().map((tmpl) => tmpl.type),
    ['date'],
    'inline templates'
  )
  t.deepEqual(
    all.displayNone().map((tmpl) => tmpl.type),
    ['short description', 'nonsense template'],
    'none templates'
  )
  t.equal(all.block().json().length, 3, 'filtered collection still chains')
  t.equal(doc.sections()[0].templates().block().length, 3, 'works on a section too')
  t.end()
})

test('i18n overlay templates declare or inherit display', (t) => {
  wtf.extend((models, templates, infoboxes, i18n) => {
    const kasten = (tmpl, list, parse) => {
      list.push(parse(tmpl))
      return ''
    }
    kasten.display = 'block'
    // stands for a core hatnote, so it takes the hatnote's display
    const siehe = (tmpl, list, parse) => {
      list.push(parse(tmpl))
      return ''
    }
    siehe.kind = 'see also'
    // renders text, declares nothing
    const zahl = (tmpl, list, parse) => parse(tmpl).list[0] || ''
    i18n.byLang.xx = { kasten, siehe, zahl }
  })
  const onXx = (str) => wtf(str, { lang: 'xx' }).templates()[0]
  t.equal(onXx(`{{kasten|a}}`).display, 'block', 'declared block')
  t.equal(onXx(`{{siehe|Foo}}`).display, 'block', 'inherits block from its kind')
  t.equal(onXx(`{{siehe|Foo}}`).kind, 'see also', 'keeps its kind')
  t.equal(wtf(`{{siehe|Foo}}`).templates()[0].display, 'none', 'unknown off the overlay wiki')
  t.equal(wtf(`x {{zahl|7}}`, { lang: 'xx' }).templates().length, 0, 'text-only handler keeps no data')
  wtf.extend((models, templates, infoboxes, i18n) => {
    delete i18n.byLang.xx
  })
  t.end()
})

test('english block template aliases', (t) => {
  const firstOf = (str) => wtf(str).templates()[0]
  // hatnotes all share the kind, and keep their flavour in data.type
  t.equal(firstOf(`{{also|Foo}}`).kind, 'hatnote', 'also')
  t.equal(firstOf(`{{also|Foo}}`).json().data.type.text, 'see also', 'also is a see-also')
  t.equal(firstOf(`{{also|Foo}}`).display, 'block', 'also is block')
  t.equal(firstOf(`{{otheruses}}`).json().data.type.text, 'other uses', 'otheruses')
  t.equal(firstOf(`{{dablink|some note}}`).kind, 'hatnote', 'dablink')
  t.equal(firstOf(`{{confused|Bar}}`).json().data.type.text, 'distinguish', 'confused')
  t.equal(firstOf(`{{unref|date=May 2020}}`).kind, 'unreferenced', 'unref')
  t.equal(firstOf(`{{panorama|Foo.jpg|800px|a view}}`).kind, 'wide image', 'panorama')
  t.equal(firstOf(`{{panorama|Foo.jpg|800px|a view}}`).display, 'block', 'panorama is block')
  t.equal(firstOf(`{{redirects here|Foo}}`).kind, 'redirect', 'redirects here')
  t.end()
})
