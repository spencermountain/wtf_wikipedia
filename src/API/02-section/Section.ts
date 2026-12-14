import fmtName from '../../parse/templates/parse/toJSON/_fmtName.ts'
import Images from '../03-paragraph/image/Images.ts'
import Infobox from './infobox/Infobox.ts'
import Infoboxes from './infobox/Infoboxes.ts'
import Link from '../03-paragraph/link/Link.ts'
import Links from '../03-paragraph/link/Links.ts'
import List from '../03-paragraph/list/List.ts'
import Lists from '../03-paragraph/list/Lists.ts'
import Image from '../03-paragraph/image/Image.ts'
import Paragraph from '../03-paragraph/Paragraph.ts'
import Reference from './reference/Reference.ts'
import References from './reference/References.ts'
import Block from '../Block/Block.ts'
import Blocks from '../Block/Blocks.ts'
import Table from './table/Table.ts'
import Tables from './table/Tables.ts'
import Template from './template/Template.ts'
import Templates from './template/Templates.ts'
import type { SectionData, BlockData, DocInfo, PartData } from '../../types/index.ts'

// pick the parts of one kind, in page order
const ofKind = <K extends PartData['kind']>(parts: PartData[], kind: K) =>
  parts.filter((p): p is Extract<PartData, { kind: K }> => p.kind === kind)

//the Section class represents the == title == sections of an article
class Section {
  #data: SectionData
  #info: DocInfo

  constructor(data: SectionData, info: DocInfo = {}) {
    this.#data = data
    this.#info = info
  }
  title() {
    return this.#data.title?.text || ''
  }

  index() {
    return this.#data.index ?? null
  }
  depth() {
    return this.#data.depth || 0
  }

  sentences() {
    return Blocks.from(this.paragraphs().flatMap((p) => p.sentences()))
  }

  // every block-level piece of the section, in page order
  parts(): Array<Paragraph | List | Image | Table> {
    return (this.#data.parts || []).map((part) => {
      if (part.kind === 'table') {
        return new Table(part.data)
      }
      if (part.kind === 'list') {
        return new List(part.data)
      }
      if (part.kind === 'image') {
        return new Image(part.data, this.#info)
      }
      return new Paragraph(part.data, this.#info)
    })
  }

  paragraphs() {
    return ofKind(this.#data.parts || [], 'paragraph').map((p) => new Paragraph(p.data, this.#info))
  }

  wikitext() {
    return this.#data.wiki || ''
  }

  links() {
    // Stable group order; source-position ordering would require parser offsets.
    let arr = []
    // section headers can have links
    if (this.#data.title?.links) {
      this.#data.title.links.forEach((l) => {
        arr.push(new Link(l))
      })
    }
    this.infoboxes().forEach((templ) => {
      arr.push(templ.links())
    })
    this.references().forEach((s) => {
      arr.push(s.links())
    })
    this.templates().forEach((template) => {
      arr.push(template.links())
    })
    this.tables().forEach((t) => {
      arr.push(t.links())
    })
    // then paragraphs, lists and standalone images, in page order
    this.parts().forEach((part) => {
      if (part.kind !== 'table') {
        arr.push(part.links())
      }
    })

    arr = arr.flat().filter((val) => val !== undefined) //filter out all the undefined from the flattened empty arrays
    return Links.from(arr)
  }

  tables() {
    return Tables.from(ofKind(this.#data.parts || [], 'table').map((t) => new Table(t.data)))
  }
  templates(clue?: string) {
    let arr = this.#data.templates.map((t) => new Template(t))
    if (clue) {
      return Templates.from(arr.filter((t) => t.type === clue || fmtName(t.json().template) === fmtName(clue)))
    }
    return Templates.from(arr)
  }

  infoboxes() {
    const arr = this.#data.infoboxes || []
    return Infoboxes.from(arr.map((t) => new Infobox(t, this.#info)))
  }

  coordinates() {
    let arr = this.templates('coord')
    let list = arr.map((tmpl) => ({ ...tmpl.json().data, wiki: tmpl.wikitext() }))
    //try to get coord from infoboxes
    let inf = this.infoboxes()[0]
    const coordinates = inf?.coordinates()
    if (coordinates) {
      list.push(coordinates)
    }
    return list
  }

  lists() {
    return Lists.from(ofKind(this.#data.parts || [], 'list').map((l) => new List(l.data)))
  }

  // standalone images and inline images, in page order
  images() {
    const arr = this.parts().flatMap((part) => {
      if (part.kind === 'image') {
        return [part]
      }
      if (part.kind === 'paragraph') {
        return part.images()
      }
      return []
    })
    return Images.from(arr)
  }

  references() {
    const arr = this.#data.references || []
    return References.from(arr.map((r) => new Reference(r)))
  }

  //outputs
  // paragraphs and lists in page order - a list directly after its paragraph sits one line below it
  text() {
    let out = ''
    let prev = null
    this.parts().forEach((part) => {
      if (part.kind !== 'paragraph' && part.kind !== 'list') {
        return
      }
      const str = part.text()
      if (str === '') {
        return
      }
      if (prev !== null) {
        out += prev === 'paragraph' && part.kind === 'list' ? '\n' : '\n\n'
      }
      out += str
      prev = part.kind
    })
    return out
  }

  json(format = 'lg') {
    // each child strips its own `wiki` key, unless format is 'xl'
    const data: Record<string, unknown> = {
      title: this.#data.title ? new Block(this.#data.title).json(format) : undefined,
      depth: this.depth(),
      index: this.#data.index,
      templates: this.templates().map((t) => t.json(format)),
      tables: this.tables().map((t) => t.json(format)),
      infoboxes: this.infoboxes().map((i) => i.json(format)),
      references: this.references().map((r) => r.json(format)),
      paragraphs: this.paragraphs().map((p) => p.json(format)),
      lists: this.lists().map((l) => l.json(format)),
      images: ofKind(this.#data.parts || [], 'image').map((i) => new Image(i.data, this.#info).json(format)),
    }
    if (format === 'xl') {
      data.wiki = this.wikitext()
    }
    return data
  }

  // aliases
  citations() {
    return this.references()
  }

  static empty() {
    return new Section({
      title: {} as BlockData,
      depth: 0,
      wiki: '',
      index: 0,
      templates: [],
      infoboxes: [],
      references: [],
      parts: [],
    })
  }
}
export default Section
