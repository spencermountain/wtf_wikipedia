import Block from '../Block/Block.ts'
import stripWiki from './stripWiki.ts'
import type { TemplateData, ReferenceData } from '../../types/index.ts'

// an infobox: each field is a block (or a list of them), sized like any other block - text, then links and formatting at lg.
// the template-level links are left out, since every field carries its own
const infoboxJson = (data: TemplateData, size: string) => {
  const toJson = (b: any) => new Block(b).json(size)
  const fields: Record<string, any> = {}
  Object.entries(data.data || {}).forEach(([k, v]) => {
    fields[k] = Array.isArray(v) ? v.map(toJson) : toJson(v)
  })
  const json: any = { template: data.template, kind: data.kind, display: data.display, text: data.text, data: fields }
  if (size === 'xl') {
    json.wiki = data.wiki
  }
  return json
}

// the json() shared by templates and references: a copy of the data, with every nested `wiki` stripped below xl
const templateJson = (data: TemplateData | ReferenceData, size: string) => {
  if (data.kind === 'infobox') {
    return infoboxJson(data, size)
  }
  const json: any = structuredClone(data)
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
