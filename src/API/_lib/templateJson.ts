import stripWiki from './stripWiki.ts'
import type { TemplateData, ReferenceData } from '../../types/index.ts'

// the json() shared by templates and references: a copy of the data, with `text` only when
// the template renders some, and every nested `wiki` stripped below xl
const templateJson = (data: TemplateData | ReferenceData, size: string) => {
  const json: any = structuredClone(data)
  if (json.text === '') {
    delete json.text
  }
  if (size === 'xl') {
    return json
  }
  delete json.wiki
  json.links?.forEach((link) => {
    delete link.wiki
  })
  stripWiki(json.data)
  return json
}
export default templateJson
