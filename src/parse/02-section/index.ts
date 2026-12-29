import defaults from '../../_lib/defaults.ts'
import templateSpans from './01-template-spans/index.ts'
import htmlSyntax from './02-html-syntax/index.ts'
import parseTemplates from './04-templates/index.ts'
import parseParts from './06-parts/index.ts'

import type { DocInfo, SectionData } from '../../types/index.ts'

const parseSection = (section: SectionData, opts: DocInfo = defaults) => {
  //parse-out <template></template>' and {{start}}...{{end}} templates
  section = templateSpans(section, opts)
  //parse HTML in wikiscript
  section = htmlSyntax(section, opts)
  //parse-out all {{templates}} and <ref></ref> tags, in one pass
  section = parseTemplates(section, opts)
  //chop what's left into ordered tables and paragraphs, and parse each, then find the block each template sits in
  section = parseParts(section, opts)

  return section
}

export default parseSection
