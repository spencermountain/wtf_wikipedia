import nested_find from '../03-paragraph/02-images/nested_find.ts'
import parseImgString from '../03-paragraph/02-images/parse.ts'
import { getDefaultWorld } from '../../world/_default.ts'
import type { DocInfo, BlockData } from '../../types/index.ts'

// pull [[File:..]] markup out of a list item, table cell or template value, keeping each as an image
const parseImages = function (block: BlockData, opts: DocInfo) {
  if (!block.text.includes('[[')) {
    return
  }
  const isFile = getDefaultWorld()._cached.fileReg
  nested_find(block.text).forEach((str) => {
    if (isFile.test(str) === false) {
      return
    }
    const img = parseImgString(str, opts)
    if (img) {
      block.images ||= []
      block.images.push(img)
      block.text = block.text.replace(str, '')
    }
  })
}

export default parseImages
