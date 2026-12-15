import wtf from './src/index.ts'
import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
{{Infobox settlement
| spouse = {{marriage|[[Michael Cooper (editor)]]}}
| links = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
}}
`
const doc = wtf(str)
// console.log(doc.links().json())

// console.log(doc.infobox().get('spouse').json())
wtf.fetch('Toronto_Raptors').then((doc) => {
  // console.log(doc.infobox().getDate('founded').json())
  // console.dir(doc.json('sm'), { depth: 5 })
  console.log(doc.text())
})
