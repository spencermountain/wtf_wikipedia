export interface LinkData {
  text: string
  type: 'internal' | 'external' | 'interwiki'
  wiki: string
  inline?: boolean
}

export interface InternalLinkData extends LinkData {
  page?: string
  anchor?: string
  lang?: string
  project?: string
  prefix?: string
}

export interface ExternalLinkData extends LinkData {
  site?: string
}

export interface FormattingData {
  wiki: string
  text: string
  start: number
  end: number
}

export interface BlockData {
  text: string
  wiki: string
  // set when a template handler parsed the value as a number
  number?: number
  links?: LinkData[]
  // inline [[File:..]] markup, removed from the text
  images?: ImageData[]
  bolds?: FormattingData[]
  italics?: FormattingData[]
  // the templates and references that sit in this text. a hidden property: an object reference, not in json()
  templates?: TemplateData[]
}

// how a template sits on the page: its own line, within the prose, or nowhere
export type DisplayMode = 'block' | 'inline' | 'none'

// what a reference is: a citation template with its own fields, a pointer to one elsewhere on the page, or text - a bare <ref>, or a footnote template
export type ReferenceFormat = 'template' | 'pointer' | 'text'

export interface TemplateData {
  display: DisplayMode
  // set on a template that is a reference - a citation or a footnote
  format?: ReferenceFormat
  // a <ref> tag's attributes, or a footnote template's own
  name?: string
  group?: string
  // the links not rendered into the template's text, for Section.links(). not in json(): every field carries its own
  links?: LinkData[]
  // where its rendered text sits: in the section's rendered text for a top-level template, or in the enclosing
  // template's body, with its children rendered, for a nested one. a block part sits at its cut, with start = end,
  // and one inside a <ref>, or inside a template that kept no record, sits in that one's stretch. not in json()
  span?: { start: number; end: number }
  // the enclosing template of a nested one. an object reference, not in json()
  parent?: TemplateData
  // the parameter of the enclosing template it sits in - positional ones by number. not in json()
  field?: string
  // the sentence, list item, table cell, caption or field value it sits in. an object reference, not in json()
  block?: BlockData
  template: string
  kind: string | null
  wiki: string
  text: string
  data: Record<string, any>
}

export interface ReferenceData extends TemplateData {
  format: ReferenceFormat
  // a pointer's full citation, once found on the page. an object reference, not in json()
  source?: ReferenceData
}

export interface InfoboxData extends TemplateData {}

export interface ImageData {
  file: string
  wiki: string
  alt?: string
  domain?: string
  caption?: BlockData
}
export interface ListData {
  items: BlockData[]
  wiki: string
}

export interface ParagraphData {
  wiki: string
  remaining?: string
  // where each sentence starts in `remaining` - parser scratch, discarded with it
  starts?: number[]
  sentences: BlockData[]
  images: ImageData[]
}

export interface TableData {
  wiki: string
  rows: object[]
  headers: BlockData[]
}

// a block-level piece of a section, in page order. a template part shares its record with section.templates
export type PartData =
  | { kind: 'paragraph'; data: ParagraphData }
  | { kind: 'list'; data: ListData }
  | { kind: 'image'; data: ImageData }
  | { kind: 'table'; data: TableData }
  | { kind: 'template'; data: TemplateData }

// one item of a section's sequence: a stretch of text with templates rendered into it, or a block template standing on its own
export type SequenceItem = { text: string; template?: undefined } | { template: TemplateData; text?: undefined }

export interface SectionData {
  title: BlockData
  depth: number
  wiki: string
  index: number
  remaining?: string
  sequence?: SequenceItem[]
  templates: TemplateData[]
  references: ReferenceData[]
  parts: PartData[]
}

export interface PageData {
  // original text input
  wiki: string
  remaining?: string

  // optional data from api/dumpster
  title?: string
  pageId?: number
  wikidata?: string // 'Q172'
  domain?: string
  lang?: string
  namespace?: string
  revisionId?: number

  // parsed values
  sections: SectionData[]
  categories: string[]
  comments: string[]
  isRedirect?: boolean
  redirectTo?: LinkData
}

// Passed information from fetch/dumpster to use in the API
export interface DocInfo {
  title?: string
  pageId?: number
  wikidata?: string // 'Q172'
  domain?: string
  lang?: string
  project?: string
  namespace?: string
  revisionId?: number
  version?: string
  timestamp?: string
  description?: string
  pageImage?: string // a file name, or a direct url
  displayTitle?: string
  defaultSort?: string
  isDisambig?: boolean
  world?: WorldData
}

// options accepted by fetch() - document metadata, plus request options
export interface FetchOptions extends Omit<DocInfo, 'title'> {
  title?: string | number | Array<string | number>
  wiki?: string
  path?: string
  follow_redirects?: boolean
  origin?: string
  Origin?: string
  noOrigin?: boolean
  userAgent?: string
  'User-Agent'?: string
  'Api-User-Agent'?: string
  // suppress the console warnings for failed requests
  silent?: boolean
}

// regexes and sets derived from world data, rebuilt by world.rebuild()
export interface WorldCache {
  redirectReg: RegExp
  catReg: RegExp
  catRemoveReg: RegExp
  disambigTitleReg: RegExp
  disambigTemplates: Set<string>
  fileReg: RegExp
  fileNamespaceReg: RegExp
  imageFileReg: RegExp
  infoboxReg: RegExp
  infoboxTemplates: Set<string>
  stubs: Set<string>
}

// a partial date - month and day are often missing on wikipedia
export interface DateData {
  year: number
  month?: number
  date?: number
}
export type DateParser = (text: string) => DateData | null
export type NumberParser = (text: string) => number | null

export interface WorldData {
  templates: object
  // display overrides, by template kind or name: { hatnote: 'block' }
  display: Record<string, DisplayMode>
  meta: {
    languages: Record<string, [string, string]>
    namespaces: object
    projects: object
    interwiki: object
    infoboxes: Record<string, boolean>
  }
  i18n: {
    categories: string[]
    disambig_templates: string[]
    disambig_titles: string[]
    images: string[]
    infoboxes: string[]
    latLngs: string[][]
    redirects: string[]
    references: string[]
    stubs: string[]
  }
  // swappable readers for sorta-typed values, see API/_lib/values.ts
  parsers: {
    number: NumberParser
    date: DateParser
  }
  _cached: WorldCache
  rebuild: () => void
}
