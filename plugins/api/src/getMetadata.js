import makeHeaders from './_headers.js'
import { defaults, toUrlParams, apiBase } from './_fns.js'
import { fileName, siteOf } from './_imageUrl.js'

const params = {
  action: 'query',
  prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata',
  format: 'json',
  formatversion: '2',
  origin: '*',
}
// the api's limit on titles per request
const batchSize = 50

const makeUrl = function (names, options) {
  let url = apiBase(options)
  const extra = options.width ? { iiurlwidth: options.width } : {}
  url += toUrlParams({ ...params, ...extra })
  url += '&titles=' + names.map((n) => encodeURIComponent('File:' + n)).join('%7C')
  return url
}

// the useful parts of one imageinfo result
const parsePage = function (page) {
  const info = page.imageinfo?.[0]
  if (!info) {
    return null
  }
  const meta = info.extmetadata || {}
  return {
    file: page.title,
    url: info.url,
    thumbnail: info.thumburl || null,
    descriptionUrl: info.descriptionurl,
    width: info.width,
    height: info.height,
    size: info.size,
    mime: info.mime,
    license: meta.LicenseShortName?.value || '',
    artist: meta.Artist?.value || '',
    credit: meta.Credit?.value || '',
    attributionRequired: meta.AttributionRequired?.value || '',
  }
}

// imageinfo for a list of images - 50 per request, results in input order, null when missing.
// asks the images' own wiki, which also resolves files hosted on commons
const getMetadata = async function (images, options, http) {
  if (images.length === 0) {
    return []
  }
  options = { ...defaults, ...siteOf(images[0]), ...options }
  const headers = makeHeaders(options)
  const names = images.map((img) => fileName(img.file()))
  const found = new Map()
  for (let i = 0; i < names.length; i += batchSize) {
    const chunk = names.slice(i, i + batchSize)
    const res = await http(makeUrl(chunk, options), headers, options.silent)
    const query = res?.query || {}
    // the api may normalize a title we sent - key results by the name we asked for
    const asked = new Map((query.normalized || []).map((n) => [fileName(n.to), fileName(n.from)]))
    Object.values(query.pages || {}).forEach((page) => {
      const meta = parsePage(page)
      if (meta) {
        const name = fileName(page.title)
        found.set(asked.get(name) || name, meta)
      }
    })
  }
  return names.map((n) => found.get(n) || null)
}
export default getMetadata
