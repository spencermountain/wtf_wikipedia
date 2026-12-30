import defaults from '../../../_lib/defaults.ts'
import nested_find from './nested_find.ts'
import removeInOrder from './_remove.ts'
import parseImgString from './parse.ts'
import { defaultWorld } from '../../../world/index.ts'
import type { DocInfo, ParagraphData } from '../../../types/index.ts'

// Real paragraphs have far fewer; past this the rest stays as text
const maxImages = 2000

const findImages = function (paragraph: ParagraphData, opts: DocInfo = defaults) {
  const isFile = defaultWorld._cached.fileReg
  const wiki = paragraph.remaining
  //parse+remove scary '[[ [[]] ]]' stuff
  const matches = nested_find(wiki).slice(0, maxImages)
  // the markup of each image that parsed, in order, cut from the text in one pass
  const found: string[] = []
  matches.forEach(function (s) {
    if (isFile.test(s) === true) {
      paragraph.images ||= []
      const img = parseImgString(s, opts)
      if (img) {
        paragraph.images.push(img)
        found.push(s)
      }
    }
  })
  if (found.length > 0) {
    paragraph.remaining = removeInOrder(wiki, found)
  }
  return paragraph
}

export default findImages
