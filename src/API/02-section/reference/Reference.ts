import Links from '../../03-paragraph/link/Links.ts'
import Link from '../../03-paragraph/link/Link.ts'
import templateJson from '../../_lib/templateJson.ts'
import { dataLinks } from '../../_lib/templateData.ts'
import Block from '../../Block/Block.ts'
import type { ReferenceData } from '../../../types/index.ts'

//also called 'citations'
class Reference {
  #data: ReferenceData

  constructor(data: ReferenceData) {
    this.#data = data
  }

  // the template that made it - 'cite web', 'sfn' - or null for a bare <ref>
  get kind() {
    return this.#data.kind
  }
  // what the reference is: 'template', 'pointer' or 'text'
  get format() {
    return this.#data.format
  }

  // every link in the citation's fields, or in a bare reference's inline text
  links() {
    return Links.from(dataLinks(this.#data.data).map((item) => new Link(item)))
  }

  text() {
    return '' //nah, skip these.
  }

  // a citation's title; a pointer's author and year, until it is resolved; the text of a text reference
  title() {
    const data = this.#data.data || {}
    if (this.#data.format === 'text') {
      return data.inline?.text || ''
    }
    if (this.#data.format === 'pointer' && !data.title) {
      return [data.author?.text, data.year?.text].filter((s) => s).join(' ')
    }
    return data.title?.text || ''
  }

  // the full citation a pointer refers to, found on the page by its surnames and year - or null
  source() {
    return this.#data.source ? new Reference(this.#data.source) : null
  }

  // copy the source's fields onto a pointer, keeping the pointer's own (its page, say)
  resolve() {
    const source = this.#data.source
    if (source && source.data) {
      Object.keys(source.data).forEach((key) => {
        if (this.#data.data[key] === undefined) {
          this.#data.data[key] = source.data[key]
        }
      })
    }
    return this
  }

  // the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone
  sentence() {
    return this.#data.block ? new Block(this.#data.block) : null
  }
  // the parameter of the enclosing template this sits in - 'coach', say - or null at the top level
  field() {
    return this.#data.field ?? null
  }

  wikitext() {
    return this.#data.wiki || ''
  }

  json(size = 'lg') {
    return templateJson(this.#data, size)
  }
  static empty() {
    return new Reference({ template: 'ref', kind: null, format: 'text', display: 'inline', wiki: '', text: '', data: {} })
  }
}

export default Reference
