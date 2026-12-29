import { citationKeys, pointerKeys } from './_key.ts'
import type { PageData, ReferenceData } from '../../types/index.ts'

// a pointer finds its full citation by the anchor both build from surnames and year. the link is an object
// reference on the pointer's data, for Reference.source() - the first citation to answer to an anchor wins
const linkSources = (data: PageData) => {
  const refs = data.sections.flatMap((section) => section.references || [])
  const index = new Map<string, ReferenceData>()
  refs
    .filter((ref) => ref.format === 'template')
    .forEach((ref) => {
      citationKeys(ref.data).forEach((key) => {
        if (!index.has(key)) {
          index.set(key, ref)
        }
      })
    })
  refs
    .filter((ref) => ref.format === 'pointer')
    .forEach((ref) => {
      const found = pointerKeys(ref.data)
        .map((key) => index.get(key))
        .find((source) => source)
      if (found) {
        ref.source = found
      }
    })
  return data
}

export default linkSources
