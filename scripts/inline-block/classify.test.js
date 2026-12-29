// node scripts/inline-block/classify.test.js
import test from 'tape'
import { classify, verdict } from './03-classify.js'

test('classify: inline span', (t) => {
  const html = '<p>WTFSTART <span class="convert">37 feet (11 m)</span> WTFEND</p>'
  t.equal(classify(html).display, 'inline')
  t.end()
})

test('classify: block div on one line', (t) => {
  const html = 'WTFSTART <div role="note" class="hatnote">Main article: <a href="/wiki/Foo">Foo</a></div> WTFEND'
  t.equal(classify(html).display, 'block')
  t.end()
})

test('classify: block table splits paragraphs', (t) => {
  const html = '<p>WTFSTART</p>\n<table class="infobox"><tbody><tr><th>Bob</th></tr></tbody></table>\n<p>WTFEND</p>'
  t.equal(classify(html).display, 'block')
  t.end()
})

test('classify: hidden div is none', (t) => {
  const html = '<p>WTFSTART </p><div class="shortdescription" style="display:none">a thing</div><p> WTFEND</p>'
  t.equal(classify(html).display, 'none')
  t.end()
})

test('classify: empty output is none', (t) => {
  const html = '<p>WTFSTART <!-- cat --><style>.x{}</style> WTFEND</p>'
  t.equal(classify(html).display, 'none')
  t.end()
})

test('classify: a lone image is inline', (t) => {
  const html = '<p>WTFSTART <span class="flagicon"><img src="x.png"/></span> WTFEND</p>'
  t.equal(classify(html).display, 'inline')
  t.end()
})

test('classify: missing markers', (t) => {
  t.equal(classify('<p>oops</p>').display, 'unknown')
  t.end()
})

test('verdict: majority and mixed', (t) => {
  t.equal(verdict([{ display: 'block' }, { display: 'block' }]), 'block')
  t.equal(verdict([{ display: 'block' }, { display: 'unknown' }]), 'block')
  t.equal(verdict([{ display: 'block' }, { display: 'none' }]), 'block')
  t.equal(verdict([{ display: 'none' }, { display: 'none' }]), 'none')
  t.equal(verdict([{ display: 'block' }, { display: 'inline' }]), 'mixed')
  t.equal(verdict([{ display: 'unknown' }]), 'unknown')
  t.end()
})
