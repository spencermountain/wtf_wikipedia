import { patterns } from '../../schema/_data-fns.js'
import byPattern from '../_byPattern.js'

// the page's short description - from the {{short description}} template, or the api when fetched
const byDescription = function (doc) {
  const desc = (doc.description || '').toLowerCase()
  if (desc) {
    const match = byPattern(desc, patterns.descriptions)
    if (match) {
      return [{ type: match, reason: desc }]
    }
  }
  return []
}
export default byDescription
