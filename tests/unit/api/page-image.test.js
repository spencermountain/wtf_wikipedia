import test from 'tape'
import wtf from '../../lib/index.js'
import mockFetch from '../../lib/mockFetch.js'

const direct = 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg'
const page = {
  pageid: 1,
  title: 'Example',
  ns: 0,
  revisions: [{ '*': 'hello' }],
  pageprops: { page_image_free: 'Example.jpg' },
  original: { source: direct + '?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original', width: 1200, height: 800 },
}

test('fetch requests the pageimages module', async (t) => {
  await mockFetch({ query: { pages: { 1: page } } }, async (requests) => {
    await wtf.fetch('Example')
    const url = requests[0].url
    t.ok(url.includes('prop=revisions%7Cpageprops%7Cdescription%7Cpageimages'), 'pageimages prop')
    t.ok(url.includes('piprop=original'), 'asks for the original image url')
    t.ok(url.includes('pilimit=max'), 'one image per page in a batch')
  })
  t.end()
})

test('pageImage is the direct url from the api, without tracking params', async (t) => {
  await mockFetch({ query: { pages: { 1: page } } }, async () => {
    const doc = await wtf.fetch('Example')
    t.equal(doc.pageImage, direct, 'direct url')
    t.equal(doc.images()[0].file(), 'File:Example.jpg', 'the image object still knows the file name')
    t.equal(doc.images()[0].url(), direct, 'and uses the direct url')
    t.equal(doc.images()[0].thumbnail(300), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Example.jpg/330px-Example.jpg', 'direct thumbnail')
  })
  t.end()
})

test('pageImage falls back to the pageprops file name, as a redirect url', async (t) => {
  const { original: _o, ...noOriginal } = page
  await mockFetch({ query: { pages: { 1: noOriginal } } }, async () => {
    const doc = await wtf.fetch('Example')
    t.equal(doc.pageImage, 'https://en.wikipedia.org/wiki/Special:Redirect/file/Example.jpg', 'redirect url from the file name')
    t.equal(doc.images()[0].file(), 'File:Example.jpg', 'image from the file name')
  })
  const { pageprops: _p, ...noImage } = noOriginal
  await mockFetch({ query: { pages: { 1: noImage } } }, async () => {
    t.equal((await wtf.fetch('Example')).pageImage, null, 'null when there is no page image')
  })
  t.end()
})

test('pageImage setter accepts a file name or a url', (t) => {
  const doc = wtf('hello')
  t.equal(doc.pageImage, null, 'null by default')
  doc.pageImage = 'Foo bar.jpg'
  t.equal(doc.pageImage, 'https://en.wikipedia.org/wiki/Special:Redirect/file/Foo_bar.jpg', 'file name becomes a url')
  t.equal(doc.images()[0].file(), 'File:Foo_bar.jpg', 'and an image')
  doc.pageImage = 'https://upload.wikimedia.org/wikipedia/en/3/36/Foo.svg'
  t.equal(doc.pageImage, 'https://upload.wikimedia.org/wikipedia/en/3/36/Foo.svg', 'url kept as-is')
  t.equal(doc.images()[0].file(), 'File:Foo.svg', 'file name recovered from the url')
  t.end()
})
