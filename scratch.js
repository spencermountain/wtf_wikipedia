import wtf from './src/index.ts'
import i18n from './plugins/i18n/src/index.js'
wtf.plugin(i18n)

import { readPage } from './tests/_examples/index.js'
let str = ''

str = `
hello [[cool|cool times]] {{foo|[[nice]]}}

{{-r|American War of Independence}}

{{comma separated entries|entry1|entry2|entry3|entry4|entry5|...}}

{{Inflation|UK|2000|1968|r=-2|fmt=eq|cursign=£}}
end
`
const doc = wtf(str)
console.log(doc.text())
// console.log(doc.section(0).json())
// console.log(doc.infobox().json('lg'))

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
