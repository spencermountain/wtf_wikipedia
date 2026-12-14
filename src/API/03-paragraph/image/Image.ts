import Links from '../link/Links.ts'
import Link from '../link/Link.ts'
import Block from '../../Block/Block.ts'
import type { ImageData, DocInfo } from '../../../types/index.ts'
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

//the class for our image generation functions
class Image {
  #data: ImageData
  #lang: string

  constructor(data: ImageData, info: DocInfo = {}) {
    this.#data = data
    this.#lang = info.lang || 'en'
    if (info.domain && info.domain !== data.domain) {
      this.#data = { ...data, domain: info.domain }
    }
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

  // Special:Redirect/file resolves both commons and wiki-local files, and picks the
  // nearest thumbnail bucket for ?width=. the image response allows any origin,
  // though the redirect hop does not - so this works in <img>, but not in fetch().
  url() {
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

  thumbnail(size: number = 300) {
    return this.url() + '?width=' + size
  }

  format() {
    let arr = this.file().split('.')
    if (arr.at(-1)) {
      return arr.at(-1).toLowerCase()
    }
    return null
  }

  json(format = 'lg') {
    const json = structuredClone(this.#data)
    if (format === 'xl') {
      return json
    }
    delete json.wiki
    if (json.caption) {
      json.caption = new Block(this.#data.caption).json(format)
    }
    return json
  }

  text() {
    return ''
  }

  wikitext() {
    return this.#data.wiki || ''
  }
}

export default Image
