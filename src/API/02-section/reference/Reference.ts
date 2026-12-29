import Links from '../../03-paragraph/link/Links.ts'
import Link from '../../03-paragraph/link/Link.ts'
import templateJson from '../../_lib/templateJson.ts'
import { dataLinks } from '../../_lib/templateData.ts'
import type { ReferenceData } from '../../../types/index.ts'

//also called 'citations'
class Reference {
  #data: ReferenceData

  constructor(data: ReferenceData) {
    this.#data = data
  }

  get kind() {
    return this.#data.kind
  }

  // every link in the citation's fields, or in a bare reference's inline text
  links() {
    return Links.from(dataLinks(this.#data.data).map((item) => new Link(item)))
  }

  text() {
    return '' //nah, skip these.
  }

  title() {
    return this.#data.data?.title?.text || ''
  }

  wikitext() {
    return this.#data.wiki || ''
  }

  json(size = 'lg') {
    return templateJson(this.#data, size)
  }
  static empty() {
    return new Reference({ template: '', kind: 'reference', display: 'inline', wiki: '', text: '', data: {} })
  }
}

export default Reference
