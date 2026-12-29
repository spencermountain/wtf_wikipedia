import Reference from './Reference.ts'
import { WrapperArray, wrapMethods } from '../../../_lib/plural-wrapper.ts'

class References extends WrapperArray<Reference> {
  // resolve every pointer from its source, in place
  resolve() {
    this.forEach((ref) => ref.resolve())
    return this
  }
}
wrapMethods(References, Reference)

export default References
