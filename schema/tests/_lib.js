// the parser and fixture pages, from the main package's tests
import wtf from '../../tests/lib/index.js'
import { allPages, readPage } from '../../tests/_examples/index.js'

// every cached page as doc.json(size)
const pagesAs = (size) => allPages.map((page) => wtf(readPage(page), { title: page }).json(size))

export { wtf, allPages, readPage, pagesAs }
