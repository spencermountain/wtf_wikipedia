import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello [[cool|cool times]] {{foo|[[nice]]}}
end
`

const doc = wtf(str)
console.log(doc.json('xl').sections[0].templates)
// console.log(doc.section(0).json())
// console.log(doc.infobox().json('lg'))

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
