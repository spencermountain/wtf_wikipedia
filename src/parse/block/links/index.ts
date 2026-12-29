import type { DocInfo } from '../../../types/index.ts'
import defaults from '../../../_lib/defaults.ts'
import parseLinks from './parse.ts'
import replaceLinks from './_lib.ts'
import type { LinkData, BlockData } from '../../../types/index'

// swap each [[link]] for its text. [[File:..]] markup is already gone, as the block's images
const fromBlock = function (block: BlockData, opts: DocInfo = defaults) {
  let wiki = block.text
  let links: LinkData[] = parseLinks(wiki, opts) || []
  if (links.length > 0) {
    block.links = links
    wiki = replaceLinks(wiki, links, (link) => String(link.text))
    block.text = wiki
  }
}
export default fromBlock
