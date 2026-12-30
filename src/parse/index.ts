import { withDefaults } from '../_lib/defaults.ts'
import parsePage from './01-page/index.ts'
import parseSection from './02-section/index.ts'
import linkSources from './03-sources/index.ts'

import type { DocInfo, PageData } from '../types/index.ts'

const parse = function (input: string, opts: DocInfo = {}) {
  opts = withDefaults(opts)
  // a lone surrogate isn't text, and makes encodeURI throw later on
  input = input.replace(/[\uD800-\uDFFF]/gu, '\uFFFD')
  // pull-apart page into safe, main parts
  let data: PageData = parsePage(input, opts)
  // interpret
  data.sections = data.sections.map((section) => parseSection(section, opts))
  // pointers like {{sfn}} find their full citation across the page
  linkSources(data)

  // Discard parser scratch text before handing data to the API.
  delete data.remaining
  data.sections.forEach((section) => {
    delete section.remaining
    delete section.sequence
    delete section.placements
    section.parts.forEach((part) => {
      if (part.kind === 'paragraph') {
        delete part.data.remaining
        delete part.data.starts
      }
    })
  })
  return data
}

export default parse
