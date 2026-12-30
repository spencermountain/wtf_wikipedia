import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello {{foo|[[nice]]}}
{{foobar|welp|33}} world
`

const doc = wtf(str)
console.log(doc.templates(0).json())
// console.log(doc.section(0).json())
// console.log(doc.infobox().json('lg'))

// console.log(doc.section().sentences(20).json())

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
