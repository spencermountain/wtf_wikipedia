/* global Blob */
import test from 'tape'
import wtf from '../_lib.js'
import { directUrls } from '../../src/_imageUrl.js'

// a fake fetch: answers by url, records every request
const mock = (answer) => {
  const calls = []
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, opts })
    const res = answer(url, calls.length)
    if (res instanceof Error) {
      throw res
    }
    return res
  }
  return calls
}
const okBlob = (text, type = 'image/jpeg') => ({ ok: true, status: 200, blob: async () => new Blob([text], { type }) })
const notFound = { ok: false, status: 404 }
const commons = 'https://upload.wikimedia.org/wikipedia/commons'
const local = 'https://upload.wikimedia.org/wikipedia/en'

test('getFile tries commons, then the wiki-local repo', async (t) => {
  const oldFetch = globalThis.fetch
  const doc = wtf('[[File:Foo bar.jpg|thumb|cap]]')
  const img = doc.images()[0]
  const path = directUrls(img)[0].replace(commons, '')
  let calls = mock((url) => (url.startsWith(local) ? okBlob('bytes') : notFound))
  let blob = await img.getFile({ silent: true })
  t.equal(calls[0].url, commons + path, 'commons md5 path first')
  t.equal(calls[1].url, local + path, 'then the local repo')
  t.equal(calls.length, 2, 'stops when found')
  t.equal(await blob.text(), 'bytes', 'returns the blob')
  t.equal(calls[0].opts.headers['User-Agent'], 'User of the wtf_wikipedia library', 'sets a user-agent')

  calls = mock(() => okBlob('first'))
  blob = await img.getFile({ width: 300, userAgent: 'test-agent' })
  t.equal(calls[0].url, `${commons}/thumb/${path.slice(1)}/330px-Foo_bar.jpg`, 'thumbnail at the next bucket')
  t.equal(calls[0].opts.headers['User-Agent'], 'test-agent', 'custom user-agent')

  calls = mock(() => notFound)
  t.equal(await img.getFile({ silent: true }), null, 'null when nowhere has it')
  t.equal(calls[2].url, img.url(), 'last resort is the redirect url')

  mock(() => new Error('network down'))
  t.equal(await img.getFile({ silent: true }), null, 'null on a network error')
  globalThis.fetch = oldFetch
  t.end()
})

test('getFile uses a direct api url without guessing', async (t) => {
  const oldFetch = globalThis.fetch
  const direct = 'https://upload.wikimedia.org/wikipedia/en/3/36/Logo.svg'
  const doc = wtf('[[File:Logo.svg|thumb|logo]]', { pageImage: 'Logo.svg', pageImageUrl: direct })
  const img = doc.images()[0]
  let calls = mock(() => okBlob('svg', 'image/svg+xml'))
  const blob = await img.getFile()
  t.equal(calls.length, 1, 'one request')
  t.equal(calls[0].url, direct, 'the direct url')
  t.equal(blob.type, 'image/svg+xml', 'blob keeps its mime type')
  calls = mock(() => okBlob('png', 'image/png'))
  await img.getFile({ width: 200 })
  t.equal(calls[0].url, 'https://upload.wikimedia.org/wikipedia/en/thumb/3/36/Logo.svg/250px-Logo.svg.png', 'svg thumbnail is a png')
  globalThis.fetch = oldFetch
  t.end()
})

test('getFiles keeps input order under limited concurrency', async (t) => {
  const oldFetch = globalThis.fetch
  const doc = wtf('[[File:A.jpg|thumb|a]] [[File:B.jpg|thumb|b]] [[File:C.jpg|thumb|c]] [[File:D.jpg|thumb|d]] [[File:E.jpg|thumb|e]]')
  let inflight = 0
  let peak = 0
  globalThis.fetch = async (url) => {
    inflight += 1
    peak = Math.max(peak, inflight)
    // later files answer sooner, to shuffle completion order
    await new Promise((r) => setTimeout(r, url.includes('E.jpg') ? 1 : 10))
    inflight -= 1
    return url.includes('C.jpg') ? notFound : okBlob(url)
  }
  const blobs = await doc.images().getFiles({ concurrency: 2, silent: true })
  t.equal(blobs.length, 5, 'one result per image')
  t.ok((await blobs[0].text()).includes('A.jpg'), 'first stays first')
  t.ok((await blobs[4].text()).includes('E.jpg'), 'last stays last')
  t.equal(blobs[2], null, 'missing image is null, in place')
  t.equal(peak, 2, 'never more than two requests in flight')
  globalThis.fetch = oldFetch
  t.end()
})

const infoPage = (title, extra = {}) => ({
  title,
  imageinfo: [
    {
      url: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/' + title.replace('File:', '').replace(/ /g, '_'),
      descriptionurl: 'https://commons.wikimedia.org/wiki/' + title,
      width: 1200,
      height: 800,
      size: 345678,
      mime: 'image/jpeg',
      extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: 'Somebody' } },
      ...extra,
    },
  ],
})

test('getMetadata asks the wiki api in batches, in input order', async (t) => {
  const oldFetch = globalThis.fetch
  const doc = wtf('[[File:Foo bar.jpg|thumb|cap]] [[File:Missing.png|thumb|x]]')
  let calls = mock(() => ({
    ok: true,
    json: async () => ({ query: { pages: [infoPage('File:Foo bar.jpg'), { title: 'File:Missing.png', missing: true }] } }),
  }))
  const arr = await doc.images().getMetadata()
  const params = new URL(calls[0].url).searchParams
  t.equal(new URL(calls[0].url).host, 'en.wikipedia.org', "asks the page's own wiki")
  t.equal(params.get('prop'), 'imageinfo', 'imageinfo prop')
  t.equal(params.get('iiprop'), 'url|size|mime|extmetadata', 'url, size, mime and license fields')
  t.equal(params.get('titles'), 'File:Foo_bar.jpg|File:Missing.png', 'both files in one request')
  t.equal(arr.length, 2, 'one result per image')
  t.equal(arr[0].url, 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Foo_bar.jpg', 'direct url')
  t.equal(arr[0].width, 1200, 'width')
  t.equal(arr[0].mime, 'image/jpeg', 'mime')
  t.equal(arr[0].license, 'CC BY-SA 4.0', 'license')
  t.equal(arr[0].artist, 'Somebody', 'artist')
  t.equal(arr[0].thumbnail, null, 'no thumbnail unless a width is asked for')
  t.equal(arr[1], null, 'missing file is null')

  const single = await doc.images()[0].getMetadata({ width: 300 })
  t.equal(new URL(calls[1].url).searchParams.get('iiurlwidth'), '300', 'width asks for a thumbnail url')
  t.equal(single.file, 'File:Foo bar.jpg', 'single image form')

  // 60 images → two requests of 50 and 10
  const many = wtf(Array.from({ length: 60 }, (_, i) => `[[File:Pic ${i}.jpg|thumb|p]]`).join(' '))
  calls = mock((url) => {
    const titles = new URL(url).searchParams.get('titles').split('|')
    return { ok: true, json: async () => ({ query: { pages: titles.map((f) => infoPage(f.replace(/_/g, ' '))) } }) }
  })
  const metas = await many.images().getMetadata()
  t.equal(calls.length, 2, 'two batches')
  t.equal(new URL(calls[0].url).searchParams.get('titles').split('|').length, 50, 'first batch of 50')
  t.equal(metas.filter(Boolean).length, 60, 'every image answered')
  t.equal(metas[59].file, 'File:Pic 59.jpg', 'order kept across batches')
  t.deepEqual(await wtf('no images').images().getMetadata(), [], 'empty collection')
  globalThis.fetch = oldFetch
  t.end()
})
