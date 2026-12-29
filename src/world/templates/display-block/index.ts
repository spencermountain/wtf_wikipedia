import fns from './functions.ts'
import hatnotes from './hatnotes.ts'

// block-level templates: each takes its own line on the page, like a table or a standalone image.
// a built-in shipped from this folder is reported as display 'block' - see ../index.ts
let templates = {
  'wide image': ['file', 'width', 'caption'],
  unreferenced: ['date'],
  'portuguese name': ['first', 'second', 'suffix'], // https://en.wikipedia.org/wiki/Template:Portuguese_name
  clear: '\n\n',
  // kept as data only
  taxobox: [],
  portal: [],
  reflist: [],
  'commons cat': [],
}

templates = Object.assign(templates, hatnotes, fns)

export default templates
