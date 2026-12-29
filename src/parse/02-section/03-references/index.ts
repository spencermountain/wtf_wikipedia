import defaults from '../../../_lib/defaults.ts'
import extractReferences from './extract.ts'
import type { DocInfo, SectionData } from '../../../types/index.ts'

// Section parsing keeps its existing definition-only reference collection.
const parseRefs = (section: SectionData, opts: DocInfo = defaults) => {
  let { wiki, citations } = extractReferences(section.remaining, opts)
  // a named reference defined twice is still one reference
  const seen = new Set()
  const definitions = citations.filter((citation) => {
    if (citation.reuse) {
      return false
    }
    if (citation.name) {
      if (seen.has(citation.key)) {
        return false
      }
      seen.add(citation.key)
    }
    return true
  })
  // Historically plain references precede attributed references.
  definitions.sort((a, b) => Number(b.plain) - Number(a.plain))
  // references found in the heading come first
  section.references = [...section.references, ...definitions.flatMap((citation) => citation.references)]

  // Reference-list wrappers contain definitions, which have now been extracted.
  // (attributes stop at the next '<', so that repeated unclosed tags don't each scan to the end of the page)
  wiki = wiki.replace(/<\/?references\b[^<>]*>/gi, '')

  // we're done with xml now - remove remaining wrappers
  wiki = wiki.replace(/ ?<[ /]?[a-z0-9]{1,8}[a-z0-9=" ]{2,20}[ /]?> ?/g, (found: string) => {
    section.templates.push({ template: 'html', kind: 'html', display: 'inline', text: ' ', data: null, wiki: found })
    return ' '
  })

  section.remaining = wiki
  return section
}

export default parseRefs
