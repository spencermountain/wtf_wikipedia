import fmtName from '../../parse/templates/parse/toJSON/_fmtName.ts'
import type Template from '../02-section/template/Template.ts'

// does a template match a user's clue? - by its name, its type, or its kind (eg. 'infobox')
const matchesClue = (t: Template, clue: string) => {
  if (t.type === clue || t.kind === clue) {
    return true
  }
  return fmtName(t.json().template) === fmtName(clue)
}

export default matchesClue
