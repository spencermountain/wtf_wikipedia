import matchesClue from '../_lib/templateClue.ts'
import topInfoboxes from '../_lib/infoboxes.ts'
import { atLeast, normalize } from '../_lib/jsonSize.ts'
import Image from '../03-paragraph/image/Image.ts'
import Images from '../03-paragraph/image/Images.ts'
import Infobox from '../02-section/infobox/Infobox.ts'
import Infoboxes from '../02-section/infobox/Infoboxes.ts'
import Links from '../03-paragraph/link/Links.ts'
import Lists from '../03-paragraph/list/Lists.ts'
import References from '../02-section/reference/References.ts'
import Section from '../02-section/Section.ts'
import Blocks from '../Block/Blocks.ts'
import Tables from '../02-section/table/Tables.ts'
import Templates from '../02-section/template/Templates.ts'
import { withDefaults } from '../../_lib/defaults.ts'
import isDisambig from './disambiguation/isDisambig.ts'
import parseDisambig from './disambiguation/index.ts'
import isStub from './isStub.ts'
import getIntro from './intro.ts'
import fromTemplates from './description.ts'
import nth from '../_lib/nth.ts'
import { normalizeText, type TextOptions } from '../_lib/textOptions.ts'
import parseImage from '../../parse/03-paragraph/02-images/parse.ts'
import { isUrl, fileOf } from '../_lib/pageImage.ts'
import type { PageData, DocInfo, WorldData } from '../../types/index.ts'

// the redirect target as 'Page#Anchor', or null for a normal page
const redirectPage = (link: any) => {
  if (!link) {
    return null
  }
  return link.anchor ? `${link.page}#${link.anchor}` : link.page
}

class Document {
  #data: PageData
  #info: DocInfo
  #world: WorldData

  constructor(data: PageData, info: DocInfo, world: WorldData) {
    this.#data = data
    this.#info = withDefaults(info)
    this.#world = world
  }

  get title() {
    // if we have it already
    if (this.#info.title) {
      return this.#info.title
    }
    //guess the title of this page from first sentence bolding
    let guess = null
    let sen = this.sentences()[0]
    if (sen) {
      guess = sen.bolds()[0]?.text || null
    }
    return guess
  }
  set title(str) {
    this.#info.title = str
  }

  get pageID() {
    return this.#info.pageId || null
  }
  set pageID(str) {
    this.#info.pageId = str
  }
  get wikidata() {
    return this.#info.wikidata || null
  }
  set wikidata(str) {
    this.#info.wikidata = str
  }
  get domain() {
    return this.#info.domain || null
  }
  set domain(str) {
    this.#info.domain = str
  }
  get language() {
    return this.#info.lang || null
  }
  set language(str) {
    this.#info.lang = str
  }
  get namespace() {
    return this.#info.namespace ?? null
  }
  set namespace(str) {
    this.#info.namespace = str
  }
  get revisionID() {
    return this.#info.revisionId || null
  }
  set revisionID(str) {
    this.#info.revisionId = str
  }
  get timestamp() {
    return this.#info.timestamp || null
  }
  set timestamp(str) {
    this.#info.timestamp = str
  }
  // the short description - from the api when fetched, else the page's own {{short description}} template
  get description() {
    if (this.#info.description) {
      return this.#info.description
    }
    const str = fromTemplates(this.templates('short description'))
    // '{{short description|none}}' means the page intentionally has none
    if (!str || str.toLowerCase() === 'none') {
      return null
    }
    return str
  }
  set description(str) {
    this.#info.description = str
  }
  // a url for the page's representative image - the api's direct url when fetched, else built from the file name
  get pageImage() {
    const str = this.#info.pageImage
    if (!str) {
      return null
    }
    if (isUrl(str)) {
      return str
    }
    const data = parseImage(str, this.#info)
    return data ? new Image({ ...data, wiki: '' }, this.#info).url() : null
  }
  // accepts a file name, or a url
  set pageImage(str) {
    this.#info.pageImage = str
  }
  // the title as rendered on the page, set by {{DISPLAYTITLE:}}
  get displayTitle() {
    return this.#info.displayTitle || this.title
  }
  set displayTitle(str) {
    this.#info.displayTitle = str
  }
  // the page's category sort-key, like 'Beauvoir, Simone de'
  get defaultSort() {
    return this.#info.defaultSort || null
  }
  set defaultSort(str) {
    this.#info.defaultSort = str
  }

  // don'y allow setting thesese
  wikitext() {
    return this.#data.wiki || ''
  }
  options() {
    return { ...this.#info }
  }

  // falls back to 'en' and 'wikipedia.org' when language or domain are missing
  url() {
    let title = this.#info.title
    if (!title) {
      return null
    }
    let lang = this.#info.lang
    let domain = this.#info.domain
    //replace blank to underscore
    title = title.replace(/ /g, '_')
    title = encodeURIComponent(title)
    return `https://${lang}.${domain}/wiki/${title}`
  }

  isRedirect() {
    return Boolean(this.#data.isRedirect)
  }
  isStub() {
    return isStub(this)
  }
  // first sentence of the lead section, or null
  intro() {
    return getIntro(this)
  }
  redirectTo() {
    const link = this.#data.redirectTo
    return link ?? null
  }
  isDisambiguation() {
    // the disambiguation pageprop from the api is authoritative, when we have it
    if (this.#info.isDisambig === true) {
      return true
    }
    return isDisambig(this)
  }
  disambiguation() {
    return parseDisambig(this)
  }

  categories() {
    return this.#data.categories || []
  }

  comments() {
    return this.#data.comments || []
  }

  sections(clue?: number) {
    let arr = this.#data.sections || []
    return nth(
      arr.map((section) => new Section(section, this.#info)),
      clue
    )
  }

  section(clue: string | number = 0): Section {
    const sections = this.sections()
    if (typeof clue === 'number') {
      return sections[clue] ?? Section.empty()
    }
    const title = clue.trim().toLowerCase()
    const found = sections.find((section) => section.title().trim().toLowerCase() === title)
    return found ?? Section.empty()
  }

  paragraphs(clue?: number) {
    return nth(
      this.sections().flatMap((section) => section.paragraphs()),
      clue
    )
  }
  sentences(clue?: number) {
    return Blocks.from(nth(
      this.sections().flatMap((section) => section.sentences()),
      clue
    ))
  }

  // searches the whole page, including infobox and gallery templates, for images
  images(clue?: number) {
    let arr = []
    // grab image from fetch/dumpster metadata
    if (this.#info.pageImage) {
      const data = parseImage(fileOf(this.#info.pageImage), this.#info)
      if (data) {
        arr.push(new Image({ ...data, wiki: '' }, this.#info))
      }
    }
    //grab image from infobox, first
    this.infoboxes().forEach((info) => {
      let img = info.image()
      if (img) {
        arr.push(img)
      }
    })
    arr = arr.concat(this.sections().flatMap((sec) => sec.images()))
    // Both gallery forms share the same payload.
    this.templates('gallery').forEach((template) => {
      const data = template.json().data
      const images = data.images || []
      images.forEach((image) => {
        if (image) {
          arr.push(new Image(image, this.#info))
        }
      })
    })
    return Images.from(nth(arr, clue))
  }

  // a string clue keeps the links to that page
  links(clue?: string | number) {
    let arr = this.sections().flatMap((sec) => sec.links())
    if (typeof clue === 'string') {
      arr = arr.filter((l) => l.page() === clue)
    }
    return Links.from(nth(arr, clue))
  }
  link(clue?: string | number) {
    return this.links(clue)[0] ?? null
  }

  lists(clue?: number) {
    return Lists.from(nth(
      this.sections().flatMap((sec) => sec.lists()),
      clue
    ))
  }

  tables(clue?: number) {
    return Tables.from(nth(
      this.sections().flatMap((sec) => sec.tables()),
      clue
    ))
  }
  templates(clue?: string | number) {
    let items = this.sections().flatMap((sec) => sec.templates())
    if (typeof clue === 'string') {
      items = items.filter((t) => matchesClue(t, clue))
    }
    return Templates.from(nth(items, clue))
  }
  template(clue?: string | number) {
    return this.templates(clue)[0] ?? null
  }

  references(clue?: number) {
    const items = this.sections().flatMap((sec) => sec.references())
    return References.from(nth(items, clue))
  }

  citations() {
    return this.references()
  }

  // TODO: Coordinates contain plain data, not models. Keep the existing array API for now.
  coordinates(clue?: number) {
    return nth(
      this.sections().flatMap((sec) => sec.coordinates()),
      clue
    )
  }

  // every infobox on the page, in page order. an infobox is a template of kind 'infobox'
  infoboxes(clue?: number) {
    const sections = this.#data.sections || []
    const arr = sections.flatMap((sec) => topInfoboxes(sec.templates).map((t) => new Infobox(t, this.#info)))
    return Infoboxes.from(nth(arr, clue))
  }

  // sections joined by a blank line - an empty section only appears when headings are shown
  text(options?: TextOptions) {
    //nah, skip these.
    if (this.isRedirect() === true) {
      return ''
    }
    const opts = normalizeText(options)
    const arr = this.sections()
      .map((sec) => sec.text(opts))
      .filter((str) => str !== '')
    return arr.join('\n\n')
  }

  // xs: page metadata. sm: the main infobox and sections, each sized like its parts. xl: wikitext
  json(size: any = 'lg') {
    size = normalize(size)
    const data: any = {
      title: this.title,
      pageID: this.pageID,
      description: this.description,
      intro: this.intro(),
      image: this.pageImage || this.images()[0]?.url() || null,
      categories: this.categories().slice(),
      redirect: redirectPage(this.redirectTo()),
      isDisambiguation: this.isDisambiguation(),
      isStub: this.isStub(),
    }
    if (atLeast(size, 'sm')) {
      data.infobox = this.infobox()?.json(size) ?? null
      // each section.json() is already a fresh copy
      data.sections = this.sections().map((i) => i.json(size))
    }
    if (size === 'xl') {
      data.wiki = this.wikitext()
    }
    return data
  }

  debug() {
    console.log('\n') // eslint-disable-line no-console
    this.sections().forEach((sec) => {
      let indent = ' - '
      for (let i = 0; i < sec.depth(); i += 1) {
        indent = ' -' + indent
      }
      console.log(indent + (sec.title() || '(Intro)')) // eslint-disable-line no-console
    })
    return this
  }

  // the main infobox - the first one in the lead section, or the first anywhere
  infobox() {
    const lead = topInfoboxes(this.#data.sections?.[0]?.templates || [])[0]
    if (lead) {
      return new Infobox(lead, this.#info)
    }
    return this.infoboxes()[0] ?? null
  }

  // aliases
  isDisambig() {
    return this.isDisambiguation()
  }
  redirectsTo() {
    return this.redirectTo()
  }
  redirect() {
    return this.redirectTo()
  }
}

export default Document
