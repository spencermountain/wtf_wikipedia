import defaults from '../../_lib/defaults.ts'
import parseImage from './02-images/index.ts'
import parseSentences from './03-sentences/index.ts'
import type { DocInfo, ParagraphData } from '../../types/index.ts'

// parse one run of prose - lists, tables and standalone images are already their own parts
const parseParagraph = function (str: string, opts: DocInfo = defaults) {
  let paragraph: ParagraphData = {
    wiki: str,
    remaining: str,
    sentences: [],
    images: [],
  }
  //parse inline images
  paragraph = parseImage(paragraph, opts)
  //parse the sentences
  paragraph = parseSentences(paragraph, opts)
  return paragraph
}
export default parseParagraph
