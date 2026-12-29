import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello [[cool|cool times]] {{foo|[[nice]]}}

{{Infobox settlement
| spouse = {{marriage|[[Michael Cooper (editor)]]}}
| cool = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
| more = [[Toronto Raptors|Raptors]]
}}
`
const doc = wtf(str)
console.log(doc.templates().json('lg')[0])
// console.log(doc.infobox().json('lg'))

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
