import test from 'tape'
import wtf from '../../lib/index.js'

const direct = 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Foo_bar.jpg'
const str = `{{Infobox person|name=Foo|image=Foo bar.jpg}}\n[[File:Foo bar.jpg|thumb|cap]] [[File:Other.png|thumb|other]]`

test('api page-image url is used for every instance of that file', (t) => {
  const doc = wtf(str, { pageImage: direct })
  const [page, infobox, inline, other] = doc.images()
  t.equal(page.url(), direct, 'page image from metadata')
  t.equal(infobox.url(), direct, 'same file from the infobox')
  t.equal(inline.url(), direct, 'same file inline')
  t.equal(doc.infobox().image().url(), direct, 'direct infobox access')
  t.equal(other.url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Other.png', 'other files keep the redirect url')
  t.equal(page.src(), direct, 'src alias')
  t.end()
})

test('direct thumbnails use the server buckets', (t) => {
  const doc = wtf(str, { pageImage: direct })
  const img = doc.images()[0]
  t.equal(img.thumbnail(), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Foo_bar.jpg/330px-Foo_bar.jpg', 'default 300 rounds to 330')
  t.equal(img.thumbnail(120), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Foo_bar.jpg/120px-Foo_bar.jpg', 'exact bucket')
  t.equal(img.thumbnail(1000), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Foo_bar.jpg/1280px-Foo_bar.jpg', 'rounds up')
  t.equal(img.thumbnail(5000), direct, 'wider than any bucket falls back to the original')
  t.equal(doc.images()[3].thumbnail(300), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Other.png?width=300', 'redirect form unchanged')
  t.end()
})

test('direct thumbnails for svg and wiki-local files', (t) => {
  const local = 'https://upload.wikimedia.org/wikipedia/en/3/36/Logo.svg'
  const doc = wtf(`[[File:Logo.svg|thumb|logo]]`, { pageImage: local })
  t.equal(doc.images()[0].url(), local, 'local repo url')
  t.equal(doc.images()[0].thumbnail(200), 'https://upload.wikimedia.org/wikipedia/en/thumb/3/36/Logo.svg/250px-Logo.svg.png', 'svg thumbs are png')
  t.end()
})

test('page-image url only applies to its own file', (t) => {
  const other = 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Something_else.jpg'
  const doc = wtf(`[[File:Foo bar.jpg|thumb|cap]]`, { pageImage: other })
  t.equal(doc.images()[1].url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Foo_bar.jpg', 'inline file keeps redirect url')
  t.equal(doc.images()[0].url(), other, 'the page image itself is direct')
  t.equal(doc.images()[0].file(), 'File:Something_else.jpg', 'file name recovered from the url')
  const plain = wtf(`[[File:Foo bar.jpg|thumb|cap]]`)
  t.equal(plain.images()[0].url(), 'https://en.wikipedia.org/wiki/Special:Redirect/file/Foo_bar.jpg', 'no metadata, no change')
  t.end()
})
