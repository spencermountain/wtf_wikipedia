import Template from './Template.ts'
import { WrapperArray, wrapMethods } from '../../../_lib/plural-wrapper.ts'
import registry from '../../Block/_records.ts'

// support for .templates().json() etc
class Templates extends WrapperArray<Template> {
  // narrow by display mode, keeping the collection so .json() etc still chain
  inline() {
    return Templates.from(this.filter((t) => t.display === 'inline'))
  }
  block() {
    return Templates.from(this.filter((t) => t.display === 'block'))
  }
  displayNone() {
    return Templates.from(this.filter((t) => t.display === 'none'))
  }
}
wrapMethods(Templates, Template)
// Block hands these out, and may not import them at load
registry.Template = Template
registry.Templates = Templates

export default Templates
