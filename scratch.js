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
str = `Drake's [[OVO Sound|October's Very Own (OVO) Sound]] record label.<ref>{{cite press release|title=Raptors Unveil New Uniforms|url=http://www.nba.com/raptors/press-releases/uniforms-080315|publisher=NBA Media Ventures|website=www.nba.com|date=August 3, 2015|access-date=August 11, 2015|archive-date=August 6, 2015|archive-url=https://web.archive.org/web/20150806191047/http://www.nba.com/raptors/press-releases/uniforms-080315|url-status=live}}</ref>
<div style="float:left; width:35%;">
;2015−2017`
const doc = wtf(str)
console.log(doc.text())
// console.log(doc.section(0).json())
// console.log(doc.infobox().json('lg'))

// wtf.fetch('Toronto_Raptors').then((doc) => {
//   console.dir(doc.json('md'), { depth: 5 })
// })
