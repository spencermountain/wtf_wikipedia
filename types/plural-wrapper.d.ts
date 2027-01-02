import type { JsonFormat, Link, Section, Template, Infobox } from './index.js'

// Forward item methods, preserving native Array methods.
type WrappedMethods<T> = {
  [K in Exclude<keyof T, keyof T[]> as T[K] extends (...args: any[]) => any ? K : never]: T[K] extends (
    ...args: infer Args
  ) => infer Result
    ? (...args: Args) => Result[]
    : never
}

type CollectionItem = {
  json: (format?: JsonFormat) => any
  text: (...args: any[]) => string
  wikitext: () => string
}

type Collection<T extends CollectionItem> = T[] & WrappedMethods<T>

// The link filters use Array.filter, which returns an ordinary array.
type LinkCollection = Collection<Link> & {
  internal(): Link[]
  external(): Link[]
  interwiki(): Link[]
}
type SectionCollection = Section[]
// a template collection also narrows by display mode
type TemplateCollection = Collection<Template> & {
  /** only the templates that sit within the prose */
  inline(): TemplateCollection
  /** only the templates that take their own line on the page */
  block(): TemplateCollection
  /** only the templates that render nothing */
  displayNone(): TemplateCollection
}
type InfoboxCollection = Collection<Infobox>

export type { Collection, CollectionItem, LinkCollection, SectionCollection, TemplateCollection, InfoboxCollection }
