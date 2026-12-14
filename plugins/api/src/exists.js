import { directUrls, makeHeaders } from './_imageUrl.js'

// does the file resolve? HEAD requests to the direct upload urls, which allow any origin -
// so this works from a browser too. the redirect url is a last resort, for other wikis.
// true when found, false when every candidate is a 404, null when a request failed
const exists = async function (image, options = {}) {
  const urls = directUrls(image)
  if (!urls.includes(image.url())) {
    urls.push(image.url())
  }
  const headers = makeHeaders(options, 'HEAD')
  for (const url of urls) {
    try {
      const res = await fetch(url, headers)
      if (res.ok) {
        return true
      }
      if (res.status !== 404) {
        return null // a 403 or 429 doesn't answer the question
      }
    } catch {
      return null
    }
  }
  return false
}
export default exists
