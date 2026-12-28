import Links from '../../03-paragraph/link/Links.ts'
import Images from '../../03-paragraph/image/Images.ts'
import Block from '../../Block/Block.ts'
import Blocks from '../../Block/Blocks.ts'
import { infoboxType } from '../../../parse/templates/parse/infobox.ts'
import Image from '../../03-paragraph/image/Image.ts'
import parseImage from '../../../parse/03-paragraph/02-images/parse.ts'
import nested_find from '../../../parse/03-paragraph/02-images/nested_find.ts'
import defaults from '../../../_lib/defaults.ts'
import { defaultWorld } from '../../../world/index.ts'
import dmsCoordinates from './_lib.ts'
import { toNumber, toDate, toPage, toPageOrText } from '../../_lib/values.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'
import type { InfoboxData, DocInfo } from '../../../types/index.ts'

const imgProperties = [
  'image',
  'image2',
  'logo',
  'image_skyline',
  'image_flag',
  'image_coat',
  'image_file',
  '画像',
  // maps are a last-resort - a flag beats a locator-map
  'image_map',
  'image_map2',
]

// one field can hold several files, like '[[File:A.svg]]<br/>[[File:B.svg]]', or a bare filename
const splitFiles = function (wiki: string) {
  const namespace = defaultWorld._cached.fileNamespaceReg
  const files = nested_find(wiki).filter((str) => namespace.test(str.replace(/^\[\[\s*/, '')))
  return files.length > 0 ? files : [wiki]
}

//a formal key-value data table about a topic
class Infobox {
  #data: InfoboxData
  #info: DocInfo

  constructor(data: InfoboxData, info: DocInfo = defaults) {
    this.#data = data
    this.#info = info
  }

  type() {
    return infoboxType(this.#data.template)
  }
  get kind() {
    return this.#data.kind
  }

  links() {
    return Links.from(this.getAll(Object.keys(this.#data.data)).flatMap((block) => block.links()))
  }

  // first key that exists, when given several
  get(input: string | string[]) {
    return this.getAll([input].flat())[0]
  }
  getFirst(choices: string[]) {
    return this.get(choices)
  }
  getAll(choices: string[]) {
    const values = choices.flatMap((key) => {
      if (typeof key !== 'string') {
        return []
      }
      const value = this.#data.data[normalizeKey(key)]
      return value ?? []
    })
    return Blocks.from(values.map((value) => new Block(value)))
  }

  // sorta-typed accessors - plain values instead of a Block, null when missing
  getText(prop: string | string[]) {
    return this.get(prop)?.text() ?? null
  }
  getNumber(prop: string | string[]) {
    return toNumber(this.getText(prop) || '')
  }
  getDate(prop: string | string[]) {
    return toDate(this.getText(prop) || '')
  }
  getPage(prop: string | string[]) {
    return toPage(this.get(prop))
  }
  getPageOrText(prop: string | string[]) {
    return toPageOrText(this.get(prop))
  }

  images() {
    const properties = imgProperties.filter((key) => this.get(key))
    const images = properties
      .flatMap((key) => {
        const files = splitFiles(this.get(key)?.wikitext() || '')
        return files.map((wiki) => [key, wiki])
      })
      .map(([key, wiki]) => {
        const caption = this.get(key === 'image2' ? 'caption2' : 'caption')
        const image = parseImage(wiki, this.#info)
        if (!image) {
          return null
        }
        // An explicit infobox caption takes precedence over embedded markup.
        if (caption) {
          image.caption = caption.json('xl')
        }
        return new Image(image, this.#info)
      })
      .filter(Boolean)
    return Images.from(images)
  }

  image() {
    return this.images()[0]
  }

  text() {
    return ''
  }

  json(size = 'lg') {
    const json: any = structuredClone(this.#data)
    if (size === 'xl') {
      return json
    }
    delete json.wiki
    json.links?.forEach((link) => {
      delete link.wiki
    })
    // each value is a block, or a list of blocks
    const toJson = (b) => new Block(b).json(size)
    const data = {}
    Object.entries(this.#data.data).forEach(([k, v]) => {
      data[k] = Array.isArray(v) ? v.map(toJson) : toJson(v)
    })
    json.data = data
    return json
  }

  wikitext() {
    return this.#data.wiki || ''
  }

  coordinates() {
    // loop through i18n latitude and longitude properties
    const latLngs = defaultWorld.i18n.latLngs
    for (let i = 0; i < latLngs.length; i += 1) {
      let a = latLngs[i]
      const latText = this.get(a[0])?.text().trim()
      const lonText = this.get(a[1])?.text().trim()
      if (!latText || !lonText) {
        continue
      }
      const lat = Number(latText)
      const lon = Number(lonText)
      if (typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)) {
        return { template: 'infobox/lat-long', lat, lon, wiki: this.wikitext() }
      }
    }
    const coordinates = dmsCoordinates(this)
    return coordinates ? { ...coordinates, wiki: this.wikitext() } : null
  }
}

export default Infobox
