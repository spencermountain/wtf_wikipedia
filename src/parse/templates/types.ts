import type { TemplateData } from '../../types/index.ts'

// one node of the tree the walker evaluates: a {{template}} or a <ref> tag, with the spans of the string it sits in
export type NestedNode = {
  kind: 'template' | 'ref'
  children: NestedNode[]
  // the template's name, or null for a ref
  parserName: string | null
  // the invocation or tag, as written
  wiki: string
  // what is evaluated: the whole template, or the inside of the ref tag. children are rendered into it first
  body: string
  // offsets in the parent's body - or in the section, for a root. a ref's span takes a surrounding space with it
  start: number
  end: number
  // set once the node is evaluated - null when the template kept no data
  result?: TemplateData | null
  // the records that sit where this node sits: its own, or - for a ref, or a template that kept no record - its children's
  results?: TemplateData[]
  // a ref's attributes. a self-closing <ref name=x/> is a reuse, and defines nothing
  name?: string
  group?: string
  reuse?: boolean
}
