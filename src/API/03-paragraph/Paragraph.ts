import Blocks from '../Block/Blocks.ts'
import { atLeast, partJson } from '../_lib/jsonSize.ts'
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

  // { kind, text, data } - like every section part. sentences and inline images arrive at lg
  json(format = 'lg') {
    return partJson('paragraph', this.text(), format, () => {
      if (!atLeast(format, 'lg')) {
        return {}
      }
      const data: Record<string, unknown> = {
        sentences: this.sentences().map((sentence) => sentence.json(format)),
        images: this.images().map((image) => image.json(format)),
      }
      if (format === 'xl') {
        data.wiki = this.wikitext()
      }
      return data
    })
  }

  wikitext() {
    return this.#data.wiki
  }
}

export default Paragraph
