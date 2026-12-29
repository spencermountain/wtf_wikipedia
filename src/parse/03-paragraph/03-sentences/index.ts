import defaults from '../../../_lib/defaults.ts'
import fromText from '../../block/index.ts'
import { splitSentences } from './parse.ts'

import type { DocInfo, ParagraphData } from '../../../types/index.ts'

//used for consistency with other class-definitions
const findSentences = function (paragraph: ParagraphData, opts: DocInfo = defaults) {
  //array of texts, and where each starts in the remaining text
  let { sentences, starts } = splitSentences(paragraph.remaining)
  //sentence objects
  let blocks = sentences.map((text) => fromText(text, opts))
  //remove :indented first line, as it is often a disambiguation
  if (blocks[0] && blocks[0].text && blocks[0].text[0] === ':') {
    blocks = blocks.slice(1)
    starts = starts.slice(1)
  }
  paragraph.sentences = blocks
  paragraph.starts = starts
  return paragraph
}
export default findSentences
