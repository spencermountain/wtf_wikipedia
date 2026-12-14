import md5 from './_md5.js'

const upload = 'https://upload.wikimedia.org'
// the only thumbnail widths the wikimedia servers render - a request is rounded up to the next one
const buckets = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920]
const langProjects = /^([a-z-]+)\.(wikipedia|wiktionary|wikibooks|wikinews|wikiquote|wikisource|wikiversity|wikivoyage)\.org$/

// 'File:Foo bar.jpg' → 'Foo_bar.jpg' - the form used in urls and md5 paths
export const fileName = function (file = '') {
  let title = file.replace(/^(image|file?):/i, '').trim()
  title = title.charAt(0).toUpperCase() + title.substring(1)
  return title.replace(/ /g, '_')
}

export const isDirect = (url) => url.startsWith(upload + '/')

// browsers drop the user-agent header themselves; node needs one, or wikimedia returns 403
export const makeHeaders = function (options = {}, method = 'GET') {
  const agent =
    options.userAgent || options['User-Agent'] || options['Api-User-Agent'] || 'User of the wtf_wikipedia library'
  return { method, headers: { 'User-Agent': agent, 'Api-User-Agent': agent }, redirect: 'follow' }
}

// which wiki an image belongs to, read from its url
export const siteOf = function (image) {
  const url = new URL(image.url())
  if (isDirect(url.href)) {
    // direct urls look like /wikipedia/en/3/36/Foo.svg, or /wikipedia/commons/a/a9/Foo.jpg
    const [, project, repo] = url.pathname.split('/')
    if (repo === 'commons') {
      return { domain: 'commons.wikimedia.org' }
    }
    return { lang: repo, project, domain: `${repo}.${project}.org` }
  }
  const m = url.host.match(langProjects)
  if (m) {
    return { lang: m[1], project: m[2], domain: url.host }
  }
  return { domain: url.host }
}

// candidate direct urls for the original file - commons first, then the wiki's own file repo
export const directUrls = function (image) {
  const url = image.url()
  if (isDirect(url)) {
    return [url]
  }
  const name = fileName(image.file())
  const hash = md5(name)
  const path = `${hash.charAt(0)}/${hash.substring(0, 2)}/${encodeURIComponent(name)}`
  const urls = [`${upload}/wikipedia/commons/${path}`]
  const site = siteOf(image)
  if (site.lang && site.project) {
    urls.push(`${upload}/${site.project}/${site.lang}/${path}`)
  }
  return urls
}

// a direct original url to its thumbnail form, at the next server bucket
export const toThumb = function (src, size) {
  const width = buckets.find((b) => b >= size)
  const m = src.match(/^(https:\/\/upload\.wikimedia\.org\/[^/]+\/[^/]+)\/(.+\/([^/]+))$/)
  if (!width || !m) {
    return src // wider than any thumbnail, or not a known path - use the original
  }
  const suffix = /\.svg$/i.test(m[3]) ? '.png' : '' // svgs are rendered to png
  return `${m[1]}/thumb/${m[2]}/${width}px-${m[3]}${suffix}`
}
