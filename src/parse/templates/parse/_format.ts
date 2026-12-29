import type { ReferenceFormat } from '../../../types/index.ts'

// a citation template has its own fields: {{cite web}}, {{cite book}}, {{citation}}
const template = /^cite [a-z]|^citation$/
// a pointer to a full citation elsewhere on the page
const pointers = new Set([
  'sfn',
  'sfnp',
  'sfnm',
  'snf',
  'harvnb',
  'harv',
  'harvp',
  'harvs',
  'harvtxt',
  'harvcol',
  'harvcolnb',
  'harvcoltxt',
  'harvard citation',
  'harvard citation no brackets',
  'harvard citation text',
])
// a footnote template holds its text, like a bare <ref>
const footnotes = new Set(['refn', 'efn', 'efn-ua', 'efn-lr', 'efn-lg', 'efn-ur', 'efn-ug', 'notetag', 'note tag'])

// what a template is, as a reference - by its name, or by the kind its handler gave it. null for a template that is not one
const formatOf = (name: string, kind: string | null): ReferenceFormat | null => {
  if (template.test(name) || (kind !== null && template.test(kind))) {
    return 'template'
  }
  if (pointers.has(name) || (kind !== null && pointers.has(kind))) {
    return 'pointer'
  }
  if (footnotes.has(name) || (kind !== null && footnotes.has(kind))) {
    return 'text'
  }
  return null
}

export default formatOf
