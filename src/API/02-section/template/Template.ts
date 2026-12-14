import Links from '../../03-paragraph/link/Links.ts'
import stripWiki from '../../_lib/stripWiki.ts'
import type { TemplateData } from '../../../types/index.ts'
import Link from '../../03-paragraph/link/Link.ts'
import { normalizeKey } from '../../../_lib/helpers.ts'
import { toNumber, toDate } from '../../_lib/values.ts'

class Template {
  #data: TemplateData

  constructor(data: TemplateData) {
    this.#data = data
  }
  get type() {
    return this.#data.kind || this.#data.template.toLowerCase().replace(/_/g, ' ')
  }
  get kind() {
    return this.#data.kind
  }
  text() {
    return this.#data.text
  }
  links() {
    return Links.from((this.#data.links || []).map((link) => new Link(link)))
  }

  // sorta-typed accessors over parsed template params - strings only, null when missing
  getText(key: string | string[]) {
    const data = this.#data.data || {}
    const found = [key].flat().find((k) => typeof data[k] === 'string' || typeof data[normalizeKey(k)] === 'string')
    if (found === undefined) {
      return null
    }
    return data[found] ?? data[normalizeKey(found)]
  }
  getNumber(key: string | string[]) {
    return toNumber(this.getText(key) || '')
  }
  getDate(key: string | string[]) {
    return toDate(this.getText(key) || '')
  }
  // template params are plain strings, so match the param against the template's links
  getPage(key: string | string[]) {
    const text = this.getText(key)
    const link = this.links().find((l) => l.type() === 'internal' && l.text() === text)
    return link ? link.page() : null
  }
  getPageOrText(key: string | string[]) {
    return this.getPage(key) ?? this.getText(key)
  }
  json(format = 'lg') {
    const json = structuredClone(this.#data)
    if (format === 'xl') {
      return json
    }
    delete json.wiki
    json.links?.forEach((link) => {
      delete link.wiki
    })
    stripWiki(json.data)
    return json
  }
  wikitext() {
    return this.#data.wiki
  }
  static empty() {
    return new Template({ template: '', kind: null, wiki: '', text: '', data: {} })
  }
}

export default Template
