import Links from '../link/Links.ts'
import { partJson } from '../../_lib/jsonSize.ts'
import Link from '../link/Link.ts'
import blockJson from '../../_lib/blockJson.ts'
import type { ImageData, DocInfo } from '../../../types/index.ts'
import { isUrl, fileOf } from '../../_lib/pageImage.ts'
const server = 'wikipedia.org'
// bare project domains that live under a language subdomain, like en.wikipedia.org
const langProjects = new Set([
  'wikipedia.org',
  'wiktionary.org',
  'wikibooks.org',
  'wikinews.org',
  'wikiquote.org',
  'wikisource.org',
  'wikiversity.org',
  'wikivoyage.org',
])

const encodeTitle = function (file: string) {
  let title = file.replace(/^(image|file?):/i, '')
  //titlecase it
  title = title.charAt(0).toUpperCase() + title.substring(1)
  //spaces to underscores
  title = title.trim().replace(/ /g, '_')
  return title
}

//the wikimedia image url is a little silly:
const makeSrc = function (file: string) {
  let title = encodeTitle(file)
  title = encodeURIComponent(title)
  return title
}

// the only thumbnail widths the wikimedia servers render - a request is rounded up to the next one
const buckets = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920]
const toBucket = (size: number) => buckets.find((b) => b >= size) || null

// a direct url like upload.wikimedia.org/wikipedia/commons/a/a9/Foo.jpg, to its thumbnail form
const toThumb = function (src: string, size: number) {
  const width = toBucket(size)
  const m = src.match(/^(https:\/\/upload\.wikimedia\.org\/[^/]+\/[^/]+)\/(.+\/([^/]+))$/)
  if (!width || !m) {
    return src // wider than any thumbnail, or not a known path - use the original
  }
  const suffix = /\.svg$/i.test(m[3]) ? '.png' : '' // svgs are rendered to png
  return `${m[1]}/thumb/${m[2]}/${width}px-${m[3]}${suffix}`
}

//the class for our image generation functions
class Image {
  #data: ImageData
  #lang: string
  #src: string | null = null

  constructor(data: ImageData, info: DocInfo = {}) {
    this.#data = data
    this.#lang = info.lang || 'en'
    if (info.domain && info.domain !== data.domain) {
      this.#data = { ...data, domain: info.domain }
    }
    // a fetched page-image is a direct url for one file - use it when this is that file
    const page = info.pageImage
    if (page && isUrl(page) && encodeTitle(fileOf(page)) === encodeTitle(data.file || '')) {
      this.#src = page
    }
  }

  get kind() {
    return 'image' as const
  }

  file() {
    return this.#data.file || ''
  }

  alt() {
    let str = this.#data.alt || this.#data.file || ''
    str = str.replace(/^(file|image):/i, '')
    str = str.replace(/\.(jpg|jpeg|png|gif|svg)/i, '')
    return str.replace(/_/g, ' ')
  }

  caption() {
    if (this.#data.caption) {
      return this.#data.caption.text
    }
    return ''
  }

  links() {
    const arr = this.#data.caption?.links || []
    return Links.from(arr.map((l) => new Link(l)))
  }

  // a direct upload.wikimedia.org url when the api gave us one, otherwise Special:Redirect/file,
  // which resolves both commons and wiki-local files, and picks the nearest thumbnail bucket for
  // ?width=. the image response allows any origin, though the redirect hop does not - so the
  // redirect form works in <img>, but not in a browser's fetch().
  url() {
    if (this.#src) {
      return this.#src
    }
    let fileName = makeSrc(this.file())
    let domain = this.#data.domain || server
    if (langProjects.has(domain)) {
      domain = `${this.#lang}.${domain}`
    }
    let path = `wiki/Special:Redirect/file`
    return `https://${domain}/${path}/${fileName}`
  }

  src() {
    return this.url()
  }

  // both forms land on the same server-side thumbnail bucket
  thumbnail(size: number = 300) {
    if (this.#src) {
      return toThumb(this.#src, size)
    }
    return this.url() + '?width=' + size
  }

  format() {
    let arr = this.file().split('.')
    if (arr.at(-1)) {
      return arr.at(-1).toLowerCase()
    }
    return null
  }

  // { text, file, url, alt? } from md. the caption is the text - its links and formatting sit beside the file at lg
  json(size = 'lg') {
    const data = () => {
      const json: any = structuredClone(this.#data)
      json.url = this.url()
      delete json.domain // already encoded in url
      delete json.wiki // wiki is added at xl
      delete json.caption
      if (this.#data.caption) {
        const caption = blockJson(this.#data.caption, size)
        delete caption.text
        delete caption.wiki
        // an image within the caption renders like any other
        if (caption.images && size !== 'xl') {
          caption.images = caption.images.map((img) => new Image(img, { lang: this.#lang }).json(size))
        }
        Object.assign(json, caption)
      }
      return json
    }
    return partJson(this.text(), size, data, this.wikitext())
  }

  // an image reads as its caption
  text() {
    return this.caption()
  }

  wikitext() {
    return this.#data.wiki || ''
  }
}

export default Image
