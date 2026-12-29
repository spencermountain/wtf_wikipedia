import type { BlockData } from '../../types/index.ts'
import { atLeast } from './jsonSize.ts'

// the json() of a block's data - links and formatting arrive at lg, and shed their wikitext.
// a parsed number is data, and stays at every size. images are left as-is, for Block to render
const blockJson = function (data: BlockData, size = 'lg'): any {
  const json = structuredClone(data)
  if (size === 'xl') {
    return json
  }
  if (!atLeast(size, 'lg')) {
    return json.number === undefined ? { text: json.text } : { text: json.text, number: json.number }
  }
  delete json.wiki
  json.links?.forEach((link) => {
    delete link.wiki
  })
  json.bolds?.forEach((span) => {
    delete span.wiki
  })
  json.italics?.forEach((span) => {
    delete span.wiki
  })
  return json
}

export default blockJson
