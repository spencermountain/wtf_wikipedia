import wtf from './src/index.ts'
import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
{{Infobox settlement
| spouse = {{marriage|[[Michael Cooper (editor)|Michael Cooper]]|1994|2002}}
| links = {{ubl|[[Parlophone]]|[[XL Recordings|XL]]}}
}}
`
const doc = wtf(str)
console.log(doc.links().json())

// console.log(doc.infobox().get('foo').json('xl'))
// wtf.fetch('Toronto_Raptors').then((doc) => {
// console.log(doc.infobox().getDate('founded').json())
// })
