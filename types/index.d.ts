import type {
  Collection,
  CollectionItem,
  LinkCollection,
  SectionCollection,
  TemplateCollection,
  InfoboxCollection,
} from './plural-wrapper.js'

/**
 * json() output tiers, smallest first. each tier only adds keys to the one before it.
 * - xs: page metadata, categories, intro, image url
 * - sm: the main infobox as plain strings, and sections with their parts as text
 * - md: parts gain data; sections gain templates and references; the document gains every link
 * - lg: sentences, links and formatting on every block (the default)
 * - xl: the wikitext of every piece
 */
type JsonFormat = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** plugins augment this interface to add methods to doc.images() - wtf-plugin-api adds getFiles() and getMetadata() */
interface ImageCollectionMethods {}
type ImageCollection = Collection<Image> & ImageCollectionMethods

/** a partial date - month and day are often missing on wikipedia */
type DateJson = { year: number; month?: number; date?: number }

type FormattingJson = { text: string; wiki?: string; start: number; end: number }

declare class Image {
  readonly kind: 'image'
  alt(): string
  caption(): string
  file(): string
  format(): string | null
  json(format?: JsonFormat): ImageJson
  links(): LinkCollection
  src(): string
  text(): string
  thumbnail(size?: number): string
  url(): string
  wikitext(): string
}

declare class Document {
  categories(): string[]
  citations(): Collection<Reference>
  /** HTML comments found in the wikitext, e.g. '<!-- note -->' */
  comments(): string[]
  coordinates(): Coordinate[]
  debug(): Document
  domain: string | null
  images(): ImageCollection
  /** every infobox on the page, in page order; an infobox is a template of kind 'infobox' */
  infoboxes(): InfoboxCollection
  /** the main infobox: the first in the lead section, else the first anywhere, or null */
  infobox(): Infobox | null
  isDisambig(): boolean
  isDisambiguation(): boolean
  isRedirect(): boolean
  isStub(): boolean
  /** The first sentence of the lead section as plaintext; null for redirects, disambiguation pages, non-article namespaces, or a lead without prose. */
  intro(): string | null
  json(format?: JsonFormat): DocumentJson
  language: string | null
  links(): LinkCollection
  /** The first link, or the first link to the given page name; null when none. */
  link(clue?: string): Link | null
  lists(): Collection<List>
  namespace: string | number | null
  options(): DocumentOptions
  pageID: number | null
  paragraphs(): Paragraph[]
  redirect(): LinkJson | null
  redirectsTo(): LinkJson | null
  redirectTo(): LinkJson | null
  references(): Collection<Reference>
  /** Selects by index or trimmed, case-insensitive title; defaults to 0. Returns an empty Section if missing. */
  section(clue?: string | number): Section
  sections(): SectionCollection
  sentences(): Collection<Sentence>
  tables(): Collection<Table>
  /** all templates, infoboxes included; a clue matches a template's name, type or kind (eg. 'infobox') */
  templates(clue?: string): TemplateCollection
  /** The first template, or the first with the given name; null when none. */
  template(clue?: string): Template | null
  text(): string
  title: string | null
  url(): string | null
  wikidata: string | null
  wikitext(): string
  revisionID: number | null
  description: string | null
  timestamp: string | null
  /** Url of the page's representative image: the api's direct upload.wikimedia.org url when fetched, else built from the file name. Set a file name or a url. */
  pageImage: string | null
  /** the title as rendered on the page, set by DISPLAYTITLE */
  displayTitle: string | null
  /** the page's category sort-key, like 'Beauvoir, Simone de' */
  defaultSort: string | null
}

declare class Section {
  static empty(): Section
  citations(): Collection<Reference>
  coordinates(): Coordinate[]
  depth(): number
  images(): ImageCollection
  index(): number | null
  json(format?: JsonFormat): SectionJson
  links(): LinkCollection
  lists(): Collection<List>
  paragraphs(): Paragraph[]
  /** every block-level piece of the section, in page order: switch on `.kind` */
  parts(): Array<Paragraph | List | Image | Table>
  references(): Collection<Reference>
  sentences(): Collection<Sentence>
  tables(): Collection<Table>
  /** all templates, infoboxes included; a clue matches a template's name, type or kind (eg. 'infobox') */
  templates(clue?: string): TemplateCollection
  text(): string
  title(): string
  wikitext(): string
}

declare class Infobox {
  readonly kind: string | null
  /** The field, or the first field that exists when given several keys */
  get(key: string | string[]): Block | undefined
  getFirst(keys: string[]): Block | undefined
  getAll(keys: string[]): Collection<Block>
  /** Field text, or null when the field is missing */
  getText(key: string | string[]): string | null
  /** First number in the field, commas removed: '8,804,190 (2020)' → 8804190 */
  getNumber(key: string | string[]): number | null
  /** Year, month and day found in the field's text */
  getDate(key: string | string[]): DateJson | null
  /** Title of the first link to a page on this wiki, or null */
  getPage(key: string | string[]): string | null
  /** The linked page title if there is one, otherwise the field's text */
  getPageOrText(key: string | string[]): string | null
  /** Selects the preferred image, or undefined when none exist. */
  image(): Image | undefined
  images(): ImageCollection
  json(format?: JsonFormat): InfoboxJson
  links(): LinkCollection
  text(): string
  type(): string
  wikitext(): string
  coordinates(): Coordinate | null
}

declare class Template {
  static empty(): Template
  readonly kind: string | null
  readonly type: string
  json(format?: JsonFormat): TemplateJson
  links(): LinkCollection
  /** A string param, or null when missing */
  getText(key: string | string[]): string | null
  getNumber(key: string | string[]): number | null
  getDate(key: string | string[]): DateJson | null
  /** Page title of the template link whose text matches this param */
  getPage(key: string | string[]): string | null
  getPageOrText(key: string | string[]): string | null
  text(): string
  wikitext(): string
}

declare class Table {
  readonly kind: 'table'
  cols(): string[]
  rows(): Record<string, string>[]
  getRows(
    requested?: string | string[] | Record<string, unknown>
  ): Record<string, string>[] | (string | undefined)[] | (string | undefined)[][]
  cells(): Collection<Block>
  headers(): Collection<Block>
  /** One Block per row for the first column that exists; empty when none do */
  get(col: string | string[]): Collection<Block>
  /** One value per row */
  getText(col: string | string[]): string[]
  getNumber(col: string | string[]): (number | null)[]
  getDate(col: string | string[]): (DateJson | null)[]
  getPage(col: string | string[]): (string | null)[]
  getPageOrText(col: string | string[]): (string | null)[]
  json(format?: JsonFormat): Record<string, unknown>
  links(): LinkCollection
  text(): string
  wikitext(): string
}

declare class Reference {
  readonly kind: string | null
  json(format?: JsonFormat): TemplateJson
  links(): LinkCollection
  text(): string
  title(): string
  wikitext(): string
}

declare class Paragraph {
  /** 'paragraph' - the kind of section part this is */
  readonly kind: 'paragraph'
  /** inline images only; a standalone image is its own section part */
  images(): ImageCollection
  json(format?: JsonFormat): Record<string, unknown>
  links(): LinkCollection
  sentences(): Collection<Sentence>
  text(): string
  wikitext(): string
}

declare class Link {
  text(): string
  json(format?: JsonFormat): LinkJson
  wikitext(): string
  page(): string
  anchor(): string
  wiki(): string
  type(): 'internal' | 'external' | 'interwiki'
  href(): string
}

declare class List {
  readonly kind: 'list'
  json(format?: JsonFormat): Record<string, unknown>
  lines(): Collection<Block>
  items(): Collection<Block>
  links(): LinkCollection
  /** One value per item */
  getText(): string[]
  getNumber(): (number | null)[]
  getDate(): (DateJson | null)[]
  getPage(): (string | null)[]
  getPageOrText(): (string | null)[]
  text(): string
  wikitext(): string
}

declare class Block {
  links(): LinkCollection
  bolds(): FormattingJson[]
  italics(): FormattingJson[]
  text(): string
  json(format?: JsonFormat): BlockJson
  wikitext(): string
}

declare class Sentence {
  static empty(): Sentence
  bolds(): FormattingJson[]
  italics(): FormattingJson[]
  json(format?: JsonFormat): Record<string, unknown>
  links(): LinkCollection
  text(): string
  wikitext(): string
}

type FetchOptions = {
  project?: string | undefined
  path?: string | undefined
  wiki?: string | undefined
  domain?: string | undefined
  follow_redirects?: boolean | undefined
  lang?: string | undefined
  origin?: string | undefined
  noOrigin?: boolean | undefined
  userAgent?: string | undefined
  'User-Agent'?: string | undefined
  'Api-User-Agent'?: string | undefined
  /** suppress the console warnings for failed requests */
  silent?: boolean | undefined
}

type Fetch = <T extends string | number | string[] | number[] | URL>(
  title: T,
  options?: FetchOptions | string | undefined // a string is a language-code, like 'en'
) => Promise<FetchResult<T>>

type FetchResult<T> = T extends unknown[] ? Document[] : Document | null

/** options for `wtf(text, options)` - metadata about the page, all optional */
type DocumentOptions = {
  project?: string
  title?: string
  pageID?: number
  id?: number
  namespace?: string | number
  ns?: string | number
  lang?: string
  language?: string
  domain?: string
  wikidata?: string
  description?: string
  timestamp?: string
  revisionID?: number | string
  /** the page's representative image - a file name, or a direct url */
  pageImage?: string
  displayTitle?: string
  defaultSort?: string
  isDisambig?: boolean
  userAgent?: string
  'User-Agent'?: string
  'Api-User-Agent'?: string
  [key: string]: unknown
}

/** Template identity, recognized parser kind, and parsed payload. */
type TemplateJson = {
  links?: LinkJson[]
  template: string
  kind: string | null
  wiki?: string
  text: string
  data: Record<string, any>
}

type BlockJson = {
  text: string
  wiki?: string
  links?: LinkJson[]
  bolds?: Array<FormattingJson>
  italics?: Array<FormattingJson>
}

type InfoboxJson = Omit<TemplateJson, 'data'> & {
  data: Record<string, BlockJson | BlockJson[]>
}

/** the json() shape of a Link */
type LinkJson = {
  wiki?: string
  text?: string
  type: 'internal' | 'interwiki' | 'external'
  page?: string
  interwiki?: string | { wiki?: string; lang: string }
  site?: string
  anchor?: string
}

/** the json() shape of an Image */
type ImageJson = {
  file: string
  wiki?: string
  domain?: string
  /** a Special:Redirect/file url for the full-size image */
  url?: string
  caption?: {
    text: string
    wiki?: string
    links?: LinkJson[]
    bolds?: FormattingJson[]
    italics?: FormattingJson[]
  }
  alt?: string
  [key: string]: unknown
}

/** one block-level piece of a section, in page order. `data` arrives at md and is shaped by `kind` */
type PartJson = {
  kind: 'paragraph' | 'list' | 'image' | 'table'
  text: string
  data?: Record<string, unknown>
}

/** the json() shape of a Section: title and parts at sm, templates and references from md */
type SectionJson = {
  title: string
  depth: number
  index: number | null
  parts: PartJson[]
  templates?: TemplateJson[]
  references?: TemplateJson[]
  wiki?: string
}

/** the main infobox, as plain strings */
type FlatInfoboxJson = {
  template: string
  data: Record<string, string | string[]>
}

/** the json() shape of a Document: page metadata at xs, infobox and sections from sm, links from md */
type DocumentJson = {
  title: string | null
  pageID: number | null
  wikidata: string | null
  description: string | null
  intro: string | null
  image: string | null
  categories: string[]
  isRedirect: boolean
  redirectTo: LinkJson | null
  isDisambiguation: boolean
  isStub: boolean
  infobox?: FlatInfoboxJson | null
  sections?: SectionJson[]
  links?: LinkJson[]
  wiki?: string
}

/** a parsed coordinate, from a coord-template or an infobox */
type Coordinate = {
  wiki: string
  template?: string
  lat?: number
  lon?: number
  [key: string]: unknown
}

/** the classes handed to a plugin by `wtf.extend()`, so it can add methods to their prototypes */
type Models = {
  Doc: typeof Document
  Section: typeof Section
  Paragraph: typeof Paragraph
  Sentence: typeof Sentence
  Image: typeof Image
  /** the images() collection class - add batched methods to its prototype */
  Images: { prototype: ImageCollection }
  Infobox: typeof Infobox
  Link: typeof Link
  List: typeof List
  Reference: typeof Reference
  Table: typeof Table
  Template: typeof Template
  /** the fetch helper wtf uses internally */
  wtf: typeof wtf
}

/**
 * a plugin, for `wtf.extend(fn)`.
 * augment the class first, then add to its prototype:
 *   declare module 'wtf_wikipedia' { interface Document { shout(): string } }
 *   const shout: Plugin = (models) => {
 *     models.Doc.prototype.shout = function () { return this.text().toUpperCase() }
 *   }
 */
type DateParser = (text: string) => DateJson | null
type NumberParser = (text: string) => number | null
/** the shared world - plugins may swap .parsers for other languages */
type World = { parsers: { number: NumberParser; date: DateParser }; [key: string]: unknown }
type Plugin = (
  models: Models,
  templates: Record<string, unknown>,
  infoboxes: Record<string, boolean>,
  i18n: Record<string, unknown>,
  world: World
) => void

/**
 * the shape of the default export - the parser function, carrying
 * .fetch/.extend/.plugin/.version.
 * an interface, so plugins that add methods onto wtf itself can merge them in:
 *   declare module 'wtf_wikipedia' { interface Wtf { myHelper(): void } }
 */
export interface Wtf {
  (wiki: string, options?: DocumentOptions): Document
  fetch: Fetch
  extend: Extend
  plugin: Extend
  version: string
}

// private aliases, so the namespace below can re-expose each type under `wtf.*`
// (alias declarations keep the namespace type-only, which lets it merge with the const)
type Collection_<T extends CollectionItem> = Collection<T>
type LinkCollection_ = LinkCollection
type SectionCollection_ = SectionCollection
type TemplateCollection_ = TemplateCollection
type InfoboxCollection_ = InfoboxCollection
type ImageCollection_ = ImageCollection
type Document_ = Document
type Section_ = Section
type Infobox_ = Infobox
type Template_ = Template
type Table_ = Table
type Reference_ = Reference
type Paragraph_ = Paragraph
type Image_ = Image
type Link_ = Link
type List_ = List
type Sentence_ = Sentence
type DocumentOptions_ = DocumentOptions
type JsonFormat_ = JsonFormat
type Block_ = Block
type BlockJson_ = BlockJson
type InfoboxJson_ = InfoboxJson
type TemplateJson_ = TemplateJson
type LinkJson_ = LinkJson
type ImageJson_ = ImageJson
type PartJson_ = PartJson
type SectionJson_ = SectionJson
type DocumentJson_ = DocumentJson
type Coordinate_ = Coordinate
type Models_ = Models
type Plugin_ = Plugin
type Wtf_ = Wtf

declare const wtf: Wtf
// type-only: these are accessible as `wtf.Document` for typing, but are
// not runtime properties of the default export.
/* eslint-disable @typescript-eslint/no-shadow -- Public namespace aliases intentionally reuse exported type names. */
declare namespace wtf {
  export type Collection<T extends CollectionItem> = Collection_<T>
  export type LinkCollection = LinkCollection_
  export type SectionCollection = SectionCollection_
  export type TemplateCollection = TemplateCollection_
  export type InfoboxCollection = InfoboxCollection_
  export type ImageCollection = ImageCollection_

  export type Document = Document_
  export type Section = Section_
  export type Infobox = Infobox_
  export type Template = Template_
  export type Table = Table_
  export type Reference = Reference_
  export type Paragraph = Paragraph_
  export type Image = Image_
  export type Link = Link_
  export type List = List_
  export type Sentence = Sentence_
  export type DocumentOptions = DocumentOptions_
  export type JsonFormat = JsonFormat_
  export type Block = Block_
  export type BlockJson = BlockJson_
  export type InfoboxJson = InfoboxJson_
  export type TemplateJson = TemplateJson_
  export type LinkJson = LinkJson_
  export type ImageJson = ImageJson_
  export type PartJson = PartJson_
  export type SectionJson = SectionJson_
  export type DocumentJson = DocumentJson_
  export type Coordinate = Coordinate_
  export type Models = Models_
  export type Plugin = Plugin_
  export type Wtf = Wtf_
}
/* eslint-enable @typescript-eslint/no-shadow */

type Extend = (fn: Plugin) => Wtf

export default wtf

// The classes below are exposed for typing and plugin development only.
// At runtime the default export (`wtf`) is a function carrying just
// .fetch/.extend/.plugin/.version — the classes are NOT attached to it.
// Import them as types: `import type { Document } from 'wtf_wikipedia'`.
export type {
  JsonFormat,
  FormattingJson,
  Collection,
  LinkCollection,
  SectionCollection,
  TemplateCollection,
  InfoboxCollection,
  ImageCollection,
  ImageCollectionMethods,
  Document,
  Section,
  Infobox,
  Template,
  Table,
  Reference,
  Paragraph,
  Image,
  Link,
  List,
  Sentence,
  DocumentOptions,
  Block,
  BlockJson,
  InfoboxJson,
  TemplateJson,
  LinkJson,
  ImageJson,
  PartJson,
  SectionJson,
  DocumentJson,
  Coordinate,
  Models,
  Plugin,
}
