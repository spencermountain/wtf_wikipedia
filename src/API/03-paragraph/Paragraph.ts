import Blocks from '../Block/Blocks.ts'
import { atLeast } from '../_lib/tiers.ts'
import Images from './image/Images.ts'
import Image from './image/Image.ts'
import Links from './link/Links.ts'
import Block from '../Block/Block.ts'
import { joinSentences } from '../../_lib/helpers.ts'
import type { ParagraphData, DocInfo } from '../../types/index.ts'

class Paragraph {
  #data: ParagraphData
  #info: DocInfo

  constructor(data: ParagraphData, info: DocInfo = {}) {
    this.#data = data
    this.#info = info
  }

  // what kind of section part this is
  get kind() {
    return 'paragraph' as const
  }

  sentences() {
    const arr = this.#data.sentences || []
    return Blocks.from(arr.map((s) => new Block(s)))
  }

  // inline images only - a standalone image is its own section part
  images() {
    const arr = this.#data.images || []
    return Images.from(arr.map((i) => new Image(i, this.#info)))
  }

  links() {
    // Within a paragraph, collect inline images, then sentences.
    let links = []
    this.images().forEach((i) => {
      links.push(i.links())
    })
    this.sentences().forEach((s) => {
      links.push(s.links())
    })
    return Links.from(links.flat())
  }

  text() {
    return joinSentences(this.sentences().map((s) => s.text()))
  }

  json(format = 'lg') {
    // a paragraph has no structure below lg - its text sits on the section part
    if (!atLeast(format, 'lg')) {
      return {}
    }
    const json = structuredClone({
      wiki: this.wikitext(),
      images: this.images().map((image) => image.json(format)),
      sentences: this.sentences().map((sentence) => sentence.json(format)),
    })
    if (format === 'xl') {
      return json
    }
    delete json.wiki
    return json
  }

  wikitext() {
    return this.#data.wiki
  }
}

export default Paragraph
