import attach from '../../../_lib/attach.ts'
import { isBlock } from './_lib.ts'
import type { ParagraphData, TemplateData } from '../../../../types/index.ts'

type Cut = { at: number; length: number; caption?: unknown }

// the inline images were cut from the paragraph's text, in order, before it was split into sentences.
// replay the cuts, so that an offset in the paragraph can be carried into the text the sentences were cut from
const imageCuts = (paragraph: ParagraphData): Cut[] => {
  let text = paragraph.wiki
  const cuts: Cut[] = []
  ;(paragraph.images || []).forEach((image) => {
    const at = text.indexOf(image.wiki)
    if (at === -1) {
      return
    }
    cuts.push({ at, length: image.wiki.length, caption: image.caption })
    text = text.slice(0, at) + text.slice(at + image.wiki.length)
  })
  return cuts
}

// the sentence an offset sits in: the last one starting at or before it. a reference after the
// period belongs to the sentence it follows
const sentenceAt = (starts: number[], offset: number) => {
  let found = -1
  starts.forEach((start, i) => {
    if (start <= offset) {
      found = i
    }
  })
  return found
}

// place records into a paragraph's sentences, or into the caption of an inline image
const placeInParagraph = (paragraph: ParagraphData, records: TemplateData[], base: number) => {
  const cuts = imageCuts(paragraph)
  // the sentence splitter says where each sentence starts, in the text with the images cut out
  const starts = paragraph.starts || []
  records.forEach((record) => {
    let offset = record.span.start - base
    // carry the offset past each cut image - or into its caption
    for (const cut of cuts) {
      if (offset >= cut.at + cut.length) {
        offset -= cut.length
      } else if (offset >= cut.at) {
        if (isBlock(cut.caption)) {
          attach(cut.caption, record)
        }
        return
      }
    }
    const i = sentenceAt(starts, offset)
    if (i !== -1) {
      attach(paragraph.sentences[i], record)
    }
  })
}

export default placeInParagraph
