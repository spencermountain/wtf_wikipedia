import type Template from '../02-section/template/Template.ts'
import type Templates from '../02-section/template/Templates.ts'
import type Reference from '../02-section/reference/Reference.ts'
import type References from '../02-section/reference/References.ts'

// Block hands out the templates and references that sit in it, but those classes import Block, and their
// plural wrappers read it as they load. They register here once loaded, so that no file needs the other first
const registry: {
  Template?: typeof Template
  Templates?: typeof Templates
  Reference?: typeof Reference
  References?: typeof References
} = {}

export default registry
