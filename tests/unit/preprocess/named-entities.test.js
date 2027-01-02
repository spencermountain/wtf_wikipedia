import test from 'tape'
import wtf from '../../lib/index.js'

test('named entities', (t) => {
  const arr = [
    ['caf&eacute; &Eacute;mile Stra&szlig;e &Scaron;koda', 'café Émile Straße Škoda'],
    ['a &rarr; b &harr; c &rArr; d', 'a → b ↔ c ⇒ d'],
    ['&frac12; cup, 5 m&sup2;, &plusmn;3, 10 &micro;m', '½ cup, 5 m², ±3, 10 µm'],
    ['&alpha;-helix and &Omega;', 'α-helix and Ω'],
    ['x &ne; y &le; &infin;', 'x ≠ y ≤ ∞'],
    ['&lsquo;a&rsquo; &ldquo;b&rdquo; &bull; c &middot; d', '‘a’ “b” • c · d'],
    ['40&deg; 26&prime; 46&Prime;', '40° 26′ 46″'],
    ['na&iuml;ve &yuml; &diams;', 'naïve ÿ ♦'],
    ['&euro;5 or &pound;4 &dagger;', '€5 or £4 †'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.equal(wtf('see [[Caf&eacute;|the caf&eacute;]]').links()[0].text(), 'the café', 'link text')
  t.end()
})

test('entities are decoded once', (t) => {
  const arr = [
    ['write &amp;lt; for &lt;', 'write &lt; for <'],
    ['&amp;amp; and &amp;quot;', '&amp; and &quot;'],
    ['&amp;#39; and &#39;', "&#39; and '"],
    ['AT&amp;T', 'AT&T'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('the comma after an entity', (t) => {
  const arr = [
    ['a caf&eacute;, a bar', 'a café, a bar'],
    ['at 5&deg;, or 6&#176;, or 7&#xb0;, it rains', 'at 5°, or 6°, or 7°, it rains'],
    ['one {{anchor|x}}; , two', 'one; two'],
  ]
  arr.forEach(([str, want]) => t.equal(wtf(str).text(), want, str))
  t.end()
})

test('not an entity', (t) => {
  const arr = ['a &foo; b', 'a &constructor; b', 'R&B; and so on', 'a &copy b', 'q=1&lt=2']
  arr.forEach((str) => t.equal(wtf(str).text(), str, str))
  t.end()
})
