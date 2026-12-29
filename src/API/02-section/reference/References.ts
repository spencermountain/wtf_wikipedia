import Reference from './Reference.ts'
import { WrapperArray, wrapMethods } from '../../../_lib/plural-wrapper.ts'
import registry from '../../Block/_records.ts'

class References extends WrapperArray<Reference> {
  // resolve every pointer from its source, in place
  resolve() {
    this.forEach((ref) => ref.resolve())
    return this
  }
}
wrapMethods(References, Reference)
// Block hands these out, and may not import them at load
registry.Reference = Reference
registry.References = References

export default References
