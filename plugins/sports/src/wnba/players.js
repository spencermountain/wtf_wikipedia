import { findSection, withChildren, templateData } from '../_lib.js'
import { rosterRow } from '../nba/players.js'

// the roster is one {{sports roster}} holding {{sports roster/entry}} rows
const parseRoster = function (doc) {
  const s = findSection(doc, ['roster', 'current roster'])
  if (!s) {
    return []
  }
  const entries = withChildren(doc, s).flatMap((c) => c.templates('sports roster/entry'))
  return entries
    .map(templateData)
    .filter((p) => p.num !== undefined) //coach + trainer entries have no number
    .map(rosterRow)
}

export { parseRoster }
