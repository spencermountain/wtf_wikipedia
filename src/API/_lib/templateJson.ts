import { dataJson } from './templateData.ts'
import type { TemplateData, ReferenceData } from '../../types/index.ts'

// the json() shared by templates, infoboxes and references: template, kind, format (a reference's), display, text and data,
// with every data block sized like any other block, and the wikitext at xl.
// there are no template-level links: each field carries its own
const templateJson = (data: TemplateData | ReferenceData, size: string) => {
  const json: any = { template: data.template, kind: data.kind }
  if ('format' in data && data.format) {
    json.format = data.format
  }
  json.display = data.display
  if ('name' in data && data.name !== undefined) {
    json.name = data.name
  }
  if ('group' in data && data.group !== undefined) {
    json.group = data.group
  }
  json.text = data.text
  json.data = data.data === null || data.data === undefined ? data.data : dataJson(data.data, size)
  if (size === 'xl') {
    json.wiki = data.wiki
  }
  return json
}
export default templateJson
