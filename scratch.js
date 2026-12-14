import wtf from './src/index.ts'
import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
{{Infobox settlement
| name = New York City
| population = 33,000,000
| official_name        = City of New York
| settlement_type      = [[City]]
| foo = {{convert|37|ft}}
| named_for            = [[James II of England|James, Duke of York]]
| coordinates          = {{coord|40.7127|N|74.0059|W|region:US-NY|format=dms|display=inline,title}}
}}
`
const doc = wtf(str)
console.log(doc.infobox().get('foo').json('xl'))

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.log(doc.infobox().getDate('founded').json())
// })
