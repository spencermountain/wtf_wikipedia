import type { TemplateData } from '../../types/index.ts'

export type NestedNode = {
  children: NestedNode[]
  parserName: string | null
  wiki: string
  body: string
  // set once the node is evaluated - null when the template kept no data
  result?: TemplateData | null
}
