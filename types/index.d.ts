import type {
  Collection,
  CollectionItem,
  LinkCollection,
  SectionCollection,
  TemplateCollection,
  InfoboxCollection,
} from './plural-wrapper.js'

/**
 * json() output sizes, smallest first. each size only adds keys to the one before it.
 * - xs: page metadata, categories, intro, image url
 * - sm: the main infobox and sections, with every field and part as text
 * - md: parts gain data; sections gain templates and references
 * - lg: sentences, links and formatting on every block (the default)
 * - xl: the wikitext of every piece
 */
type JsonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/** @deprecated use JsonSize */
type JsonFormat = JsonSize

/** options for `.text()` - each subject is 'none' | 'bare' | 'full'. false is 'none', true is the fullest form */
type TextOptions = {
  /** section titles: 'none' (default), 'bare' as 'Title:', 'markdown' as '## Title' (alias 'full'), or 'wikitext' as '== Title ==' */
  headings?: 'none' | 'bare' | 'full' | 'markdown' | 'wikitext' | boolean
  /** list items: 'none', 'bare' as one item per line, or 'full' (default) with bullets and numbering */
  lists?: 'none' | 'bare' | 'full' | boolean
}

/** plugins augment this interface to add methods to doc.images() - wtf-plugin-api adds getFiles() and getMetadata() */
interface ImageCollectionMethods {}
type ImageCollection = Collection<Image> & ImageCollectionMethods

/** doc.references(): every reference, with resolve() to fill each pointer from its source */
type ReferenceCollection = Collection<Reference> & {
  /** copy each pointer's source fields onto it, in place */
  resolve(): ReferenceCollection
}

/** a partial date - month and day are often missing on wikipedia */
type DateJson = { year: number; month?: number; date?: number }

type FormattingJson = { text: string; wiki?: string; start: number; end: number }

declare class Image {
  readonly kind: 'image'
  alt(): string
  caption(): string
  file(): string
  format(): string | null
  json(size?: JsonSize): ImageJson
  links(): LinkCollection
  src(): string
  /** the caption */
  text(): string
  thumbnail(size?: number): string
  url(): string
  wikitext(): string
}

declare class Document {
  categories(): string[]
  citations(): ReferenceCollection
  /** HTML comments found in the wikitext, e.g. '<!-- note -->' */
  comments(): string[]
  coordinates(clue?: number): Coordinate[]
  debug(): Document
  domain: string | null
  images(clue?: number): ImageCollection
  /** every infobox on the page, in page order; an infobox is a template of kind 'infobox' */
  infoboxes(clue?: number): InfoboxCollection
  /** the main infobox: the first in the lead section, else the first anywhere, or null */
  infobox(): Infobox | null
  isDisambig(): boolean
  isDisambiguation(): boolean
  isRedirect(): boolean
  isStub(): boolean
  /** The first sentence of the lead section as plaintext; null for redirects, disambiguation pages, non-article namespaces, or a lead without prose. */
  intro(): string | null
  json(size?: JsonSize): DocumentJson
  language: string | null
  links(clue?: string | number): LinkCollection
  /** The first link, or the first link to the given page name; null when none. */
  link(clue?: string | number): Link | null
  lists(clue?: number): Collection<List>
  namespace: string | number | null
  options(): DocumentOptions
  pageID: number | null
  paragraphs(clue?: number): Paragraph[]
  redirect(): LinkJson | null
  redirectsTo(): LinkJson | null
  redirectTo(): LinkJson | null
  references(clue?: number): ReferenceCollection
  /** Selects by index or trimmed, case-insensitive title; defaults to 0. Returns an empty Section if missing. */
  section(clue?: string | number): Section
  sections(clue?: number): SectionCollection
  sentences(clue?: number): Collection<Sentence>
  tables(clue?: number): Collection<Table>
  /** all templates, infoboxes included; a number picks the nth as a one-element array; a string matches a template's name, type or kind (eg. 'infobox') */
  templates(clue?: string | number): TemplateCollection
  /** The first template, or the first with the given name; null when none. */
  template(clue?: string | number): Template | null
  text(options?: TextOptions): string
  title: string | null
  url(): string | null
  wikidata: string | null
  wikitext(): string
  revisionID: number | null
  /** The short description, a noun phrase like 'English rock band': the api's when fetched, else the page's {{short description}} template */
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
  citations(): ReferenceCollection
  coordinates(clue?: number): Coordinate[]
  depth(): number
  images(clue?: number): ImageCollection
  index(): number | null
  json(size?: JsonSize): SectionJson
  links(clue?: number): LinkCollection
  lists(clue?: number): Collection<List>
  /** the kind of every part, in page order - the nth 'table' is tables()[n], the nth 'template' is the nth block template in templates() */
  order(): PartKind[]
  paragraphs(clue?: number): Paragraph[]
  /** every block-level piece of the section, in page order. a block template on its own line is one, as the Template or Infobox itself - its `.kind` is the template's, so use order() for the part kind */
  parts(): Array<Paragraph | List | Image | Table | Template | Infobox>
  references(clue?: number): ReferenceCollection
  sentences(clue?: number): Collection<Sentence>
  tables(clue?: number): Collection<Table>
  /** all templates, infoboxes included; a number picks the nth as a one-element array; a string matches a template's name, type or kind (eg. 'infobox') */
  templates(clue?: string | number): TemplateCollection
  text(options?: TextOptions): string
  title(): string
  wikitext(): string
}

declare class Infobox {
  readonly kind: string | null
  /** 'block', 'inline' or 'none' - how the template sits on the page */
  readonly display: DisplayMode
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
  json(size?: JsonSize): InfoboxJson
  links(): LinkCollection
  text(): string
  type(): string
  wikitext(): string
  coordinates(): Coordinate | null
}

declare class Template {
  static empty(): Template
  readonly kind: string | null
  /** 'block', 'inline' or 'none' - how the template sits on the page */
  readonly display: DisplayMode
  readonly type: string
  json(size?: JsonSize): TemplateJson
  /** every link in the template's params */
  links(): LinkCollection
  /** a param as a Block, or the first that exists when given several. positional params are '1', '2', … */
  get(key: string | string[]): Block | undefined
  /** the positional params '1', '2', … in order */
  list(): Collection<Block>
  /** a param's text, or null when missing */
  getText(key: string | string[]): string | null
  /** the number the handler parsed, else one read from the text */
  getNumber(key: string | string[]): number | null
  getDate(key: string | string[]): DateJson | null
  /** the page of the first internal link in this param */
  getPage(key: string | string[]): string | null
  getPageOrText(key: string | string[]): string | null
  /** the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone */
  sentence(): Block | null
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
  /** images inside the cells */
  images(): ImageCollection
  /** One Block per row for the first column that exists; empty when none do */
  get(col: string | string[]): Collection<Block>
  /** One value per row */
  getText(col: string | string[]): string[]
  getNumber(col: string | string[]): (number | null)[]
  getDate(col: string | string[]): (DateJson | null)[]
  getPage(col: string | string[]): (string | null)[]
  getPageOrText(col: string | string[]): (string | null)[]
  json(size?: JsonSize): TableJson
  links(): LinkCollection
  /** a header line, then one tab-separated line per row */
  text(): string
  wikitext(): string
}

declare class Reference {
  /** the template that made it - 'cite web', 'sfn' - or null for a bare <ref> */
  readonly kind: string | null
  /** what the reference is: a citation template with its own fields, a pointer to one elsewhere on the page, or text - a bare <ref>, or a footnote template */
  readonly format: ReferenceFormat
  /** the full citation a pointer like {{sfn}} refers to, found on the page by surnames and year, or null */
  source(): Reference | null
  /** copy the source's fields onto a pointer, keeping the pointer's own, such as its page */
  resolve(): this
  /** the sentence, list item, table cell, caption or field value this sits in - or null, for one that stands alone */
  sentence(): Block | null
  json(size?: JsonSize): ReferenceJson
  links(): LinkCollection
  text(): string
  title(): string
  wikitext(): string
}

declare class Paragraph {
  /** 'paragraph' - the kind of section part this is */
  readonly kind: 'paragraph'
  /** inline images only; a standalone image is its own section part */
  images(clue?: number): ImageCollection
  json(size?: JsonSize): ParagraphJson
  links(clue?: number): LinkCollection
  sentences(clue?: number): Collection<Sentence>
  text(): string
  wikitext(): string
}

declare class Link {
  text(): string
  json(size?: JsonSize): LinkJson
  wikitext(): string
  page(): string
  anchor(): string
  wiki(): string
  type(): 'internal' | 'external' | 'interwiki'
  href(): string
}

declare class List {
  readonly kind: 'list'
  json(size?: JsonSize): ListJson
  lines(): Collection<Block>
  items(): Collection<Block>
  links(): LinkCollection
  /** images inside the items */
  images(): ImageCollection
  /** One value per item */
  getText(): string[]
  getNumber(): (number | null)[]
  getDate(): (DateJson | null)[]
  getPage(): (string | null)[]
  getPageOrText(): (string | null)[]
  text(options?: TextOptions): string
  wikitext(): string
}

declare class Block {
  links(): LinkCollection
  /** inline [[File:..]] images, removed from the text */
  images(): ImageCollection
  /** the templates that sit in this text, in order */
  templates(): TemplateCollection
  /** the references that sit in this text, in order */
  references(): ReferenceCollection
  /** the value a template handler parsed, or null */
  number(): number | null
  bolds(): FormattingJson[]
  italics(): FormattingJson[]
  text(): string
  json(size?: JsonSize): BlockJson
  wikitext(): string
}

declare class Sentence {
  static empty(): Sentence
  bolds(): FormattingJson[]
  italics(): FormattingJson[]
  json(size?: JsonSize): Record<string, unknown>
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

/** how a template sits on the page: its own line, within the prose, or nowhere */
type DisplayMode = 'block' | 'inline' | 'none'

/** what a reference is */
type ReferenceFormat = 'template' | 'pointer' | 'text'

/** the json() shape of a Reference: a template's, plus its format and the <ref> tag's name and group */
type ReferenceJson = TemplateJson & {
  format: ReferenceFormat
  name?: string
  group?: string
}

/** Template identity, recognized parser kind, display and parsed payload. */
type TemplateJson = {
  template: string
  kind: string | null
  display: DisplayMode
  /** set when the template is a part of its section (a block template on its own line): its place among all the parts */
  order?: number
  wiki?: string
  text: string
  /** every text value is a block, a parsed number a block with `number`; positional params are keyed '1', '2', … */
  data: Record<string, any>
}

type BlockJson = {
  text: string
  /** the value a template handler parsed, at every size */
  number?: number
  wiki?: string
  links?: LinkJson[]
  images?: ImageJson[]
  bolds?: Array<FormattingJson>
  italics?: Array<FormattingJson>
}

/** the json() shape of an Infobox: each field is a block, so its links arrive at lg */
type InfoboxJson = Omit<TemplateJson, 'data'> & {
  data: Record<string, BlockJson | BlockJson[]>
}

/** the json() shape of a Link. `wiki` arrives at xl */
type LinkJson = {
  type: 'internal' | 'interwiki' | 'external'
  text: string
  /** internal and interwiki links: the target page */
  page?: string
  /** internal links: the #section of the target */
  anchor?: string
  /** external links: the url */
  site?: string
  /** interwiki links: a language code, like 'fr' */
  lang?: string
  /** interwiki links: a sister project, like 'wiktionary' */
  project?: string
  /** interwiki links: a non-project prefix, like 'doi' */
  prefix?: string
  /** interwiki links: rendered inline in the text, not as a sidebar language link */
  inline?: boolean
  wiki?: string
}

/** the kind of a section part - 'template' is a block template on its own line */
type PartKind = 'paragraph' | 'list' | 'image' | 'table' | 'template'

/** the json() shape of an Image: the caption is `text`. file and url arrive at md, the caption's links and formatting at lg, `wiki` at xl */
type ImageJson = {
  text: string
  /** its place among all the parts of its section, when it is a standalone image */
  order?: number
  file?: string
  /** a Special:Redirect/file url for the full-size image */
  url?: string
  alt?: string
  links?: LinkJson[]
  bolds?: Array<FormattingJson>
  italics?: Array<FormattingJson>
  wiki?: string
}
/** the json() shape of a Table: rows and headers arrive at md, `wiki` at xl */
type TableJson = {
  text: string
  /** its place among all the parts of its section */
  order: number
  rows?: Array<Record<string, BlockJson>>
  headers?: BlockJson[]
  wiki?: string
}
/** the json() shape of a List: items arrive at md, `wiki` at xl */
type ListJson = {
  text: string
  /** its place among all the parts of its section */
  order: number
  items?: BlockJson[]
  wiki?: string
}
/** the json() shape of a Paragraph: sentences and inline images arrive at lg, `wiki` at xl */
type ParagraphJson = {
  text: string
  /** its place among all the parts of its section */
  order: number
  sentences?: BlockJson[]
  images?: ImageJson[]
  wiki?: string
}

/** the json() shape of a Section: title and each kind of part at sm, templates and references from md. every part carries `order`, its place among all the parts, so the arrays interleave back into page order */
type SectionJson = {
  title: string
  depth: number
  index: number | null
  paragraphs: ParagraphJson[]
  lists: ListJson[]
  images: ImageJson[]
  tables: TableJson[]
  templates?: TemplateJson[]
  references?: ReferenceJson[]
  wiki?: string
}

/** the json() shape of a Document: page metadata at xs, infobox and sections from sm */
type DocumentJson = {
  title: string | null
  pageID: number | null
  description: string | null
  intro: string | null
  image: string | null
  categories: string[]
  /** the redirect target as 'Page#Anchor', or null for a normal page */
  redirect: string | null
  isDisambiguation: boolean
  isStub: boolean
  infobox?: InfoboxJson | null
  sections?: SectionJson[]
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
type JsonSize_ = JsonSize
type JsonFormat_ = JsonFormat
type TextOptions_ = TextOptions
type Block_ = Block
type BlockJson_ = BlockJson
type InfoboxJson_ = InfoboxJson
type TemplateJson_ = TemplateJson
type LinkJson_ = LinkJson
type ImageJson_ = ImageJson
type PartKind_ = PartKind
type TableJson_ = TableJson
type ListJson_ = ListJson
type ParagraphJson_ = ParagraphJson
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
  export type JsonSize = JsonSize_
  export type JsonFormat = JsonFormat_
  export type TextOptions = TextOptions_
  export type Block = Block_
  export type BlockJson = BlockJson_
  export type InfoboxJson = InfoboxJson_
  export type TemplateJson = TemplateJson_
  export type LinkJson = LinkJson_
  export type ImageJson = ImageJson_
  export type PartKind = PartKind_
  export type TableJson = TableJson_
  export type ListJson = ListJson_
  export type ParagraphJson = ParagraphJson_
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
  JsonSize,
  JsonFormat,
  FormattingJson,
  Collection,
  LinkCollection,
  SectionCollection,
  TemplateCollection,
  InfoboxCollection,
  ImageCollection,
  ReferenceCollection,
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
  ReferenceJson,
  ReferenceFormat,
  DisplayMode,
  LinkJson,
  ImageJson,
  PartKind,
  TableJson,
  ListJson,
  ParagraphJson,
  SectionJson,
  DocumentJson,
  Coordinate,
  Models,
  Plugin,
}
