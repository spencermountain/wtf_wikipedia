/* eslint-disable no-console */
import { directUrls, toThumb } from './_imageUrl.js'

// browsers drop the user-agent header themselves; node needs one, or wikimedia returns 403
const makeHeaders = function (options) {
  const agent =
    options.userAgent || options['User-Agent'] || options['Api-User-Agent'] || 'User of the wtf_wikipedia library'
  return { method: 'GET', headers: { 'User-Agent': agent, 'Api-User-Agent': agent }, redirect: 'follow' }
}

// download an image as a Blob - trying commons, then the wiki's own file repo.
// direct upload.wikimedia.org urls allow any origin, so this works in browsers too.
const getFile = async function (image, options = {}) {
  const width = options.width
  const urls = directUrls(image).map((url) => (width ? toThumb(url, width) : url))
  // last resort: the redirect url. fine from node, but blocked by cors in a browser's fetch()
  const fallback = width ? image.thumbnail(width) : image.url()
  if (!urls.includes(fallback)) {
    urls.push(fallback)
  }
  const headers = makeHeaders(options)
  for (const url of urls) {
    try {
      const res = await fetch(url, headers)
      if (res.ok) {
        return await res.blob()
      }
      if (res.status !== 404 && !options.silent) {
        console.warn(`wtf-plugin-api: http-${res.status} error fetching ${url}`)
      }
    } catch (e) {
      if (!options.silent) {
        console.warn(`wtf-plugin-api: image request failed - ${e.message}`)
      }
      return null
    }
  }
  return null
}
export default getFile
