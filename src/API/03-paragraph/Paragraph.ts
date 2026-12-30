import Blocks from '../Block/Blocks.ts'
import { atLeast, partJson } from '../_lib/jsonSize.ts'
import Images from './image/Images.ts'
import Image from './image/Image.ts'
import Links from './link/Links.ts'
import Block from '../Block/Block.ts'
import nth from '../_lib/nth.ts'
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

  sentences(clue?: number) {
    const arr = this.#data.sentences || []
    return Blocks.from(nth(arr.map((s) => new Block(s)), clue))
  }

  // inline images only - a standalone image is its own section part
  images(clue?: number) {
    const arr = this.#data.images || []
    return Images.from(nth(arr.map((i) => new Image(i, this.#info)), clue))
  }

  links(clue?: number) {
    // Within a paragraph, collect inline images, then sentences.
    let links = []
    this.images().forEach((i) => {
      links.push(i.links())
    })
    this.sentences().forEach((s) => {
      links.push(s.links())
    })
    return Links.from(nth(links.flat(), clue))
  }

  text() {
    return joinSentences(this.sentences().map((s) => s.text()))
  }

  // { text, sentences, images } - sentences and inline images arrive at lg
  json(size = 'lg') {
    const data = () => {
      if (!atLeast(size, 'lg')) {
        return {}
      }
      return {
        sentences: this.sentences().map((sentence) => sentence.json(size)),
        images: this.images().map((image) => image.json(size)),
      }
    }
    return partJson(this.text(), size, data, this.wikitext())
  }

  wikitext() {
    return this.#data.wiki
  }
}

export default Paragraph
