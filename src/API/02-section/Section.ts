import matchesClue from '../_lib/templateClue.ts'
import nth from '../_lib/nth.ts'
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
import type { SectionData, BlockData, DocInfo, PartData, TemplateData } from '../../types/index.ts'

// pick the parts of one kind, in page order
const ofKind = <K extends PartData['kind']>(parts: PartData[], kind: K) =>
  parts.filter((p): p is Extract<PartData, { kind: K }> => p.kind === kind)

// a part's json with its place among all the section's parts, right after its text
const withOrder = (json: Record<string, any>, n: number) => {
  const { text, ...rest } = json
  return { text, order: n, ...rest }
}
// a template that is a part of its section carries its place too, after display
const templateOrder = (json: Record<string, any>, n: number) => {
  const { template, kind, display, ...rest } = json
  return { template, kind, display, order: n, ...rest }
}

// a block template's rendered text, tidied the way prose is: no indented lines, no runs of blank lines
const blockText = (str: string) => str.replace(/^[ \t]+/gm, '').replace(/\n{3,}/g, '\n\n').trim()

// the api object for one part. a template part is the Template itself - an Infobox, when it is one
const toPart = (part: PartData, info: DocInfo) => {
  if (part.kind === 'table') {
    return new Table(part.data)
  }
  if (part.kind === 'list') {
    return new List(part.data)
  }
  if (part.kind === 'image') {
    return new Image(part.data, info)
  }
  if (part.kind === 'template') {
    return part.data.kind === 'infobox' ? new Infobox(part.data, info) : new Template(part.data)
  }
  return new Paragraph(part.data, info)
}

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

  sentences(clue?: number) {
    return Blocks.from(nth(
      this.paragraphs().flatMap((p) => p.sentences()),
      clue
    ))
  }

  // every block-level piece of the section, in page order. a block template is one, as a Template or Infobox
  parts(): Array<Paragraph | List | Image | Table | Template | Infobox> {
    return (this.#data.parts || []).map((part) => toPart(part, this.#info))
  }

  paragraphs(clue?: number) {
    return nth(
      ofKind(this.#data.parts || [], 'paragraph').map((p) => new Paragraph(p.data, this.#info)),
      clue
    )
  }

  wikitext() {
    return this.#data.wiki || ''
  }

  links(clue?: number) {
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
    ;(this.#data.parts || []).forEach((part) => {
      if (part.kind !== 'table' && part.kind !== 'template') {
        arr.push(toPart(part, this.#info).links())
      }
    })

    arr = arr.flat().filter((val) => val !== undefined) //filter out all the undefined from the flattened empty arrays
    return Links.from(nth(arr, clue))
  }

  tables(clue?: number) {
    return Tables.from(nth(
      ofKind(this.#data.parts || [], 'table').map((t) => new Table(t.data)),
      clue
    ))
  }
  templates(clue?: string | number) {
    let arr = this.#data.templates.map((t) => new Template(t))
    if (typeof clue === 'string') {
      arr = arr.filter((t) => matchesClue(t, clue))
    }
    return Templates.from(nth(arr, clue))
  }

  coordinates(clue?: number) {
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
    return nth(list, clue)
  }

  lists(clue?: number) {
    return Lists.from(nth(
      ofKind(this.#data.parts || [], 'list').map((l) => new List(l.data)),
      clue
    ))
  }

  // standalone images, inline images, and those inside list items and table cells, in page order
  images(clue?: number) {
    const fromBlocks = (blocks: BlockData[]) => {
      return blocks.flatMap((b) => (b.images || []).map((img) => new Image(img, this.#info)))
    }
    const arr = (this.#data.parts || []).flatMap((part) => {
      if (part.kind === 'image') {
        return [new Image(part.data, this.#info)]
      }
      if (part.kind === 'paragraph') {
        return new Paragraph(part.data, this.#info).images()
      }
      if (part.kind === 'list') {
        return fromBlocks(part.data.items)
      }
      if (part.kind === 'table') {
        const cells = part.data.rows.flatMap((row) => Object.values(row)) as BlockData[]
        return fromBlocks([...part.data.headers, ...cells])
      }
      return []
    })
    return Images.from(nth(arr, clue))
  }

  references(clue?: number) {
    const arr = this.#data.references || []
    return References.from(nth(arr.map((r) => new Reference(r)), clue))
  }

  //outputs
  // paragraphs, lists and block templates in page order - a list directly after its paragraph sits one line below it
  text(options?: TextOptions) {
    const opts = normalizeText(options)
    let out = ''
    let prev = null
    ;(this.#data.parts || []).forEach((part) => {
      if (part.kind === 'table' || part.kind === 'image') {
        return
      }
      if (part.kind === 'list' && opts.lists === 'none') {
        return
      }
      let str = ''
      if (part.kind === 'list') {
        str = new List(part.data).text(opts)
      } else if (part.kind === 'paragraph') {
        str = new Paragraph(part.data, this.#info).text()
      } else {
        // a block template, like a quote, stands as its own block. most render nothing
        str = blockText(part.data.text)
      }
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

  // sm: title, and each kind of part as { text, order } - order being its place among all the section's parts.
  // md: parts gain structure, plus templates and references; a template that is a part carries its order. xl: wikitext
  json(size = 'lg') {
    const paragraphs = []
    const lists = []
    const images = []
    const tables = []
    // which block templates are parts, and where
    const partOf = new Map<TemplateData, number>()
    ;(this.#data.parts || []).forEach((part, n) => {
      if (part.kind === 'paragraph') {
        paragraphs.push(withOrder(new Paragraph(part.data, this.#info).json(size), n))
      } else if (part.kind === 'list') {
        lists.push(withOrder(new List(part.data).json(size), n))
      } else if (part.kind === 'image') {
        images.push(withOrder(new Image(part.data, this.#info).json(size), n))
      } else if (part.kind === 'table') {
        tables.push(withOrder(new Table(part.data).json(size), n))
      } else {
        partOf.set(part.data, n)
      }
    })
    const data: Record<string, unknown> = {
      title: this.title(),
      depth: this.depth(),
      index: this.#data.index,
      paragraphs,
      lists,
      images,
      tables,
    }
    if (atLeast(size, 'md')) {
      data.templates = this.#data.templates.map((t) => {
        const json = new Template(t).json(size)
        return partOf.has(t) ? templateOrder(json, partOf.get(t)) : json
      })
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
