import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello {{ul|[[nice]]}}
{{foobar|welp|33}} world
`

const doc = wtf(str)
console.log(doc.json())
console.log(doc.text())

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
