import { readPage } from '../../../../tests/_examples/index.js'
import test from 'tape'
import wtf from '../_lib.js'

test('image method smoketests', function (t) {
  const doc = wtf('[[File:Foo bar.jpg|thumb|some caption]]')
  t.equal(typeof doc.mainImage, 'function', 'has mainImage method')
  const img = doc.images()[0]
  t.equal(typeof img.commonsURL, 'function', 'has commonsURL method')
  t.equal(typeof img.exists, 'function', 'has exists method')
  t.equal(typeof img.license, 'function', 'has license method')
  t.end()
})

test('mainImage', function (t) {
  const arr = [
    ['Toronto', 'https://en.wikipedia.org/wiki/Special:Redirect/file/Montage_of_Toronto_7.jpg'],
    ['United-Kingdom', 'https://en.wikipedia.org/wiki/Special:Redirect/file/Flag_of_the_United_Kingdom.svg'],
    ['Allen-R-Morris', 'https://en.wikipedia.org/wiki/Special:Redirect/file/AllenMorrisHeadShot.jpg'],
    ['Arts-Club-Of-Chicago', 'https://en.wikipedia.org/wiki/Special:Redirect/file/20070701_Arts_Club_of_Chicago.JPG'],
    ['Britt-Morgan', 'https://en.wikipedia.org/wiki/Special:Redirect/file/Britt_Morgan.jpg'],
  ]
  arr.forEach((a) => {
    const txt = readPage(a[0])
    const doc = wtf(txt)
    const img = doc.mainImage().src()
    t.equal(img, a[1], a[0])
  })
  t.equal(wtf('just some text').mainImage(), null, 'no image → null')
  t.end()
})

const infoPage = (title, info = {}) => ({
  title,
  imageinfo: [
    {
      url: 'https://upload.wikimedia.org/wikipedia/commons/4/4e/' + title.replace('File:', '').replace(/ /g, '_'),
      width: 10,
      height: 10,
      size: 100,
      mime: 'image/jpeg',
      extmetadata: {
        LicenseShortName: { value: 'CC BY-SA 3.0' },
        Artist: { value: 'Somebody' },
        Credit: { value: 'Own work' },
        AttributionRequired: { value: 'true' },
      },
      ...info,
    },
  ],
})
const missing = { query: { pages: [{ title: 'File:Foo bar.jpg', missing: true }] } }

test('commonsURL', async function (t) {
  const oldFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url) => {
    calls.push(url)
    return { ok: true, json: async () => ({ query: { pages: [infoPage('File:RybnoeDistrict 06-13 Konstantinovo village 05.jpg')] } }) }
  }
  const doc = wtf('[[File:RybnoeDistrict 06-13 Konstantinovo village 05.jpg|thumb|cap]]')
  const url = await doc.images()[0].commonsURL()
  t.equal(
    url,
    'https://upload.wikimedia.org/wikipedia/commons/4/4e/RybnoeDistrict_06-13_Konstantinovo_village_05.jpg',
    'direct url from the imageinfo api'
  )
  t.equal(new URL(calls[0]).searchParams.get('prop'), 'imageinfo', 'asks imageinfo')
  globalThis.fetch = async () => ({ ok: true, json: async () => missing })
  t.equal(await wtf('[[File:Foo bar.jpg|thumb|cap]]').images()[0].commonsURL(), null, 'missing file → null')
  globalThis.fetch = oldFetch
  t.end()
})

test('image license', async function (t) {
  const oldFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, headers) => {
    calls.push({ url, headers })
    return { ok: true, json: async () => ({ query: { pages: [infoPage('File:Foo bar.jpg')] } }) }
  }
  const doc = wtf('[[File:Foo bar.jpg|thumb|cap]]')
  const res = await doc.images()[0].license()
  t.deepEqual(
    res,
    { license: 'CC BY-SA 3.0', artist: 'Somebody', credit: 'Own work', attributionRequired: 'true' },
    'license fields parsed'
  )
  const url = new URL(calls[0].url)
  t.equal(url.host, 'en.wikipedia.org', "queries the page's own wiki, which also resolves commons files")
  t.equal(url.searchParams.get('prop'), 'imageinfo', 'imageinfo prop')
  t.ok(url.searchParams.get('iiprop').includes('extmetadata'), 'extmetadata iiprop')
  t.equal(url.searchParams.get('titles'), 'File:Foo_bar.jpg', 'file title passed')

  globalThis.fetch = async () => ({ ok: true, json: async () => missing })
  t.equal(await doc.images()[0].license(), null, 'missing file → null')
  globalThis.fetch = oldFetch
  t.end()
})

test('image exists', async function (t) {
  const oldFetch = globalThis.fetch
  const calls = []
  const commons = 'https://upload.wikimedia.org/wikipedia/commons/'
  const local = 'https://upload.wikimedia.org/wikipedia/en/'
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, opts })
    return { ok: url.startsWith(local), status: url.startsWith(local) ? 200 : 404 }
  }
  const doc = wtf('[[File:Foo bar.jpg|thumb|cap]]')
  const img = doc.images()[0]
  t.equal(await img.exists(), true, 'true when a candidate answers 200')
  t.equal(calls[0].opts.method, 'HEAD', 'HEAD request')
  t.ok(calls[0].url.startsWith(commons), 'tries the commons path first')
  t.ok(calls[1].url.startsWith(local), 'then the local repo')
  globalThis.fetch = async () => ({ ok: false, status: 404 })
  t.equal(await img.exists(), false, 'false when every candidate is a 404')
  globalThis.fetch = async () => ({ ok: false, status: 429 })
  t.equal(await img.exists(), null, 'null when a request is refused')
  globalThis.fetch = async () => {
    throw new Error('network down')
  }
  t.equal(await img.exists(), null, 'null on network error')
  globalThis.fetch = oldFetch
  t.end()
})
