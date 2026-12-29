import matchesClue from '../_lib/templateClue.ts'
import { atLeast } from '../_lib/jsonSize.ts'
import { normalizeText, renderHeading, type TextOptions } from '../_lib/textOptions.ts'
import topInfoboxes from '../_lib/infoboxes.ts'
import Images from '../03-paragraph/image/Images.ts'
import Infobox from './infobox/Infobox.ts'
import Link from '../03-paragraph/link/Link.ts'
import Links from '../03-paragraph/link/Links.ts'
import List from '../03-paragraph/list/List.ts'
import Lists from '../03-paragraph/list/Lists.ts'
import Image from '../03-paragraph/image/Image.ts'
import Paragraph from '../03-paragraph/Paragraph.ts'
import Reference from './reference/Reference.ts'
import References from './reference/References.ts'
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
    // an infobox knows its links by field
    const boxes = topInfoboxes(this.#data.templates)
    boxes.forEach((t) => {
      arr.push(new Infobox(t, this.#info).links())
    })
    this.references().forEach((s) => {
      arr.push(s.links())
    })
    // a template's links that rendered into the text are counted with that sentence, so only the rest here
    this.#data.templates
      .filter((t) => !boxes.includes(t))
      .forEach((t) => {
        arr.push((t.links || []).map((l) => new Link(l)))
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
      return Templates.from(arr.filter((t) => matchesClue(t, clue)))
    }
    return Templates.from(arr)
  }

  coordinates() {
    let arr = this.templates('coord')
    // each field as its number, or its text, through nested objects like props
    const plain = (value: any) => {
      if (typeof value?.text === 'string') {
        return value.number ?? value.text
      }
      if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]))
      }
      return value
    }
    let list = arr.map((tmpl) => ({ ...plain(tmpl.json().data), wiki: tmpl.wikitext() }))
    //try to get coord from the first infobox
    const box = topInfoboxes(this.#data.templates)[0]
    const coordinates = box ? new Infobox(box, this.#info).coordinates() : null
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
  text(options?: TextOptions) {
    const opts = normalizeText(options)
    let out = ''
    let prev = null
    this.parts().forEach((part) => {
      if (part.kind !== 'paragraph' && part.kind !== 'list') {
        return
      }
      if (part.kind === 'list' && opts.lists === 'none') {
        return
      }
      const str = part.kind === 'list' ? part.text(opts) : part.text()
      if (str === '') {
        return
      }
      if (prev !== null) {
        out += prev === 'paragraph' && part.kind === 'list' ? '\n' : '\n\n'
      }
      out += str
      prev = part.kind
    })
    const heading = renderHeading(this.title(), this.depth(), opts.headings)
    if (heading === '' || out === '') {
      return heading + out
    }
    return heading + '\n' + out
  }

  // the kind of every part, in page order - the nth 'table' here is tables()[n]
  order() {
    return (this.#data.parts || []).map((part) => part.kind)
  }

  // sm: title, order, and each kind of part as text. md: parts gain structure, plus templates and references. xl: wikitext
  json(size = 'lg') {
    const data: Record<string, unknown> = {
      title: this.title(),
      depth: this.depth(),
      index: this.#data.index,
      order: this.order(),
      paragraphs: this.paragraphs().map((p) => p.json(size)),
      lists: this.lists().map((l) => l.json(size)),
      images: ofKind(this.#data.parts || [], 'image').map((i) => new Image(i.data, this.#info).json(size)),
      tables: this.tables().map((t) => t.json(size)),
    }
    if (atLeast(size, 'md')) {
      data.templates = this.templates().map((t) => t.json(size))
      data.references = this.references().map((r) => r.json(size))
    }
    if (size === 'xl') {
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
      references: [],
      parts: [],
    })
  }
}
export default Section
