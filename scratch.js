import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
{{Infobox settlement
| spouse = {{marriage|[[Michael Cooper (editor)]]}}
| links = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
}}
`
// const doc = wtf(str)
// console.log(doc.links().json())
// console.log(doc.text())

// console.log(doc.infobox().get('spouse').json())
wtf.fetch('Toronto_Raptors').then((doc) => {
  // console.log(doc.infobox().getDate('founded').json())
  console.dir(doc.json('md'), { depth: 5 })
})
